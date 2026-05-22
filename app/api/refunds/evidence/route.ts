import { NextResponse } from "next/server";
import { resolveRequestUserId } from "@/lib/auth/request";
import {
  canUseRuntimeMockFallback,
  getProductionConfigError,
} from "@/lib/runtime-guards";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

type OrderForEvidence = {
  id: string;
  listing_id: string;
  buyer_id: string;
  payment_status: string;
};

const allowedExtensions = new Set([
  ".gif",
  ".jpeg",
  ".jpg",
  ".log",
  ".md",
  ".pdf",
  ".png",
  ".txt",
  ".webp",
]);
const defaultMaxBytes = 10 * 1024 * 1024;

export async function POST(request: Request) {
  const formData = await request.formData();
  const orderId = formData.get("orderId");
  const file = formData.get("file");

  if (typeof orderId !== "string" || orderId.length === 0) {
    return NextResponse.json({ error: "ORDER_ID_REQUIRED" }, { status: 400 });
  }

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "FILE_REQUIRED" }, { status: 400 });
  }

  const validationError = validateFile(file);

  if (validationError) {
    return NextResponse.json({ error: validationError }, { status: 400 });
  }

  const supabase = createSupabaseAdminClient();
  const buyerId = supabase ? await resolveBuyerId(request, supabase) : null;
  const fileName = sanitizeFileName(file.name);

  if (!supabase || !buyerId) {
    if (!canUseRuntimeMockFallback()) {
      return NextResponse.json(
        !supabase
          ? getProductionConfigError("refund_evidence_upload", [
              "NEXT_PUBLIC_SUPABASE_URL",
              "SUPABASE_SERVICE_ROLE_KEY",
            ])
          : { error: "BUYER_REQUIRED" },
        { status: !supabase ? 500 : 401 },
      );
    }

    return NextResponse.json({
      mode: "mock",
      assetId: crypto.randomUUID(),
      orderId,
      fileName,
      sizeBytes: file.size,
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

  const orderRow = order as OrderForEvidence;

  if (orderRow.buyer_id !== buyerId) {
    return NextResponse.json({ error: "BUYER_MISMATCH" }, { status: 403 });
  }

  if (orderRow.payment_status !== "DELIVERED") {
    return NextResponse.json({ error: "ORDER_NOT_REFUNDABLE" }, { status: 409 });
  }

  const assetId = crypto.randomUUID();
  const storageKey = `refunds/${orderRow.id}/evidence/${assetId}-${fileName}`;
  const uploadResult = await supabase.storage
    .from("listing-private")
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
      listing_id: orderRow.listing_id,
      asset_type: "OTHER",
      visibility: "SELLER_ONLY",
      storage_key: storageKey,
      file_name: fileName,
      content_type: file.type || null,
      size_bytes: file.size,
      sort_order: 100,
    })
    .select("id")
    .single();

  if (insertResult.error || !insertResult.data) {
    await supabase.storage.from("listing-private").remove([storageKey]);
    return NextResponse.json(
      { error: insertResult.error?.message ?? "EVIDENCE_ASSET_CREATE_FAILED" },
      { status: 500 },
    );
  }

  return NextResponse.json({
    mode: "supabase",
    assetId: insertResult.data.id,
    orderId: orderRow.id,
    fileName,
    sizeBytes: file.size,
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

function validateFile(file: File) {
  if (file.size <= 0) {
    return "EMPTY_FILE";
  }

  if (file.size > getMaxBytes()) {
    return "FILE_TOO_LARGE";
  }

  const fileName = file.name.toLowerCase();
  const extension = fileName.includes(".")
    ? fileName.slice(fileName.lastIndexOf("."))
    : "";

  if (!allowedExtensions.has(extension)) {
    return "UNSUPPORTED_EVIDENCE_FILE_TYPE";
  }

  return null;
}

function getMaxBytes() {
  const configured = Number(process.env.CODESWAP_REFUND_EVIDENCE_MAX_BYTES);

  if (Number.isInteger(configured) && configured > 0) {
    return configured;
  }

  return defaultMaxBytes;
}

function sanitizeFileName(fileName: string) {
  const normalized = fileName.trim().replace(/[/\\]/g, "-");
  return normalized.replace(/[^a-zA-Z0-9._ -]/g, "_") || "refund-evidence";
}
