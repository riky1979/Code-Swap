import { NextResponse } from "next/server";
import { resolveRequestUserId } from "@/lib/auth/request";
import {
  canUseRuntimeMockFallback,
  getProductionConfigError,
} from "@/lib/runtime-guards";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

type ReviewRequestBody = {
  orderId?: unknown;
  rating?: unknown;
  title?: unknown;
  body?: unknown;
  setupSuccess?: unknown;
};

type OrderForReview = {
  id: string;
  listing_id: string;
  buyer_id: string;
  payment_status: string;
};

type ExistingReview = {
  id: string;
};

const reviewableStatuses = new Set(["DELIVERED", "REFUND_REQUESTED"]);

export async function POST(request: Request) {
  let body: ReviewRequestBody;

  try {
    body = (await request.json()) as ReviewRequestBody;
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const validationError = validateReviewBody(body);

  if (validationError) {
    return NextResponse.json({ error: validationError }, { status: 400 });
  }

  const orderId = body.orderId as string;
  const rating = Number(body.rating);
  const title = (body.title as string).trim();
  const reviewBody = (body.body as string).trim();
  const setupSuccess = body.setupSuccess !== false;
  const supabase = createSupabaseAdminClient();
  const buyerId = supabase ? await resolveBuyerId(request, supabase) : null;

  if (!supabase || !buyerId) {
    if (!canUseRuntimeMockFallback()) {
      return NextResponse.json(
        !supabase
          ? getProductionConfigError("review_save", [
              "NEXT_PUBLIC_SUPABASE_URL",
              "SUPABASE_SERVICE_ROLE_KEY",
            ])
          : { error: "BUYER_REQUIRED" },
        { status: !supabase ? 500 : 401 },
      );
    }

    return NextResponse.json({
      mode: "mock",
      reviewId: crypto.randomUUID(),
      orderId,
      rating,
      title,
      setupSuccess,
      action: "created",
    });
  }

  const { data: order, error: orderError } = await supabase
    .from("orders")
    .select("id, listing_id, buyer_id, payment_status")
    .eq("id", orderId)
    .maybeSingle();

  if (orderError) {
    return NextResponse.json({ error: orderError.message }, { status: 500 });
  }

  if (!order) {
    return NextResponse.json({ error: "ORDER_NOT_FOUND" }, { status: 404 });
  }

  const orderRow = order as OrderForReview;

  if (orderRow.buyer_id !== buyerId) {
    return NextResponse.json({ error: "BUYER_MISMATCH" }, { status: 403 });
  }

  if (!reviewableStatuses.has(orderRow.payment_status)) {
    return NextResponse.json({ error: "ORDER_NOT_REVIEWABLE" }, { status: 409 });
  }

  const existingReview = await getExistingReview(supabase, orderRow.id, buyerId);
  const reviewInput = {
    listing_id: orderRow.listing_id,
    order_id: orderRow.id,
    buyer_id: orderRow.buyer_id,
    rating,
    title,
    body: reviewBody,
    setup_success: setupSuccess,
    is_verified_purchase: true,
  };

  if (existingReview) {
    const { data, error } = await supabase
      .from("listing_reviews")
      .update(reviewInput)
      .eq("id", existingReview.id)
      .select("id")
      .single();

    if (error || !data) {
      return NextResponse.json(
        { error: error?.message ?? "REVIEW_UPDATE_FAILED" },
        { status: 500 },
      );
    }

    return NextResponse.json({
      mode: "supabase",
      reviewId: data.id,
      orderId: orderRow.id,
      rating,
      title,
      setupSuccess,
      action: "updated",
    });
  }

  const { data, error } = await supabase
    .from("listing_reviews")
    .insert(reviewInput)
    .select("id")
    .single();

  if (error || !data) {
    return NextResponse.json(
      { error: error?.message ?? "REVIEW_CREATE_FAILED" },
      { status: 500 },
    );
  }

  return NextResponse.json({
    mode: "supabase",
    reviewId: data.id,
    orderId: orderRow.id,
    rating,
    title,
    setupSuccess,
    action: "created",
  });
}

function validateReviewBody(body: ReviewRequestBody) {
  if (typeof body.orderId !== "string" || body.orderId.length === 0) {
    return "ORDER_ID_REQUIRED";
  }

  if (typeof body.rating !== "number" || body.rating < 1 || body.rating > 5) {
    return "INVALID_RATING";
  }

  if (typeof body.title !== "string" || body.title.trim().length < 3) {
    return "TITLE_TOO_SHORT";
  }

  if (typeof body.title === "string" && body.title.trim().length > 120) {
    return "TITLE_TOO_LONG";
  }

  if (typeof body.body !== "string" || body.body.trim().length < 10) {
    return "BODY_TOO_SHORT";
  }

  if (typeof body.body === "string" && body.body.trim().length > 1000) {
    return "BODY_TOO_LONG";
  }

  if (body.setupSuccess !== undefined && typeof body.setupSuccess !== "boolean") {
    return "INVALID_SETUP_SUCCESS";
  }

  return null;
}

async function getExistingReview(
  supabase: NonNullable<ReturnType<typeof createSupabaseAdminClient>>,
  orderId: string,
  buyerId: string,
) {
  const { data, error } = await supabase
    .from("listing_reviews")
    .select("id")
    .eq("order_id", orderId)
    .eq("buyer_id", buyerId)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  return data as ExistingReview;
}

async function resolveBuyerId(
  request: Request,
  supabase: NonNullable<ReturnType<typeof createSupabaseAdminClient>>,
) {
  return (await resolveRequestUserId(request, supabase)) ??
    (canUseRuntimeMockFallback() ? process.env.CODESWAP_DEV_BUYER_ID : null) ??
    null;
}
