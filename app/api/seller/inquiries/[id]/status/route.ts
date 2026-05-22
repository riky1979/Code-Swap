import { NextResponse } from "next/server";
import { resolveRequestUserId } from "@/lib/auth/request";
import {
  canUseRuntimeMockFallback,
  getProductionConfigError,
} from "@/lib/runtime-guards";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

type SellerInquiryStatusRouteProps = {
  params: Promise<{
    id: string;
  }>;
};

type SellerInquiryStatusBody = {
  status?: unknown;
};

type InquiryStatus = "OPEN" | "RESOLVED";

type SellerInquiryRow = {
  id: string;
  seller_id: string | null;
  listing_id: string | null;
};

export async function PATCH(request: Request, { params }: SellerInquiryStatusRouteProps) {
  const { id } = await params;
  let body: SellerInquiryStatusBody;

  try {
    body = (await request.json()) as SellerInquiryStatusBody;
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  if (!id) {
    return NextResponse.json({ error: "INQUIRY_ID_REQUIRED" }, { status: 400 });
  }

  if (!isInquiryStatus(body.status)) {
    return NextResponse.json({ error: "INVALID_INQUIRY_STATUS" }, { status: 400 });
  }

  const supabase = createSupabaseAdminClient();
  const sellerId = supabase ? await resolveSellerId(request, supabase) : null;
  const resolvedAt = body.status === "RESOLVED" ? new Date().toISOString() : null;

  if (!supabase || !sellerId) {
    if (!canUseRuntimeMockFallback()) {
      return NextResponse.json(
        !supabase
          ? getProductionConfigError("seller_inquiry_status_update", [
              "NEXT_PUBLIC_SUPABASE_URL",
              "SUPABASE_SERVICE_ROLE_KEY",
            ])
          : { error: "SELLER_REQUIRED" },
        { status: !supabase ? 500 : 401 },
      );
    }

    return NextResponse.json({
      mode: "mock",
      inquiryId: id,
      inquiryStatus: body.status,
      resolvedAt,
    });
  }

  const { data: inquiry, error: inquiryError } = await supabase
    .from("seller_inquiries")
    .select("id, seller_id, listing_id")
    .eq("id", id)
    .maybeSingle();

  if (inquiryError) {
    return NextResponse.json({ error: inquiryError.message }, { status: 500 });
  }

  if (!inquiry) {
    return NextResponse.json({ error: "INQUIRY_NOT_FOUND" }, { status: 404 });
  }

  const inquiryRow = inquiry as SellerInquiryRow;
  const ownsInquiry = await sellerOwnsInquiry(supabase, sellerId, inquiryRow);

  if (!ownsInquiry) {
    return NextResponse.json({ error: "INQUIRY_SELLER_MISMATCH" }, { status: 403 });
  }

  const { error: updateError } = await supabase
    .from("seller_inquiries")
    .update({
      status: body.status,
      resolved_at: resolvedAt,
    })
    .eq("id", id);

  if (updateError) {
    return NextResponse.json({ error: updateError.message }, { status: 500 });
  }

  return NextResponse.json({
    mode: "supabase",
    inquiryId: id,
    inquiryStatus: body.status,
    resolvedAt,
  });
}

async function resolveSellerId(
  request: Request,
  supabase: NonNullable<ReturnType<typeof createSupabaseAdminClient>>,
) {
  return (await resolveRequestUserId(request, supabase)) ??
    (canUseRuntimeMockFallback() ? process.env.CODESWAP_DEV_SELLER_ID : null) ??
    null;
}

async function sellerOwnsInquiry(
  supabase: NonNullable<ReturnType<typeof createSupabaseAdminClient>>,
  sellerId: string,
  inquiry: SellerInquiryRow,
) {
  if (inquiry.seller_id === sellerId) {
    return true;
  }

  if (!inquiry.listing_id) {
    return false;
  }

  const { data, error } = await supabase
    .from("listings")
    .select("id")
    .eq("id", inquiry.listing_id)
    .eq("seller_id", sellerId)
    .maybeSingle();

  return !error && Boolean(data);
}

function isInquiryStatus(status: unknown): status is InquiryStatus {
  return status === "OPEN" || status === "RESOLVED";
}
