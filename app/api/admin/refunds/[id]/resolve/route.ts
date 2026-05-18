import { NextResponse } from "next/server";
import {
  EmailNotification,
  sendEmailNotification,
} from "@/lib/notifications";
import { resolveRequestAdminId } from "@/lib/auth/request";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

type ResolveRefundRouteProps = {
  params: Promise<{
    id: string;
  }>;
};

type ResolveRefundBody = {
  action?: unknown;
  adminNote?: unknown;
};

type RefundAction = "approve" | "reject";

type RefundForResolve = {
  id: string;
  order_id: string;
  listing_id: string;
  buyer_id: string;
  seller_id: string;
  status: string;
  resolved_at: string | null;
};

type RefundResolvedNotifications = {
  buyer: EmailNotification;
  seller: EmailNotification;
};

const refundActionToStatus = {
  approve: "APPROVED",
  reject: "REJECTED",
} satisfies Record<RefundAction, string>;

const refundActionToOrderStatus = {
  approve: "REFUNDED",
  reject: "DELIVERED",
} satisfies Record<RefundAction, string>;

export async function POST(request: Request, { params }: ResolveRefundRouteProps) {
  const { id } = await params;
  let body: ResolveRefundBody;

  try {
    body = (await request.json()) as ResolveRefundBody;
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  if (!id) {
    return NextResponse.json({ error: "REFUND_REQUEST_ID_REQUIRED" }, { status: 400 });
  }

  if (!isRefundAction(body.action)) {
    return NextResponse.json({ error: "INVALID_REFUND_ACTION" }, { status: 400 });
  }

  const supabase = createSupabaseAdminClient();
  const adminId = supabase ? await resolveAdminId(request, supabase) : null;
  const resolvedAt = new Date().toISOString();
  const adminNote = typeof body.adminNote === "string" ? body.adminNote.trim() : "";
  const refundStatus = refundActionToStatus[body.action];
  const orderStatus = refundActionToOrderStatus[body.action];

  if (!supabase || !adminId) {
    const notifications = await createRefundResolvedNotificationsForRecipients({
      refundRequestId: id,
      orderId: "mock-order",
      refundStatus,
      orderStatus,
      buyerEmail: "buyer@example.com",
      sellerEmail: "seller@example.com",
      listingTitle: "Mock listing",
    });

    return NextResponse.json({
      mode: "mock",
      refundRequestId: id,
      refundStatus,
      orderStatus,
      resolvedAt,
      notifications,
    });
  }

  const { data: refund, error: refundError } = await supabase
    .from("refund_requests")
    .select("id, order_id, listing_id, buyer_id, seller_id, status, resolved_at")
    .eq("id", id)
    .maybeSingle();

  if (refundError) {
    return NextResponse.json({ error: refundError.message }, { status: 500 });
  }

  if (!refund) {
    return NextResponse.json({ error: "REFUND_REQUEST_NOT_FOUND" }, { status: 404 });
  }

  const refundRow = refund as RefundForResolve;

  if (refundRow.status === refundStatus) {
    return NextResponse.json({
      mode: "supabase",
      idempotent: true,
      refundRequestId: id,
      refundStatus,
      orderStatus,
      resolvedAt: refundRow.resolved_at,
      notifications: null,
    });
  }

  if (!["REQUESTED", "REVIEWING"].includes(refundRow.status)) {
    return NextResponse.json({
      error: "REFUND_REQUEST_ALREADY_RESOLVED",
      currentStatus: refundRow.status,
    }, { status: 409 });
  }

  const updateRefundResult = await supabase
    .from("refund_requests")
    .update({
      status: refundStatus,
      admin_note: adminNote || null,
      resolved_at: resolvedAt,
    })
    .eq("id", id);

  if (updateRefundResult.error) {
    return NextResponse.json({ error: updateRefundResult.error.message }, { status: 500 });
  }

  const orderUpdate = {
    payment_status: orderStatus,
    ...(body.action === "approve"
      ? { refunded_at: resolvedAt }
      : { refund_requested_at: null }),
  };
  const updateOrderResult = await supabase
    .from("orders")
    .update(orderUpdate)
    .eq("id", refundRow.order_id);

  if (updateOrderResult.error) {
    return NextResponse.json({ error: updateOrderResult.error.message }, { status: 500 });
  }

  const notifications = await createRefundResolvedNotifications(supabase, {
    refund: refundRow,
    refundStatus,
    orderStatus,
  });

  return NextResponse.json({
    mode: "supabase",
    refundRequestId: id,
    refundStatus,
    orderStatus,
    resolvedAt,
    notifications,
  });
}

async function createRefundResolvedNotifications(
  supabase: NonNullable<ReturnType<typeof createSupabaseAdminClient>>,
  {
    refund,
    refundStatus,
    orderStatus,
  }: {
    refund: RefundForResolve;
    refundStatus: string;
    orderStatus: string;
  },
): Promise<RefundResolvedNotifications> {
  const [{ data: buyer }, { data: seller }, { data: listing }] = await Promise.all([
    supabase
      .from("user_profiles")
      .select("email")
      .eq("id", refund.buyer_id)
      .maybeSingle(),
    supabase
      .from("user_profiles")
      .select("email")
      .eq("id", refund.seller_id)
      .maybeSingle(),
    supabase
      .from("listings")
      .select("title")
      .eq("id", refund.listing_id)
      .maybeSingle(),
  ]);

  return createRefundResolvedNotificationsForRecipients({
    refundRequestId: refund.id,
    orderId: refund.order_id,
    refundStatus,
    orderStatus,
    buyerEmail: buyer?.email,
    sellerEmail: seller?.email,
    listingTitle: listing?.title ?? null,
  });
}

async function createRefundResolvedNotificationsForRecipients({
  refundRequestId,
  orderId,
  refundStatus,
  orderStatus,
  buyerEmail,
  sellerEmail,
  listingTitle,
}: {
  refundRequestId: string;
  orderId: string;
  refundStatus: string;
  orderStatus: string;
  buyerEmail: string | null | undefined;
  sellerEmail: string | null | undefined;
  listingTitle: string | null;
}): Promise<RefundResolvedNotifications> {
  return {
    buyer: await sendEmailNotification({
      type: "REFUND_RESOLVED",
      to: buyerEmail,
      subject: `CodeSwap 환불 요청이 ${refundStatus === "APPROVED" ? "승인" : "반려"}되었습니다`,
      metadata: {
        refundRequestId,
        orderId,
        refundStatus,
        orderStatus,
        listingTitle,
      },
    }),
    seller: await sendEmailNotification({
      type: "REFUND_RESOLVED",
      to: sellerEmail,
      subject: "CodeSwap 환불 요청 처리가 완료되었습니다",
      metadata: {
        refundRequestId,
        orderId,
        refundStatus,
        orderStatus,
        listingTitle,
      },
    }),
  };
}

async function resolveAdminId(
  request: Request,
  supabase: NonNullable<ReturnType<typeof createSupabaseAdminClient>>,
) {
  return (await resolveRequestAdminId(request, supabase)) ??
    process.env.CODESWAP_DEV_ADMIN_ID ??
    null;
}

function isRefundAction(action: unknown): action is RefundAction {
  return action === "approve" || action === "reject";
}
