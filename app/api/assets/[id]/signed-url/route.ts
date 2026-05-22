import { NextResponse } from "next/server";
import {
  canAccessAsset,
  getAssetBucketName,
  getAssetWithListing,
  resolveAssetUserId,
  touchLibraryAccessedAt,
} from "@/lib/asset-access";
import {
  canUseRuntimeMockFallback,
  getProductionConfigError,
} from "@/lib/runtime-guards";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

type SignedUrlRouteProps = {
  params: Promise<{
    id: string;
  }>;
};

const DEFAULT_SIGNED_URL_EXPIRES_SECONDS = 300;

export async function GET(request: Request, { params }: SignedUrlRouteProps) {
  const { id } = await params;

  if (!id) {
    return NextResponse.json({ error: "ASSET_ID_REQUIRED" }, { status: 400 });
  }

  const supabase = createSupabaseAdminClient();
  const expiresIn = getSignedUrlExpiresIn();

  if (!supabase) {
    if (!canUseRuntimeMockFallback()) {
      return NextResponse.json(
        getProductionConfigError("asset_signed_url", [
          "NEXT_PUBLIC_SUPABASE_URL",
          "SUPABASE_SERVICE_ROLE_KEY",
        ]),
        { status: 500 },
      );
    }

    return NextResponse.json({
      mode: "mock",
      assetId: id,
      signedUrl: `/mock-downloads/${id}`,
      expiresIn,
    });
  }

  const assetLookup = await getAssetWithListing(supabase, id);

  if ("error" in assetLookup) {
    return NextResponse.json({ error: assetLookup.error }, { status: assetLookup.status });
  }

  const { asset, listing } = assetLookup;
  const userId = await resolveAssetUserId(request, supabase);
  const access = await canAccessAsset({
    supabase,
    asset,
    listing,
    userId,
  });

  if (!access.allowed) {
    return NextResponse.json({ error: access.error }, { status: access.status });
  }

  const bucketName = getAssetBucketName(asset);
  const { data, error } = await supabase.storage
    .from(bucketName)
    .createSignedUrl(asset.storage_key, expiresIn, {
      download: asset.file_name,
    });

  if (error || !data?.signedUrl) {
    return NextResponse.json(
      { error: error?.message ?? "SIGNED_URL_CREATE_FAILED" },
      { status: 500 },
    );
  }

  await touchLibraryAccessedAt({
    supabase,
    userId,
    listingId: asset.listing_id,
  });

  return NextResponse.json({
    mode: "supabase",
    assetId: asset.id,
    fileName: asset.file_name,
    signedUrl: data.signedUrl,
    expiresIn,
  });
}

function getSignedUrlExpiresIn() {
  const configured = Number(process.env.CODESWAP_SIGNED_URL_EXPIRES_SECONDS);

  if (Number.isInteger(configured) && configured > 0 && configured <= 3600) {
    return configured;
  }

  return DEFAULT_SIGNED_URL_EXPIRES_SECONDS;
}
