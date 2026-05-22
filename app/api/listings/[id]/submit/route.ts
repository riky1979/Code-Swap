import { NextResponse } from "next/server";
import { resolveRequestUserId } from "@/lib/auth/request";
import {
  canUseRuntimeMockFallback,
  getProductionConfigError,
} from "@/lib/runtime-guards";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

type SubmitRouteProps = {
  params: Promise<{
    id: string;
  }>;
};

type ListingForSubmit = {
  id: string;
  seller_id: string;
  status: string;
  title: string | null;
  short_description: string | null;
  description_md: string | null;
  price_krw: number | null;
  demo_url: string | null;
};

const editableStatuses = new Set(["DRAFT", "NEEDS_CHANGES"]);
const requiredAssetTypes = ["SOURCE_ZIP", "README", "SETUP_GUIDE", "ENV_EXAMPLE"];

export async function POST(request: Request, { params }: SubmitRouteProps) {
  const { id } = await params;

  if (!id) {
    return NextResponse.json({ error: "LISTING_ID_REQUIRED" }, { status: 400 });
  }

  const submittedAt = new Date().toISOString();
  const supabase = createSupabaseAdminClient();
  const sellerId = supabase ? await resolveSellerId(request, supabase) : null;

  if (!supabase || !sellerId) {
    if (!canUseRuntimeMockFallback()) {
      return NextResponse.json(
        !supabase
          ? getProductionConfigError("listing_submit", [
              "NEXT_PUBLIC_SUPABASE_URL",
              "SUPABASE_SERVICE_ROLE_KEY",
            ])
          : { error: "SELLER_REQUIRED" },
        { status: !supabase ? 500 : 401 },
      );
    }

    return NextResponse.json({
      mode: "mock",
      listingId: id,
      status: "PENDING",
      submittedAt,
    });
  }

  const { data: listing, error: listingError } = await supabase
    .from("listings")
    .select(
      "id, seller_id, status, title, short_description, description_md, price_krw, demo_url",
    )
    .eq("id", id)
    .maybeSingle();

  if (listingError) {
    return NextResponse.json({ error: listingError.message }, { status: 500 });
  }

  if (!listing) {
    return NextResponse.json({ error: "LISTING_NOT_FOUND" }, { status: 404 });
  }

  const submitListing = listing as ListingForSubmit;

  if (submitListing.seller_id !== sellerId) {
    return NextResponse.json({ error: "SELLER_MISMATCH" }, { status: 403 });
  }

  if (submitListing.status === "PENDING") {
    return NextResponse.json({
      mode: "supabase",
      listingId: id,
      status: "PENDING",
      submittedAt,
    });
  }

  if (!editableStatuses.has(submitListing.status)) {
    return NextResponse.json(
      { error: "LISTING_NOT_SUBMITTABLE", status: submitListing.status },
      { status: 409 },
    );
  }

  const details = await validateSubmitRequirements(supabase, submitListing);

  if (details.length > 0) {
    return NextResponse.json(
      { error: "SUBMIT_REQUIREMENTS_NOT_MET", details },
      { status: 400 },
    );
  }

  const updateResult = await supabase
    .from("listings")
    .update({
      status: "PENDING",
      submitted_at: submittedAt,
      approved_at: null,
    })
    .eq("id", id)
    .eq("seller_id", sellerId);

  if (updateResult.error) {
    return NextResponse.json({ error: updateResult.error.message }, { status: 500 });
  }

  return NextResponse.json({
    mode: "supabase",
    listingId: id,
    status: "PENDING",
    submittedAt,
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

async function validateSubmitRequirements(
  supabase: NonNullable<ReturnType<typeof createSupabaseAdminClient>>,
  listing: ListingForSubmit,
) {
  const details: string[] = [];

  if (!listing.title?.trim()) {
    details.push("상품명이 필요합니다.");
  }

  if ((listing.short_description?.trim().length ?? 0) < 20) {
    details.push("짧은 설명은 20자 이상이어야 합니다.");
  }

  if ((listing.description_md?.trim().length ?? 0) < 20) {
    details.push("상세 설명은 20자 이상이어야 합니다.");
  }

  if (typeof listing.price_krw !== "number" || listing.price_krw < 0) {
    details.push("가격은 0원 이상이어야 합니다.");
  }

  const [{ data: tags, error: tagError }, { data: assets, error: assetError }, checksResult] =
    await Promise.all([
      supabase.from("listing_tech_tags").select("tag").eq("listing_id", listing.id),
      supabase.from("listing_assets").select("asset_type").eq("listing_id", listing.id),
      supabase
        .from("listing_launch_checks")
        .select("has_screenshot")
        .eq("listing_id", listing.id)
        .maybeSingle(),
    ]);

  if (tagError) {
    details.push(tagError.message);
  } else if (!tags || tags.length === 0) {
    details.push("기술 스택 태그를 1개 이상 추가해야 합니다.");
  }

  if (assetError) {
    details.push(assetError.message);
  } else {
    const assetTypes = new Set((assets ?? []).map((asset) => asset.asset_type));

    for (const assetType of requiredAssetTypes) {
      if (!assetTypes.has(assetType)) {
        details.push(`${assetType} 자료를 업로드해야 합니다.`);
      }
    }
  }

  if (checksResult.error) {
    details.push(checksResult.error.message);
  } else if (!checksResult.data) {
    details.push("Launch Pack 체크를 저장해야 합니다.");
  } else if (!listing.demo_url?.trim() && !checksResult.data.has_screenshot) {
    details.push("Live Demo URL 또는 스크린샷이 필요합니다.");
  }

  return details;
}
