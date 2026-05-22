import { NextResponse } from "next/server";
import { resolveRequestAdminId } from "@/lib/auth/request";
import {
  canUseRuntimeMockFallback,
  getProductionConfigError,
} from "@/lib/runtime-guards";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

type ReviewRouteProps = {
  params: Promise<{
    id: string;
  }>;
};

type ReviewBody = {
  action?: unknown;
  note?: unknown;
};

type ReviewAction = "approve" | "request_changes" | "reject";

const actionToStatus = {
  approve: "ACTIVE",
  request_changes: "NEEDS_CHANGES",
  reject: "ARCHIVED",
} satisfies Record<ReviewAction, string>;

export async function POST(request: Request, { params }: ReviewRouteProps) {
  const { id } = await params;
  let body: ReviewBody;

  try {
    body = (await request.json()) as ReviewBody;
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  if (!id) {
    return NextResponse.json({ error: "LISTING_ID_REQUIRED" }, { status: 400 });
  }

  if (!isReviewAction(body.action)) {
    return NextResponse.json({ error: "INVALID_REVIEW_ACTION" }, { status: 400 });
  }

  const supabase = createSupabaseAdminClient();
  const adminId = supabase ? await resolveAdminId(request, supabase) : null;
  const note = typeof body.note === "string" ? body.note.trim() : "";
  const toStatus = actionToStatus[body.action];

  if (!supabase || !adminId) {
    if (!canUseRuntimeMockFallback()) {
      return NextResponse.json(
        !supabase
          ? getProductionConfigError("admin_listing_review", [
              "NEXT_PUBLIC_SUPABASE_URL",
              "SUPABASE_SERVICE_ROLE_KEY",
            ])
          : { error: "ADMIN_REQUIRED" },
        { status: !supabase ? 500 : 401 },
      );
    }

    return NextResponse.json({
      mode: "mock",
      listingId: id,
      toStatus,
      note: note || null,
      replacedListingId: null,
      reviewedAt: new Date().toISOString(),
    });
  }

  const { data: listing, error: listingError } = await supabase
    .from("listings")
    .select("id, status, revision_of_listing_id")
    .eq("id", id)
    .maybeSingle();

  if (listingError) {
    return NextResponse.json({ error: listingError.message }, { status: 500 });
  }

  if (!listing) {
    return NextResponse.json({ error: "LISTING_NOT_FOUND" }, { status: 404 });
  }

  const fromStatus = listing.status as string;
  const revisionOfListingId = listing.revision_of_listing_id as string | null;
  const reviewedAt = new Date().toISOString();
  const updateResult = await supabase
    .from("listings")
    .update({
      status: toStatus,
      approved_at: toStatus === "ACTIVE" ? reviewedAt : null,
    })
    .eq("id", id);

  if (updateResult.error) {
    return NextResponse.json({ error: updateResult.error.message }, { status: 500 });
  }

  if (toStatus === "ACTIVE" && revisionOfListingId) {
    const replaceResult = await supabase
      .from("listings")
      .update({ status: "PAUSED" })
      .eq("id", revisionOfListingId)
      .eq("status", "ACTIVE");

    if (replaceResult.error) {
      return NextResponse.json({ error: replaceResult.error.message }, { status: 500 });
    }
  }

  await supabase
    .from("listing_launch_checks")
    .update({
      admin_checked: true,
      last_checked_at: reviewedAt,
    })
    .eq("listing_id", id);

  const eventResult = await supabase.from("listing_review_events").insert({
    listing_id: id,
    admin_id: adminId,
    from_status: fromStatus,
    to_status: toStatus,
    note: note || null,
  });

  if (eventResult.error) {
    return NextResponse.json({ error: eventResult.error.message }, { status: 500 });
  }

  return NextResponse.json({
    mode: "supabase",
    listingId: id,
    replacedListingId: toStatus === "ACTIVE" ? revisionOfListingId : null,
    fromStatus,
    toStatus,
    reviewedAt,
  });
}

async function resolveAdminId(
  request: Request,
  supabase: NonNullable<ReturnType<typeof createSupabaseAdminClient>>,
) {
  return (await resolveRequestAdminId(request, supabase)) ??
    (canUseRuntimeMockFallback() ? process.env.CODESWAP_DEV_ADMIN_ID : null) ??
    null;
}

function isReviewAction(action: unknown): action is ReviewAction {
  return action === "approve" || action === "request_changes" || action === "reject";
}
