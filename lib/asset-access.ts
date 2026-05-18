import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { resolveRequestUserId } from "@/lib/auth/request";

export type AssetRow = {
  id: string;
  listing_id: string;
  asset_type: string;
  visibility: "PUBLIC_SAMPLE" | "PURCHASED_ONLY" | "SELLER_ONLY";
  storage_key: string;
  file_name: string;
  content_type: string | null;
  size_bytes: number | null;
};

export type ListingAccessRow = {
  id: string;
  seller_id: string;
  status: string;
};

export async function getAssetWithListing(
  supabase: NonNullable<ReturnType<typeof createSupabaseAdminClient>>,
  assetId: string,
) {
  const { data: asset, error: assetError } = await supabase
    .from("listing_assets")
    .select("id, listing_id, asset_type, visibility, storage_key, file_name, content_type, size_bytes")
    .eq("id", assetId)
    .maybeSingle();

  if (assetError) {
    return { error: assetError.message, status: 500 };
  }

  if (!asset) {
    return { error: "ASSET_NOT_FOUND", status: 404 };
  }

  const assetRow = asset as AssetRow;
  const { data: listing, error: listingError } = await supabase
    .from("listings")
    .select("id, seller_id, status")
    .eq("id", assetRow.listing_id)
    .maybeSingle();

  if (listingError) {
    return { error: listingError.message, status: 500 };
  }

  if (!listing) {
    return { error: "LISTING_NOT_FOUND", status: 404 };
  }

  return {
    asset: assetRow,
    listing: listing as ListingAccessRow,
  };
}

export async function resolveAssetUserId(
  request: Request,
  supabase: NonNullable<ReturnType<typeof createSupabaseAdminClient>>,
) {
  return (await resolveRequestUserId(request, supabase)) ??
    process.env.CODESWAP_DEV_BUYER_ID ??
    null;
}

export async function canAccessAsset({
  supabase,
  asset,
  listing,
  userId,
}: {
  supabase: NonNullable<ReturnType<typeof createSupabaseAdminClient>>;
  asset: AssetRow;
  listing: ListingAccessRow;
  userId: string | null;
}) {
  if (asset.visibility === "PUBLIC_SAMPLE") {
    return listing.status === "ACTIVE"
      ? { allowed: true }
      : { allowed: false, error: "LISTING_NOT_PUBLIC", status: 403 };
  }

  if (!userId) {
    return { allowed: false, error: "AUTH_REQUIRED", status: 401 };
  }

  if (listing.seller_id === userId) {
    return { allowed: true };
  }

  const { data: profile } = await supabase
    .from("user_profiles")
    .select("role")
    .eq("id", userId)
    .maybeSingle();

  if (profile?.role === "ADMIN") {
    return { allowed: true };
  }

  if (asset.visibility === "SELLER_ONLY") {
    return { allowed: false, error: "SELLER_ONLY_ASSET", status: 403 };
  }

  const { data: libraryItem, error } = await supabase
    .from("library_items")
    .select("id")
    .eq("buyer_id", userId)
    .eq("listing_id", asset.listing_id)
    .maybeSingle();

  if (error) {
    return { allowed: false, error: error.message, status: 500 };
  }

  return libraryItem?.id
    ? { allowed: true }
    : { allowed: false, error: "PURCHASE_REQUIRED", status: 403 };
}

export async function touchLibraryAccessedAt({
  supabase,
  userId,
  listingId,
}: {
  supabase: NonNullable<ReturnType<typeof createSupabaseAdminClient>>;
  userId: string | null;
  listingId: string;
}) {
  if (!userId) {
    return;
  }

  await supabase
    .from("library_items")
    .update({ last_accessed_at: new Date().toISOString() })
    .eq("buyer_id", userId)
    .eq("listing_id", listingId);
}

export function getAssetBucketName(asset: AssetRow) {
  return asset.visibility === "PUBLIC_SAMPLE" ? "listing-public" : "listing-private";
}
