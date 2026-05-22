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
import { redactSecretValues } from "@/lib/secret-redaction";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

type AssetContentRouteProps = {
  params: Promise<{
    id: string;
  }>;
};

const mockAssetContent: Record<string, string> = {
  "20000000-0000-0000-0000-000000000003": `# TossPayments 멤버십 스타터

Next.js App Router와 Supabase를 기준으로 결제 성공 후 멤버십 권한을 확인하는 스타터입니다.

## 빠른 시작

1. 패키지를 설치합니다.
2. .env.example을 복사해 필요한 키를 채웁니다.
3. 로컬 서버를 실행하고 샌드박스 결제를 확인합니다.`,
  "20000000-0000-0000-0000-000000000004": `# Setup Guide

1. Supabase 프로젝트를 만들고 마이그레이션을 적용합니다.
2. TossPayments 샌드박스 클라이언트 키와 시크릿 키를 설정합니다.
3. 결제 성공 후 권한 테이블이 생성되는지 확인합니다.
4. 배포 환경에도 동일한 환경변수를 등록합니다.`,
  "20000000-0000-0000-0000-000000000005": `NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=
NEXT_PUBLIC_TOSS_CLIENT_KEY=
TOSS_SECRET_KEY=`,
};

const readableAssetTypes = new Set(["README", "SETUP_GUIDE", "ENV_EXAMPLE", "DOC_SAMPLE"]);
const defaultPreviewMaxBytes = 512 * 1024;

export async function GET(request: Request, { params }: AssetContentRouteProps) {
  const { id } = await params;

  if (!id) {
    return NextResponse.json({ error: "ASSET_ID_REQUIRED" }, { status: 400 });
  }

  const supabase = createSupabaseAdminClient();

  if (!supabase) {
    if (!canUseRuntimeMockFallback()) {
      return NextResponse.json(
        getProductionConfigError("asset_content", [
          "NEXT_PUBLIC_SUPABASE_URL",
          "SUPABASE_SERVICE_ROLE_KEY",
        ]),
        { status: 500 },
      );
    }

    const content = mockAssetContent[id];

    if (!content) {
      return NextResponse.json({ error: "ASSET_NOT_TEXT_READABLE" }, { status: 415 });
    }

    const redaction = redactSecretValues(content);

    return NextResponse.json({
      mode: "mock",
      assetId: id,
      content: redaction.content,
      redactedSecrets: redaction.redactedCount > 0,
    });
  }

  const assetLookup = await getAssetWithListing(supabase, id);

  if ("error" in assetLookup) {
    return NextResponse.json({ error: assetLookup.error }, { status: assetLookup.status });
  }

  const { asset, listing } = assetLookup;

  if (!isReadableTextAsset(asset)) {
    return NextResponse.json({ error: "ASSET_NOT_TEXT_READABLE" }, { status: 415 });
  }

  if (asset.size_bytes && asset.size_bytes > getPreviewMaxBytes()) {
    return NextResponse.json({ error: "ASSET_CONTENT_TOO_LARGE" }, { status: 413 });
  }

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

  const { data, error } = await supabase.storage
    .from(getAssetBucketName(asset))
    .download(asset.storage_key);

  if (error || !data) {
    return NextResponse.json(
      { error: error?.message ?? "ASSET_CONTENT_DOWNLOAD_FAILED" },
      { status: 500 },
    );
  }

  await touchLibraryAccessedAt({
    supabase,
    userId,
    listingId: asset.listing_id,
  });

  const redaction = redactSecretValues(await data.text());

  return NextResponse.json({
    mode: "supabase",
    assetId: asset.id,
    fileName: asset.file_name,
    content: redaction.content,
    redactedSecrets: redaction.redactedCount > 0,
  });
}

function isReadableTextAsset(asset: {
  asset_type: string;
  content_type: string | null;
  file_name: string;
}) {
  const fileName = asset.file_name.toLowerCase();
  return (
    readableAssetTypes.has(asset.asset_type) ||
    asset.content_type?.startsWith("text/") ||
    fileName.endsWith(".md") ||
    fileName.endsWith(".txt") ||
    fileName.endsWith(".env") ||
    fileName.endsWith(".example")
  );
}

function getPreviewMaxBytes() {
  const configured = Number(process.env.CODESWAP_TEXT_PREVIEW_MAX_BYTES);

  if (Number.isInteger(configured) && configured > 0) {
    return configured;
  }

  return defaultPreviewMaxBytes;
}
