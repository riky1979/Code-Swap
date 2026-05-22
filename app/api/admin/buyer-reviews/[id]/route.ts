import { NextResponse } from "next/server";
import { resolveRequestAdminId } from "@/lib/auth/request";
import {
  canUseRuntimeMockFallback,
  getProductionConfigError,
} from "@/lib/runtime-guards";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

type AdminBuyerReviewRouteProps = {
  params: Promise<{
    id: string;
  }>;
};

export async function DELETE(request: Request, { params }: AdminBuyerReviewRouteProps) {
  const { id } = await params;

  if (!id) {
    return NextResponse.json({ error: "REVIEW_ID_REQUIRED" }, { status: 400 });
  }

  const supabase = createSupabaseAdminClient();
  const adminId = supabase ? await resolveAdminId(request, supabase) : null;
  const hiddenAt = new Date().toISOString();

  if (!supabase || !adminId) {
    if (!canUseRuntimeMockFallback()) {
      return NextResponse.json(
        !supabase
          ? getProductionConfigError("admin_buyer_review_hide", [
              "NEXT_PUBLIC_SUPABASE_URL",
              "SUPABASE_SERVICE_ROLE_KEY",
            ])
          : { error: "ADMIN_REQUIRED" },
        { status: !supabase ? 500 : 401 },
      );
    }

    return NextResponse.json({
      mode: "mock",
      reviewId: id,
      action: "hidden",
      hiddenAt,
    });
  }

  const { data, error } = await supabase
    .from("listing_reviews")
    .update({
      is_hidden: true,
      hidden_reason: "ADMIN_HIDDEN",
      hidden_at: hiddenAt,
      hidden_by: adminId,
    })
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (!data) {
    return NextResponse.json({ error: "REVIEW_NOT_FOUND" }, { status: 404 });
  }

  return NextResponse.json({
    mode: "supabase",
    reviewId: data.id,
    action: "hidden",
    hiddenAt,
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
