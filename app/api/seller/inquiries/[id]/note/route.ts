import { NextResponse } from "next/server";
import { resolveRequestUserId } from "@/lib/auth/request";
import {
  canUseRuntimeMockFallback,
  getProductionConfigError,
} from "@/lib/runtime-guards";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

type SellerInquiryNoteRouteProps = {
  params: Promise<{
    id: string;
  }>;
};

type SellerInquiryNoteBody = {
  note?: unknown;
};

type SellerInquiryRow = {
  id: string;
  seller_id: string | null;
  listing_id: string | null;
};

export async function PATCH(request: Request, { params }: SellerInquiryNoteRouteProps) {
  const { id } = await params;
  let body: SellerInquiryNoteBody;

  try {
    body = (await request.json()) as SellerInquiryNoteBody;
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  if (!id) {
    return NextResponse.json({ error: "INQUIRY_ID_REQUIRED" }, { status: 400 });
  }

  if (typeof body.note !== "string") {
    return NextResponse.json({ error: "INVALID_SELLER_NOTE" }, { status: 400 });
  }

  const sellerNote = body.note.trim();

  if (sellerNote.length > 1000) {
    return NextResponse.json({ error: "SELLER_NOTE_TOO_LONG" }, { status: 400 });
  }

  const supabase = createSupabaseAdminClient();
  const sellerId = supabase ? await resolveSellerId(request, supabase) : null;
  const sellerNoteUpdatedAt = sellerNote ? new Date().toISOString() : null;

  if (!supabase || !sellerId) {
    if (!canUseRuntimeMockFallback()) {
      return NextResponse.json(
        !supabase
          ? getProductionConfigError("seller_inquiry_note_update", [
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
      sellerNote: sellerNote || null,
      sellerNoteUpdatedAt,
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
      seller_note: sellerNote || null,
      seller_note_updated_at: sellerNoteUpdatedAt,
    })
    .eq("id", id);

  if (updateError) {
    return NextResponse.json({ error: updateError.message }, { status: 500 });
  }

  return NextResponse.json({
    mode: "supabase",
    inquiryId: id,
    sellerNote: sellerNote || null,
    sellerNoteUpdatedAt,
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
