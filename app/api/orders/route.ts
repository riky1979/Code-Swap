import { NextResponse } from "next/server";
import { resolveRequestUserId } from "@/lib/auth/request";
import {
  canUseRuntimeMockFallback,
  getProductionConfigError,
} from "@/lib/runtime-guards";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

type CreateOrderBody = {
  listingId?: unknown;
  amount?: unknown;
};

type ListingForOrder = {
  id: string;
  seller_id: string;
  price_krw: number;
};

function toPositiveInteger(value: unknown) {
  const amount = typeof value === "string" ? Number(value) : value;
  return typeof amount === "number" && Number.isInteger(amount) && amount > 0 ? amount : null;
}

function createProviderOrderId(listingId: string) {
  const safeListingId = listingId.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 30);
  return `codeswap-${safeListingId}-${Date.now()}`.slice(0, 64);
}

export async function POST(request: Request) {
  let body: CreateOrderBody;

  try {
    body = (await request.json()) as CreateOrderBody;
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  if (typeof body.listingId !== "string" || body.listingId.length === 0) {
    return NextResponse.json({ error: "LISTING_ID_REQUIRED" }, { status: 400 });
  }

  const amount = toPositiveInteger(body.amount);

  if (!amount) {
    return NextResponse.json({ error: "VALID_AMOUNT_REQUIRED" }, { status: 400 });
  }

  const providerOrderId = createProviderOrderId(body.listingId);
  const supabase = createSupabaseAdminClient();

  if (!supabase) {
    if (!canUseRuntimeMockFallback()) {
      return NextResponse.json(
        getProductionConfigError("order_create", [
          "NEXT_PUBLIC_SUPABASE_URL",
          "SUPABASE_SERVICE_ROLE_KEY",
        ]),
        { status: 500 },
      );
    }

    return NextResponse.json({
      mode: "mock",
      orderId: providerOrderId,
      amount,
    });
  }

  const buyerId = await resolveBuyerId(request, supabase);

  if (!buyerId) {
    return NextResponse.json({ error: "BUYER_REQUIRED" }, { status: 401 });
  }

  const { data: listing, error: listingError } = await supabase
    .from("listings")
    .select("id, seller_id, price_krw")
    .eq("slug", body.listingId)
    .eq("status", "ACTIVE")
    .maybeSingle();

  if (listingError) {
    return NextResponse.json({ error: listingError.message }, { status: 500 });
  }

  if (!listing) {
    return NextResponse.json({ error: "LISTING_NOT_FOUND" }, { status: 404 });
  }

  const listingRow = listing as ListingForOrder;

  if (listingRow.price_krw !== amount) {
    return NextResponse.json({ error: "AMOUNT_MISMATCH" }, { status: 409 });
  }

  if (listingRow.seller_id === buyerId) {
    return NextResponse.json({ error: "SELLER_CANNOT_BUY_OWN_LISTING" }, { status: 409 });
  }

  const { data: order, error: orderError } = await supabase
    .from("orders")
    .insert({
      listing_id: listingRow.id,
      buyer_id: buyerId,
      seller_id: listingRow.seller_id,
      amount_krw: amount,
      provider_order_id: providerOrderId,
      payment_status: "PENDING",
    })
    .select("id, provider_order_id")
    .single();

  if (orderError || !order) {
    return NextResponse.json(
      { error: orderError?.message ?? "ORDER_CREATE_FAILED" },
      { status: 500 },
    );
  }

  return NextResponse.json({
    mode: "supabase",
    orderId: order.provider_order_id,
    orderDatabaseId: order.id,
    amount,
  });
}

async function resolveBuyerId(
  request: Request,
  supabase: NonNullable<ReturnType<typeof createSupabaseAdminClient>>,
) {
  return (await resolveRequestUserId(request, supabase)) ??
    (canUseRuntimeMockFallback() ? process.env.CODESWAP_DEV_BUYER_ID : null) ??
    null;
}
