import { NextResponse } from "next/server";
import { sendEmailNotification } from "@/lib/notifications";
import { resolveRequestUserId } from "@/lib/auth/request";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

type PaymentConfirmBody = {
  paymentKey?: unknown;
  orderId?: unknown;
  amount?: unknown;
};

type OrderForPayment = {
  id: string;
  listing_id: string;
  buyer_id: string;
  amount_krw: number;
  payment_key: string | null;
  payment_status: string;
};

type TossConfirmResult = {
  status?: string;
  approvedAt?: string;
  method?: string;
  paymentKey?: string;
  orderId?: string;
  orderName?: string;
  totalAmount?: number;
  balanceAmount?: number;
  suppliedAmount?: number;
  vat?: number;
  receipt?: unknown;
  checkout?: unknown;
  [key: string]: unknown;
};

function toPositiveInteger(value: unknown) {
  const amount = typeof value === "string" ? Number(value) : value;
  return typeof amount === "number" && Number.isInteger(amount) && amount > 0 ? amount : null;
}

export async function POST(request: Request) {
  let body: PaymentConfirmBody;

  try {
    body = (await request.json()) as PaymentConfirmBody;
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const { paymentKey, orderId } = body;
  const amount = toPositiveInteger(body.amount);

  if (typeof paymentKey !== "string" || paymentKey.length === 0) {
    return NextResponse.json({ error: "PAYMENT_KEY_REQUIRED" }, { status: 400 });
  }

  if (typeof orderId !== "string" || orderId.length === 0) {
    return NextResponse.json({ error: "ORDER_ID_REQUIRED" }, { status: 400 });
  }

  if (!amount) {
    return NextResponse.json({ error: "VALID_AMOUNT_REQUIRED" }, { status: 400 });
  }

  const secretKey = process.env.TOSS_SECRET_KEY;

  if (!secretKey) {
    const notification = await sendEmailNotification({
      type: "ORDER_DELIVERED",
      to: "buyer@example.com",
      subject: "CodeSwap 구매 자료가 준비되었습니다",
      metadata: {
        providerOrderId: orderId,
        amountKrw: amount,
      },
    });

    return NextResponse.json({
      mode: "mock",
      paymentKey,
      orderId,
      amount,
      status: "DONE",
      approvedAt: new Date().toISOString(),
      notification,
    });
  }

  let response: Response;

  try {
    response = await fetch("https://api.tosspayments.com/v1/payments/confirm", {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${secretKey}:`).toString("base64")}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        paymentKey,
        orderId,
        amount,
      }),
    });
  } catch {
    return NextResponse.json({ error: "TOSS_CONFIRM_REQUEST_FAILED" }, { status: 502 });
  }

  const result = (await response.json().catch(() => ({
    code: "INVALID_TOSS_RESPONSE",
    message: "TossPayments 승인 응답을 해석할 수 없습니다.",
  }))) as TossConfirmResult;

  if (!response.ok) {
    return NextResponse.json(result, { status: response.status });
  }

  const persistenceResult = await persistDeliveredOrder(request, {
    paymentKey,
    orderId,
    amount,
    tossResult: result,
  });

  if (persistenceResult.error) {
    return NextResponse.json(persistenceResult, { status: persistenceResult.status });
  }

  return NextResponse.json({
    ...result,
    orderPersistence: persistenceResult,
  });
}

async function persistDeliveredOrder(
  request: Request,
  payment: {
    paymentKey: string;
    orderId: string;
    amount: number;
    tossResult: TossConfirmResult;
  },
) {
  const supabase = createSupabaseAdminClient();

  if (!supabase) {
    return {
      mode: "no_supabase",
      persisted: false,
      status: 200,
    };
  }

  const { data: order, error: orderError } = await supabase
    .from("orders")
    .select("id, listing_id, buyer_id, amount_krw, payment_key, payment_status")
    .eq("provider_order_id", payment.orderId)
    .maybeSingle();

  if (orderError) {
    return {
      error: orderError.message,
      status: 500,
    };
  }

  if (!order) {
    return {
      error: "ORDER_NOT_FOUND",
      status: 404,
    };
  }

  const orderRow = order as OrderForPayment;

  if (orderRow.amount_krw !== payment.amount) {
    await supabase
      .from("orders")
      .update({
        payment_status: "CANCELLED",
        cancelled_at: new Date().toISOString(),
        provider_payload: sanitizeProviderPayload(payment.tossResult),
      })
      .eq("id", orderRow.id);

    return {
      error: "AMOUNT_MISMATCH",
      status: 409,
    };
  }

  const buyerId = await resolveBuyerId(request, supabase);

  if (buyerId && buyerId !== orderRow.buyer_id) {
    return {
      error: "BUYER_MISMATCH",
      status: 403,
    };
  }

  if (orderRow.payment_status === "DELIVERED") {
    return {
      mode: "supabase",
      idempotent: true,
      persisted: true,
      orderStatus: "DELIVERED",
      status: 200,
    };
  }

  if (orderRow.payment_status !== "PENDING") {
    return {
      error: "ORDER_NOT_CONFIRMABLE",
      orderStatus: orderRow.payment_status,
      status: 409,
    };
  }

  const deliveredAt = new Date().toISOString();
  const { error: updateError } = await supabase
    .from("orders")
    .update({
      payment_key: payment.paymentKey,
      payment_method: payment.tossResult.method ?? null,
      payment_status: "DELIVERED",
      paid_at: payment.tossResult.approvedAt ?? deliveredAt,
      delivered_at: deliveredAt,
      provider_payload: sanitizeProviderPayload(payment.tossResult),
    })
    .eq("id", orderRow.id);

  if (updateError) {
    return {
      error: updateError.message,
      status: 500,
    };
  }

  const { error: libraryError } = await supabase.from("library_items").upsert(
    {
      order_id: orderRow.id,
      buyer_id: orderRow.buyer_id,
      listing_id: orderRow.listing_id,
      access_granted_at: deliveredAt,
    },
    { onConflict: "order_id" },
  );

  if (libraryError) {
    return {
      error: libraryError.message,
      status: 500,
    };
  }

  const notification = await createOrderDeliveredNotification(supabase, orderRow);

  return {
    mode: "supabase",
    persisted: true,
    orderStatus: "DELIVERED",
    notification,
    status: 200,
  };
}

async function createOrderDeliveredNotification(
  supabase: NonNullable<ReturnType<typeof createSupabaseAdminClient>>,
  order: OrderForPayment,
) {
  const [{ data: buyer }, { data: listing }] = await Promise.all([
    supabase
      .from("user_profiles")
      .select("email")
      .eq("id", order.buyer_id)
      .maybeSingle(),
    supabase
      .from("listings")
      .select("title, slug")
      .eq("id", order.listing_id)
      .maybeSingle(),
  ]);

  return sendEmailNotification({
    type: "ORDER_DELIVERED",
    to: buyer?.email,
    subject: "CodeSwap 구매 자료가 준비되었습니다",
    metadata: {
      orderId: order.id,
      listingId: order.listing_id,
      listingSlug: listing?.slug ?? null,
      listingTitle: listing?.title ?? null,
      amountKrw: order.amount_krw,
    },
  });
}

async function resolveBuyerId(
  request: Request,
  supabase: NonNullable<ReturnType<typeof createSupabaseAdminClient>>,
) {
  return (await resolveRequestUserId(request, supabase)) ??
    process.env.CODESWAP_DEV_BUYER_ID ??
    null;
}

function sanitizeProviderPayload(result: TossConfirmResult) {
  return {
    paymentKey: result.paymentKey,
    orderId: result.orderId,
    orderName: result.orderName,
    method: result.method,
    status: result.status,
    totalAmount: result.totalAmount,
    balanceAmount: result.balanceAmount,
    suppliedAmount: result.suppliedAmount,
    vat: result.vat,
    approvedAt: result.approvedAt,
    receipt: result.receipt,
    checkout: result.checkout,
  };
}
