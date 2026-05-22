import { NextResponse } from "next/server";
import {
  EmailNotification,
  sendEmailNotification,
} from "@/lib/notifications";
import { resolveRequestUserId } from "@/lib/auth/request";
import {
  canUseRuntimeMockFallback,
  getProductionConfigError,
} from "@/lib/runtime-guards";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

type RefundRequestBody = {
  orderId?: unknown;
  reasonCode?: unknown;
  description?: unknown;
  evidenceAssetId?: unknown;
};

type OrderForRefund = {
  id: string;
  listing_id: string;
  buyer_id: string;
  seller_id: string;
  payment_status: string;
};

type ExistingRefundRequest = {
  id: string;
  status: string;
  requested_at: string;
  reason_code: string;
  evidence_asset_id: string | null;
};

type EvidenceAsset = {
  id: string;
  listing_id: string;
  visibility: string;
  storage_key: string;
};

type RefundNotifications = {
  buyer: EmailNotification;
  seller: EmailNotification;
};

const reasonCodes = new Set([
  "CORE_FEATURE_NOT_WORKING",
  "DESCRIPTION_MISMATCH",
  "MISSING_FILE",
  "OTHER",
]);

export async function POST(request: Request) {
  let body: RefundRequestBody;

  try {
    body = (await request.json()) as RefundRequestBody;
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  if (typeof body.orderId !== "string" || body.orderId.length === 0) {
    return NextResponse.json({ error: "ORDER_ID_REQUIRED" }, { status: 400 });
  }

  if (typeof body.reasonCode !== "string" || !reasonCodes.has(body.reasonCode)) {
    return NextResponse.json({ error: "INVALID_REASON_CODE" }, { status: 400 });
  }

  if (typeof body.description !== "string" || body.description.trim().length < 20) {
    return NextResponse.json({ error: "DESCRIPTION_TOO_SHORT" }, { status: 400 });
  }

  if (
    body.evidenceAssetId !== undefined &&
    (typeof body.evidenceAssetId !== "string" || body.evidenceAssetId.length === 0)
  ) {
    return NextResponse.json({ error: "INVALID_EVIDENCE_ASSET_ID" }, { status: 400 });
  }

  const supabase = createSupabaseAdminClient();
  const buyerId = supabase ? await resolveBuyerId(request, supabase) : null;

  if (!supabase || !buyerId) {
    if (!canUseRuntimeMockFallback()) {
      return NextResponse.json(
        !supabase
          ? getProductionConfigError("refund_request_create", [
              "NEXT_PUBLIC_SUPABASE_URL",
              "SUPABASE_SERVICE_ROLE_KEY",
            ])
          : { error: "BUYER_REQUIRED" },
        { status: !supabase ? 500 : 401 },
      );
    }

    const refundRequestId = crypto.randomUUID();
    const notifications = await createRefundRequestedNotificationsForRecipients({
      refundRequestId,
      orderId: body.orderId,
      reasonCode: body.reasonCode,
      buyerEmail: "buyer@example.com",
      sellerEmail: "seller@example.com",
      listingTitle: "Mock listing",
    });

    return NextResponse.json({
      mode: "mock",
      refundRequestId,
      orderId: body.orderId,
      reasonCode: body.reasonCode,
      evidenceAssetId: body.evidenceAssetId ?? null,
      status: "REQUESTED",
      requestedAt: new Date().toISOString(),
      notifications,
    });
  }

  const { data: order, error: orderError } = await supabase
    .from("orders")
    .select("id, listing_id, buyer_id, seller_id, payment_status")
    .eq("id", body.orderId)
    .maybeSingle();

  if (orderError) {
    return NextResponse.json({ error: orderError.message }, { status: 500 });
  }

  if (!order) {
    return NextResponse.json({ error: "ORDER_NOT_FOUND" }, { status: 404 });
  }

  const orderRow = order as OrderForRefund;

  if (orderRow.buyer_id !== buyerId) {
    return NextResponse.json({ error: "BUYER_MISMATCH" }, { status: 403 });
  }

  const existingRefund = await getExistingOpenRefundRequest(supabase, orderRow.id);

  if (existingRefund) {
    return NextResponse.json({
      mode: "supabase",
      idempotent: true,
      refundRequestId: existingRefund.id,
      orderId: orderRow.id,
      reasonCode: existingRefund.reason_code,
      evidenceAssetId: existingRefund.evidence_asset_id,
      status: existingRefund.status,
      requestedAt: existingRefund.requested_at,
      notifications: null,
    });
  }

  if (orderRow.payment_status !== "DELIVERED") {
    return NextResponse.json({ error: "ORDER_NOT_REFUNDABLE" }, { status: 409 });
  }

  const evidenceError = body.evidenceAssetId
    ? await validateEvidenceAsset(supabase, body.evidenceAssetId, orderRow)
    : null;

  if (evidenceError) {
    return NextResponse.json({ error: evidenceError }, { status: 400 });
  }

  const insertResult = await supabase
    .from("refund_requests")
    .insert({
      order_id: orderRow.id,
      listing_id: orderRow.listing_id,
      buyer_id: orderRow.buyer_id,
      seller_id: orderRow.seller_id,
      reason_code: body.reasonCode,
      description: body.description.trim(),
      evidence_asset_id: body.evidenceAssetId ?? null,
    })
    .select("id, status, requested_at")
    .single();

  if (insertResult.error || !insertResult.data) {
    return NextResponse.json(
      { error: insertResult.error?.message ?? "REFUND_REQUEST_CREATE_FAILED" },
      { status: 500 },
    );
  }

  const updateResult = await supabase
    .from("orders")
    .update({
      payment_status: "REFUND_REQUESTED",
      refund_requested_at: insertResult.data.requested_at,
    })
    .eq("id", orderRow.id);

  if (updateResult.error) {
    return NextResponse.json({ error: updateResult.error.message }, { status: 500 });
  }

  const notifications = await createRefundRequestedNotifications(supabase, {
    refundRequestId: insertResult.data.id,
    order: orderRow,
    reasonCode: body.reasonCode,
  });

  return NextResponse.json({
    mode: "supabase",
    refundRequestId: insertResult.data.id,
    orderId: orderRow.id,
    status: insertResult.data.status,
    requestedAt: insertResult.data.requested_at,
    notifications,
  });
}

async function getExistingOpenRefundRequest(
  supabase: NonNullable<ReturnType<typeof createSupabaseAdminClient>>,
  orderId: string,
) {
  const { data, error } = await supabase
    .from("refund_requests")
    .select("id, status, requested_at, reason_code, evidence_asset_id")
    .eq("order_id", orderId)
    .in("status", ["REQUESTED", "REVIEWING"])
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  return data as ExistingRefundRequest;
}

async function createRefundRequestedNotifications(
  supabase: NonNullable<ReturnType<typeof createSupabaseAdminClient>>,
  {
    refundRequestId,
    order,
    reasonCode,
  }: {
    refundRequestId: string;
    order: OrderForRefund;
    reasonCode: string;
  },
): Promise<RefundNotifications> {
  const [{ data: buyer }, { data: seller }, { data: listing }] = await Promise.all([
    supabase
      .from("user_profiles")
      .select("email")
      .eq("id", order.buyer_id)
      .maybeSingle(),
    supabase
      .from("user_profiles")
      .select("email")
      .eq("id", order.seller_id)
      .maybeSingle(),
    supabase
      .from("listings")
      .select("title")
      .eq("id", order.listing_id)
      .maybeSingle(),
  ]);

  return createRefundRequestedNotificationsForRecipients({
    refundRequestId,
    orderId: order.id,
    reasonCode,
    buyerEmail: buyer?.email,
    sellerEmail: seller?.email,
    listingTitle: listing?.title ?? null,
  });
}

async function createRefundRequestedNotificationsForRecipients({
  refundRequestId,
  orderId,
  reasonCode,
  buyerEmail,
  sellerEmail,
  listingTitle,
}: {
  refundRequestId: string;
  orderId: string;
  reasonCode: string;
  buyerEmail: string | null | undefined;
  sellerEmail: string | null | undefined;
  listingTitle: string | null;
}): Promise<RefundNotifications> {
  return {
    buyer: await sendEmailNotification({
      type: "REFUND_REQUESTED",
      to: buyerEmail,
      subject: "CodeSwap 환불 요청이 접수되었습니다",
      metadata: {
        refundRequestId,
        orderId,
        reasonCode,
        listingTitle,
      },
    }),
    seller: await sendEmailNotification({
      type: "REFUND_REQUESTED",
      to: sellerEmail,
      subject: "CodeSwap 상품 환불 요청 검토가 필요합니다",
      metadata: {
        refundRequestId,
        orderId,
        reasonCode,
        listingTitle,
      },
    }),
  };
}

async function validateEvidenceAsset(
  supabase: NonNullable<ReturnType<typeof createSupabaseAdminClient>>,
  evidenceAssetId: string,
  order: OrderForRefund,
) {
  const { data: asset, error } = await supabase
    .from("listing_assets")
    .select("id, listing_id, visibility, storage_key")
    .eq("id", evidenceAssetId)
    .maybeSingle();

  if (error) {
    return error.message;
  }

  if (!asset) {
    return "EVIDENCE_ASSET_NOT_FOUND";
  }

  const evidenceAsset = asset as EvidenceAsset;

  if (evidenceAsset.listing_id !== order.listing_id) {
    return "EVIDENCE_ASSET_LISTING_MISMATCH";
  }

  if (
    evidenceAsset.visibility !== "SELLER_ONLY" ||
    !evidenceAsset.storage_key.startsWith(`refunds/${order.id}/evidence/`)
  ) {
    return "INVALID_EVIDENCE_ASSET";
  }

  return null;
}

async function resolveBuyerId(
  request: Request,
  supabase: NonNullable<ReturnType<typeof createSupabaseAdminClient>>,
) {
  return (await resolveRequestUserId(request, supabase)) ??
    (canUseRuntimeMockFallback() ? process.env.CODESWAP_DEV_BUYER_ID : null) ??
    null;
}
