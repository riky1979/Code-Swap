import { NextResponse } from "next/server";
import { resolveRequestUserId } from "@/lib/auth/request";
import {
  canUseRuntimeMockFallback,
  getProductionConfigError,
} from "@/lib/runtime-guards";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

type ListingAssetsRouteProps = {
  params: Promise<{
    id: string;
  }>;
};

type AssetType =
  | "SOURCE_ZIP"
  | "README"
  | "SETUP_GUIDE"
  | "ENV_EXAMPLE"
  | "SCREENSHOT"
  | "DOC_SAMPLE"
  | "OTHER";

type AssetVisibility = "PUBLIC_SAMPLE" | "PURCHASED_ONLY" | "SELLER_ONLY";

const allowedAssetTypes = new Set<AssetType>([
  "SOURCE_ZIP",
  "README",
  "SETUP_GUIDE",
  "ENV_EXAMPLE",
  "SCREENSHOT",
  "DOC_SAMPLE",
  "OTHER",
]);

const allowedVisibilities = new Set<AssetVisibility>([
  "PUBLIC_SAMPLE",
  "PURCHASED_ONLY",
  "SELLER_ONLY",
]);

const defaultUploadMaxBytes = 50 * 1024 * 1024;
const editableStatuses = new Set(["DRAFT", "NEEDS_CHANGES"]);

export async function POST(request: Request, { params }: ListingAssetsRouteProps) {
  const { id: listingId } = await params;
  const formData = await request.formData();
  const file = formData.get("file");
  const assetType = formData.get("assetType");
  const visibility = formData.get("visibility");

  if (!listingId) {
    return NextResponse.json({ error: "LISTING_ID_REQUIRED" }, { status: 400 });
  }

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "FILE_REQUIRED" }, { status: 400 });
  }

  if (!isAssetType(assetType)) {
    return NextResponse.json({ error: "INVALID_ASSET_TYPE" }, { status: 400 });
  }

  if (!isAssetVisibility(visibility)) {
    return NextResponse.json({ error: "INVALID_ASSET_VISIBILITY" }, { status: 400 });
  }

  if (assetType === "SOURCE_ZIP" && visibility !== "PURCHASED_ONLY") {
    return NextResponse.json({ error: "SOURCE_ZIP_MUST_BE_PRIVATE" }, { status: 400 });
  }

  const validationError = validateFile(file, assetType);

  if (validationError) {
    return NextResponse.json({ error: validationError }, { status: 400 });
  }

  const supabase = createSupabaseAdminClient();
  const sellerId = supabase ? await resolveSellerId(request, supabase) : null;

  if (!supabase || !sellerId) {
    if (!canUseRuntimeMockFallback()) {
      return NextResponse.json(
        !supabase
          ? getProductionConfigError("listing_asset_upload", [
              "NEXT_PUBLIC_SUPABASE_URL",
              "SUPABASE_SERVICE_ROLE_KEY",
            ])
          : { error: "SELLER_REQUIRED" },
        { status: !supabase ? 500 : 401 },
      );
    }

    return NextResponse.json({
      mode: "mock",
      assetId: crypto.randomUUID(),
      listingId,
      assetType,
      visibility,
      fileName: sanitizeFileName(file.name),
      sizeBytes: file.size,
    });
  }

  const { data: listing, error: listingError } = await supabase
    .from("listings")
    .select("id, seller_id, status")
    .eq("id", listingId)
    .maybeSingle();

  if (listingError) {
    return NextResponse.json({ error: listingError.message }, { status: 500 });
  }

  if (!listing) {
    return NextResponse.json({ error: "LISTING_NOT_FOUND" }, { status: 404 });
  }

  if (listing.seller_id !== sellerId) {
    return NextResponse.json({ error: "SELLER_MISMATCH" }, { status: 403 });
  }

  if (!editableStatuses.has(listing.status as string)) {
    return NextResponse.json(
      { error: "LISTING_NOT_EDITABLE", status: listing.status },
      { status: 409 },
    );
  }

  const assetId = crypto.randomUUID();
  const fileName = sanitizeFileName(file.name);
  const storageKey = createStorageKey({
    listingId,
    assetId,
    fileName,
    visibility,
    assetType,
  });
  const bucketName = visibility === "PUBLIC_SAMPLE" ? "listing-public" : "listing-private";
  const uploadResult = await supabase.storage
    .from(bucketName)
    .upload(storageKey, file, {
      contentType: file.type || "application/octet-stream",
      upsert: false,
    });

  if (uploadResult.error) {
    return NextResponse.json({ error: uploadResult.error.message }, { status: 500 });
  }

  const insertResult = await supabase
    .from("listing_assets")
    .insert({
      id: assetId,
      listing_id: listingId,
      asset_type: assetType,
      visibility,
      storage_key: storageKey,
      file_name: fileName,
      content_type: file.type || null,
      size_bytes: file.size,
      sort_order: getSortOrder(assetType),
    })
    .select("id, storage_key")
    .single();

  if (insertResult.error || !insertResult.data) {
    await supabase.storage.from(bucketName).remove([storageKey]);
    return NextResponse.json(
      { error: insertResult.error?.message ?? "ASSET_CREATE_FAILED" },
      { status: 500 },
    );
  }

  return NextResponse.json({
    mode: "supabase",
    assetId: insertResult.data.id,
    listingId,
    assetType,
    visibility,
    fileName,
    storageKey: insertResult.data.storage_key,
    sizeBytes: file.size,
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

function validateFile(file: File, assetType: AssetType) {
  if (file.size <= 0) {
    return "EMPTY_FILE";
  }

  if (file.size > getUploadMaxBytes()) {
    return "FILE_TOO_LARGE";
  }

  if (assetType === "SOURCE_ZIP" && !file.name.toLowerCase().endsWith(".zip")) {
    return "SOURCE_ZIP_REQUIRES_ZIP_EXTENSION";
  }

  return null;
}

function createStorageKey({
  listingId,
  assetId,
  fileName,
  visibility,
  assetType,
}: {
  listingId: string;
  assetId: string;
  fileName: string;
  visibility: AssetVisibility;
  assetType: AssetType;
}) {
  const scope = visibility === "PUBLIC_SAMPLE" ? "public" : "private";
  const category = assetType.toLowerCase().replace(/_/g, "-");
  return `listings/${listingId}/${scope}/${category}/${assetId}-${fileName}`;
}

function sanitizeFileName(fileName: string) {
  return (
    fileName
      .split(/[\\/]/)
      .at(-1)
      ?.replace(/[^a-zA-Z0-9._-]/g, "-")
      .replace(/-+/g, "-")
      .slice(0, 120) || "asset"
  );
}

function getUploadMaxBytes() {
  const configured = Number(process.env.CODESWAP_UPLOAD_MAX_BYTES);

  if (Number.isInteger(configured) && configured > 0) {
    return configured;
  }

  return defaultUploadMaxBytes;
}

function getSortOrder(assetType: AssetType) {
  const order: Record<AssetType, number> = {
    SOURCE_ZIP: 10,
    README: 20,
    SETUP_GUIDE: 30,
    ENV_EXAMPLE: 40,
    SCREENSHOT: 50,
    DOC_SAMPLE: 60,
    OTHER: 90,
  };

  return order[assetType];
}

function isAssetType(value: FormDataEntryValue | null): value is AssetType {
  return typeof value === "string" && allowedAssetTypes.has(value as AssetType);
}

function isAssetVisibility(value: FormDataEntryValue | null): value is AssetVisibility {
  return typeof value === "string" && allowedVisibilities.has(value as AssetVisibility);
}
