import { NextResponse } from "next/server";
import { resolveRequestUserId } from "@/lib/auth/request";
import {
  canUseRuntimeMockFallback,
  getProductionConfigError,
} from "@/lib/runtime-guards";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

type RevisionRouteProps = {
  params: Promise<{
    id: string;
  }>;
};

type ActiveListingRow = {
  id: string;
  seller_id: string;
  type: string;
  status: string;
  sale_mode: string;
  title: string;
  slug: string;
  short_description: string;
  description_md: string;
  price_krw: number;
  demo_url: string | null;
  repository_url: string | null;
  estimated_setup_minutes: number | null;
  estimated_monthly_cost_min_krw: number | null;
  estimated_monthly_cost_max_krw: number | null;
  difficulty: string | null;
  launch_pack_score: number;
  license_summary: string;
  refund_summary: string;
};

export async function POST(request: Request, { params }: RevisionRouteProps) {
  const { id } = await params;

  if (!id) {
    return NextResponse.json({ error: "LISTING_ID_REQUIRED" }, { status: 400 });
  }

  const supabase = createSupabaseAdminClient();
  const sellerId = supabase ? await resolveSellerId(request, supabase) : null;

  if (!supabase || !sellerId) {
    if (!canUseRuntimeMockFallback()) {
      return NextResponse.json(
        !supabase
          ? getProductionConfigError("listing_revision_create", [
              "NEXT_PUBLIC_SUPABASE_URL",
              "SUPABASE_SERVICE_ROLE_KEY",
            ])
          : { error: "SELLER_REQUIRED" },
        { status: !supabase ? 500 : 401 },
      );
    }

    return NextResponse.json({
      mode: "mock",
      sourceListingId: id,
      draftId: crypto.randomUUID(),
      status: "DRAFT",
    });
  }

  const { data: listing, error: listingError } = await supabase
    .from("listings")
    .select(
      `
      id,
      seller_id,
      type,
      status,
      sale_mode,
      title,
      slug,
      short_description,
      description_md,
      price_krw,
      demo_url,
      repository_url,
      estimated_setup_minutes,
      estimated_monthly_cost_min_krw,
      estimated_monthly_cost_max_krw,
      difficulty,
      launch_pack_score,
      license_summary,
      refund_summary
    `,
    )
    .eq("id", id)
    .maybeSingle();

  if (listingError) {
    return NextResponse.json({ error: listingError.message }, { status: 500 });
  }

  if (!listing) {
    return NextResponse.json({ error: "LISTING_NOT_FOUND" }, { status: 404 });
  }

  const sourceListing = listing as ActiveListingRow;

  if (sourceListing.seller_id !== sellerId) {
    return NextResponse.json({ error: "SELLER_MISMATCH" }, { status: 403 });
  }

  if (sourceListing.status !== "ACTIVE") {
    return NextResponse.json(
      { error: "REVISION_SOURCE_MUST_BE_ACTIVE", status: sourceListing.status },
      { status: 409 },
    );
  }

  const draftSlug = `${sourceListing.slug}-rev-${crypto.randomUUID().slice(0, 8)}`;
  const insertResult = await supabase
    .from("listings")
    .insert({
      seller_id: sourceListing.seller_id,
      type: sourceListing.type,
      status: "DRAFT",
      sale_mode: sourceListing.sale_mode,
      title: sourceListing.title,
      slug: draftSlug,
      short_description: sourceListing.short_description,
      description_md: sourceListing.description_md,
      price_krw: sourceListing.price_krw,
      demo_url: sourceListing.demo_url,
      repository_url: sourceListing.repository_url,
      estimated_setup_minutes: sourceListing.estimated_setup_minutes,
      estimated_monthly_cost_min_krw: sourceListing.estimated_monthly_cost_min_krw,
      estimated_monthly_cost_max_krw: sourceListing.estimated_monthly_cost_max_krw,
      difficulty: sourceListing.difficulty,
      launch_pack_score: sourceListing.launch_pack_score,
      license_summary: sourceListing.license_summary,
      refund_summary: sourceListing.refund_summary,
      revision_of_listing_id: sourceListing.id,
    })
    .select("id, slug")
    .single();

  if (insertResult.error || !insertResult.data) {
    return NextResponse.json(
      { error: insertResult.error?.message ?? "REVISION_CREATE_FAILED" },
      { status: 500 },
    );
  }

  const draftId = insertResult.data.id as string;
  const copyError =
    (await copyTags(supabase, sourceListing.id, draftId)) ??
    (await copyEnvVars(supabase, sourceListing.id, draftId)) ??
    (await copyAssets(supabase, sourceListing.id, draftId)) ??
    (await copyLaunchChecks(supabase, sourceListing.id, draftId));

  if (copyError) {
    return NextResponse.json({ error: copyError }, { status: 500 });
  }

  return NextResponse.json({
    mode: "supabase",
    sourceListingId: sourceListing.id,
    draftId,
    draftSlug: insertResult.data.slug,
    status: "DRAFT",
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

async function copyTags(
  supabase: NonNullable<ReturnType<typeof createSupabaseAdminClient>>,
  sourceListingId: string,
  draftId: string,
) {
  const { data, error } = await supabase
    .from("listing_tech_tags")
    .select("tag, category")
    .eq("listing_id", sourceListingId);

  if (error) {
    return error.message;
  }

  if (!data || data.length === 0) {
    return null;
  }

  const insertResult = await supabase.from("listing_tech_tags").insert(
    data.map((tag) => ({
      listing_id: draftId,
      tag: tag.tag,
      category: tag.category,
    })),
  );

  return insertResult.error?.message ?? null;
}

async function copyEnvVars(
  supabase: NonNullable<ReturnType<typeof createSupabaseAdminClient>>,
  sourceListingId: string,
  draftId: string,
) {
  const { data, error } = await supabase
    .from("listing_env_vars")
    .select("key, description, service_name, is_required, sort_order")
    .eq("listing_id", sourceListingId);

  if (error) {
    return error.message;
  }

  if (!data || data.length === 0) {
    return null;
  }

  const insertResult = await supabase.from("listing_env_vars").insert(
    data.map((envVar) => ({
      listing_id: draftId,
      key: envVar.key,
      description: envVar.description,
      service_name: envVar.service_name,
      is_required: envVar.is_required,
      sort_order: envVar.sort_order,
    })),
  );

  return insertResult.error?.message ?? null;
}

async function copyAssets(
  supabase: NonNullable<ReturnType<typeof createSupabaseAdminClient>>,
  sourceListingId: string,
  draftId: string,
) {
  const { data, error } = await supabase
    .from("listing_assets")
    .select("asset_type, visibility, storage_key, file_name, content_type, size_bytes, checksum_sha256, sort_order")
    .eq("listing_id", sourceListingId);

  if (error) {
    return error.message;
  }

  if (!data || data.length === 0) {
    return null;
  }

  const insertResult = await supabase.from("listing_assets").insert(
    data.map((asset) => ({
      listing_id: draftId,
      asset_type: asset.asset_type,
      visibility: asset.visibility,
      storage_key: asset.storage_key,
      file_name: asset.file_name,
      content_type: asset.content_type,
      size_bytes: asset.size_bytes,
      checksum_sha256: asset.checksum_sha256,
      sort_order: asset.sort_order,
    })),
  );

  return insertResult.error?.message ?? null;
}

async function copyLaunchChecks(
  supabase: NonNullable<ReturnType<typeof createSupabaseAdminClient>>,
  sourceListingId: string,
  draftId: string,
) {
  const { data, error } = await supabase
    .from("listing_launch_checks")
    .select("has_readme, has_env_example, has_run_command, has_setup_guide, has_demo, has_screenshot, has_api_list, has_estimated_cost")
    .eq("listing_id", sourceListingId)
    .maybeSingle();

  if (error) {
    return error.message;
  }

  if (!data) {
    return null;
  }

  const insertResult = await supabase.from("listing_launch_checks").insert({
    listing_id: draftId,
    has_readme: data.has_readme,
    has_env_example: data.has_env_example,
    has_run_command: data.has_run_command,
    has_setup_guide: data.has_setup_guide,
    has_demo: data.has_demo,
    has_screenshot: data.has_screenshot,
    has_api_list: data.has_api_list,
    has_estimated_cost: data.has_estimated_cost,
    last_checked_at: new Date().toISOString(),
  });

  return insertResult.error?.message ?? null;
}
