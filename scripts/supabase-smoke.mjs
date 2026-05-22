// Supabase-backed smoke checks. Requires a built app and a seeded Supabase project.
import { existsSync, readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import {
  assert,
  createFileFormData,
  jsonRequest,
  startSmokeServer,
} from "./smoke-helpers.mjs";

loadLocalEnv();

const requiredEnv = [
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
];
const missingEnv = requiredEnv.filter((key) => !process.env[key]);

if (missingEnv.length > 0) {
  console.error(`[supabase-smoke] Missing required env: ${missingEnv.join(", ")}`);
  process.exit(1);
}

const seed = {
  adminEmail: process.env.CODESWAP_SMOKE_ADMIN_EMAIL ?? "admin@example.com",
  adminId: process.env.CODESWAP_DEV_ADMIN_ID ?? "00000000-0000-0000-0000-000000000003",
  assetIds: {
    readme: "20000000-0000-0000-0000-000000000003",
    screenshot: "20000000-0000-0000-0000-000000000001",
    sourceZip: "20000000-0000-0000-0000-000000000002",
  },
  buyerId: process.env.CODESWAP_DEV_BUYER_ID ?? "00000000-0000-0000-0000-000000000002",
  listingId: "10000000-0000-0000-0000-000000000001",
  listingSlug: "toss-membership-starter",
  password: process.env.CODESWAP_SMOKE_PASSWORD ?? "password123",
  sellerEmail: process.env.CODESWAP_SMOKE_SELLER_EMAIL ?? "seller@example.com",
  sellerId: process.env.CODESWAP_DEV_SELLER_ID ?? "00000000-0000-0000-0000-000000000001",
};
const port = Number(process.env.CODESWAP_SUPABASE_SMOKE_PORT ?? 3011);
const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false } },
);
const supabaseAuth = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  { auth: { persistSession: false } },
);
const server = startSmokeServer({
  port,
  env: createSupabaseSmokeEnv(process.env),
});
const createdDraftIds = [];
const createdInquiryIds = [];
const uploadedStorageObjects = [];

async function main() {
  try {
    await assertSeedData();
    await seedStorageFixtures();
    await server.waitUntilReady();

    const buyerToken = await signIn("buyer@example.com");
    const sellerToken = await signIn(seed.sellerEmail);
    const adminToken = await signIn(seed.adminEmail);

    await assertRlsFailureFlow(buyerToken, sellerToken);
    await assertHtml("/", ["CodeSwap", "TossPayments"]);
    await assertHtml(`/listings/${seed.listingSlug}`, ["판매자 문의", "TossPayments 멤버십 스타터"]);
    await assertHtml(
      "/seller/inquiries",
      ["판매자 문의 내역", "구매 전 TossPayments 테스트 계정 준비 범위"],
      sellerToken,
    );
    await assertHtml("/admin/notifications", ["알림 Outbox", "지금 재시도"], adminToken);
    await assertAdminPageRejectsUser(buyerToken);
    await assertStorageReadFlow(adminToken, sellerToken, buyerToken);
    await assertStorageUploadFlow(sellerToken, buyerToken);
    await assertSellerInquiryWriteFlow(sellerToken, buyerToken);

    console.log("Supabase smoke tests passed");
  } finally {
    await cleanup();
    server.stop();
  }
}

async function assertSeedData() {
  const { data: listing, error: listingError } = await supabaseAdmin
    .from("listings")
    .select("id, seller_id, status, slug")
    .eq("id", seed.listingId)
    .maybeSingle();

  assert(!listingError, `seed listing query should succeed: ${listingError?.message}`);
  assert(listing?.status === "ACTIVE", "seed listing should be ACTIVE");
  assert(listing?.seller_id === seed.sellerId, "seed listing should belong to seller");
  assert(listing?.slug === seed.listingSlug, "seed listing slug should match public route");

  const { data: inquiry, error: inquiryError } = await supabaseAdmin
    .from("seller_inquiries")
    .select("id, seller_id, listing_id")
    .eq("seller_id", seed.sellerId)
    .eq("listing_id", seed.listingId)
    .limit(1)
    .maybeSingle();

  assert(!inquiryError, `seed inquiry query should succeed: ${inquiryError?.message}`);
  assert(Boolean(inquiry), "seed seller inquiry should exist");

  const { data: assets, error: assetError } = await supabaseAdmin
    .from("listing_assets")
    .select("id")
    .eq("listing_id", seed.listingId)
    .in("id", Object.values(seed.assetIds));

  assert(!assetError, `seed asset query should succeed: ${assetError?.message}`);
  assert(assets?.length === Object.values(seed.assetIds).length, "seed storage asset rows should exist");

  const { data: libraryItem, error: libraryError } = await supabaseAdmin
    .from("library_items")
    .select("id")
    .eq("buyer_id", seed.buyerId)
    .eq("listing_id", seed.listingId)
    .maybeSingle();

  assert(!libraryError, `seed library item query should succeed: ${libraryError?.message}`);
  assert(Boolean(libraryItem), "seed buyer library access should exist");
}

async function seedStorageFixtures() {
  await ensureBucket("listing-public", true);
  await ensureBucket("listing-private", false);
  await uploadFixture(
    "listing-public",
    "listings/10000000-0000-0000-0000-000000000001/public/screenshots/20000000-0000-0000-0000-000000000001.png",
    "codeswap screenshot fixture",
    "image/png",
  );
  await uploadFixture(
    "listing-private",
    "listings/10000000-0000-0000-0000-000000000001/private/source/20000000-0000-0000-0000-000000000002.zip",
    "codeswap source zip fixture",
    "application/zip",
  );
  await uploadFixture(
    "listing-private",
    "listings/10000000-0000-0000-0000-000000000001/private/readme/20000000-0000-0000-0000-000000000003-readme.md",
    `# TossPayments 멤버십 스타터

Supabase smoke fixture README입니다.

## 빠른 시작

환경 변수를 채우고 로컬 서버를 실행합니다.`,
    "text/markdown",
  );
  await uploadFixture(
    "listing-private",
    "listings/10000000-0000-0000-0000-000000000001/private/setup-guide/20000000-0000-0000-0000-000000000004-setup-guide.md",
    "# Setup Guide\n\nSupabase 마이그레이션과 TossPayments 키를 설정합니다.",
    "text/markdown",
  );
  await uploadFixture(
    "listing-private",
    "listings/10000000-0000-0000-0000-000000000001/private/env-example/20000000-0000-0000-0000-000000000005-.env.example",
    "NEXT_PUBLIC_SUPABASE_URL=\nNEXT_PUBLIC_SUPABASE_ANON_KEY=\nSUPABASE_SERVICE_ROLE_KEY=\n",
    "text/plain",
  );
}

async function ensureBucket(bucketName, isPublic) {
  const { error } = await supabaseAdmin.storage.createBucket(bucketName, {
    public: isPublic,
  });

  if (error && !/already exists/i.test(error.message)) {
    throw new Error(`${bucketName} bucket should be available: ${error.message}`);
  }
}

async function uploadFixture(bucketName, path, content, contentType) {
  const { error } = await supabaseAdmin.storage
    .from(bucketName)
    .upload(path, new Blob([content], { type: contentType }), {
      contentType,
      upsert: true,
    });

  assert(!error, `${bucketName}/${path} fixture upload should succeed: ${error?.message}`);
}

async function assertStorageReadFlow(adminToken, sellerToken, buyerToken) {
  const publicSignedUrl = await getJson(`/api/assets/${seed.assetIds.screenshot}/signed-url`);

  assert(publicSignedUrl.mode === "supabase", "public asset signed URL should use Supabase mode");
  assert(Boolean(publicSignedUrl.signedUrl), "public asset should return signed URL");
  assert(publicSignedUrl.expiresIn <= 3600, "public signed URL expiry should be bounded");

  const unauthenticatedPrivateAsset = await getJson(
    `/api/assets/${seed.assetIds.sourceZip}/signed-url`,
    undefined,
    401,
  );

  assert(
    unauthenticatedPrivateAsset.error === "AUTH_REQUIRED",
    "private asset signed URL should require authentication",
  );

  const readmeContent = await getJson(`/api/assets/${seed.assetIds.readme}/content`, sellerToken);

  assert(readmeContent.mode === "supabase", "private text asset content should use Supabase mode");
  assert(
    readmeContent.content?.includes("Supabase smoke fixture README"),
    "private text asset should return uploaded fixture content",
  );

  const buyerSignedUrl = await getJson(`/api/assets/${seed.assetIds.sourceZip}/signed-url`, buyerToken);

  assert(buyerSignedUrl.mode === "supabase", "buyer signed URL should use Supabase mode");
  assert(Boolean(buyerSignedUrl.signedUrl), "buyer should receive purchased asset signed URL");
  assert(buyerSignedUrl.fileName === "toss-membership-starter.zip", "buyer signed URL should include file name");

  const sellerSignedUrl = await getJson(`/api/assets/${seed.assetIds.sourceZip}/signed-url`, sellerToken);

  assert(sellerSignedUrl.mode === "supabase", "seller signed URL should use Supabase mode");
  assert(Boolean(sellerSignedUrl.signedUrl), "seller should access own private asset");

  const adminSignedUrl = await getJson(`/api/assets/${seed.assetIds.sourceZip}/signed-url`, adminToken);

  assert(adminSignedUrl.mode === "supabase", "admin signed URL should use Supabase mode");
  assert(Boolean(adminSignedUrl.signedUrl), "admin should access private asset");

  const adminReadmeContent = await getJson(`/api/assets/${seed.assetIds.readme}/content`, adminToken);

  assert(adminReadmeContent.mode === "supabase", "admin text asset content should use Supabase mode");
  assert(
    adminReadmeContent.content?.includes("Supabase smoke fixture README"),
    "admin should read private text asset content",
  );
}

async function assertRlsFailureFlow(buyerToken, sellerToken) {
  const buyerClient = createUserClient(buyerToken);
  const sellerClient = createUserClient(sellerToken);
  const { data: buyerInquiries, error: buyerInquiryError } = await buyerClient
    .from("seller_inquiries")
    .select("id")
    .limit(1);

  assert(!buyerInquiryError, `buyer seller_inquiries RLS query should succeed: ${buyerInquiryError?.message}`);
  assert(buyerInquiries?.length === 0, "buyer should not read seller inquiries through RLS");

  const { data: buyerNotifications, error: buyerNotificationError } = await buyerClient
    .from("notification_events")
    .select("id")
    .limit(1);

  assert(
    !buyerNotificationError,
    `buyer notification_events RLS query should succeed: ${buyerNotificationError?.message}`,
  );
  assert(buyerNotifications?.length === 0, "buyer should not read notification events through RLS");

  const { data: sellerNotifications, error: sellerNotificationError } = await sellerClient
    .from("notification_events")
    .select("id")
    .limit(1);

  assert(
    !sellerNotificationError,
    `seller notification_events RLS query should succeed: ${sellerNotificationError?.message}`,
  );
  assert(sellerNotifications?.length === 0, "seller should not read notification events through RLS");
}

async function assertStorageUploadFlow(sellerToken, buyerToken) {
  const draft = await postJson(
    "/api/listings/drafts",
    {
      listingType: "CODE_PACK",
      fields: {
        title: "Supabase Smoke Draft",
        slug: `supabase-smoke-draft-${Date.now()}`,
        shortDescription: "Supabase smoke upload draft",
        description: "Supabase smoke upload draft description",
        setupMinutes: "10",
        monthlyCostMin: "0",
        monthlyCostMax: "0",
        priceKrw: "1000",
      },
      selectedTags: ["Next.js", "Supabase"],
      launchChecks: [true, true, true, true, false, false, false, true],
    },
    sellerToken,
  );
  const draftId = draft.draftId;

  assert(draft.mode === "supabase", "draft create should use Supabase mode");
  assert(Boolean(draftId), "draft create should return draft id");
  createdDraftIds.push(draftId);

  const rejectedUpload = await postForm(
    `/api/listings/${draftId}/assets`,
    createReadmeUploadForm("buyer should not upload to seller draft"),
    buyerToken,
    403,
  );

  assert(rejectedUpload.error === "SELLER_MISMATCH", "buyer upload to seller draft should be rejected");

  const uploadForm = createReadmeUploadForm("# Supabase upload smoke\n\nUploaded through listing asset API.");
  const upload = await postForm(`/api/listings/${draftId}/assets`, uploadForm, sellerToken);

  assert(upload.mode === "supabase", "asset upload should use Supabase mode");
  assert(upload.assetType === "README", "asset upload should echo README type");
  assert(upload.visibility === "PURCHASED_ONLY", "asset upload should echo private visibility");
  assert(Boolean(upload.storageKey), "asset upload should return storage key");
  uploadedStorageObjects.push({ bucket: "listing-private", path: upload.storageKey });

  const { data: asset, error: assetError } = await supabaseAdmin
    .from("listing_assets")
    .select("id, listing_id, asset_type, visibility, storage_key")
    .eq("id", upload.assetId)
    .maybeSingle();

  assert(!assetError, `uploaded asset row query should succeed: ${assetError?.message}`);
  assert(asset?.listing_id === draftId, "uploaded asset row should belong to draft");
  assert(asset?.storage_key === upload.storageKey, "uploaded asset row should store returned key");

  const { data: objectData, error: downloadError } = await supabaseAdmin.storage
    .from("listing-private")
    .download(upload.storageKey);

  assert(!downloadError, `uploaded storage object should download: ${downloadError?.message}`);
  assert(Boolean(objectData), "uploaded storage object should return body");
  assert(
    (await objectData.text()).includes("Supabase upload smoke"),
    "uploaded storage object should contain fixture content",
  );
}

async function assertSellerInquiryWriteFlow(sellerToken, buyerToken) {
  const inquiry = await postJson("/api/inquiries/seller", {
    listingId: seed.listingSlug,
    listingTitle: "TossPayments 멤버십 스타터",
    sellerName: "minho.dev",
    orderId: "supabase-smoke-order",
    contactEmail: "buyer@example.com",
    message: "Supabase smoke test에서 판매자 문의 저장과 후속 상태 변경을 확인합니다.",
  });
  const inquiryId = inquiry.inquiryId;
  createdInquiryIds.push(inquiryId);

  assert(inquiry.notification?.type === "SELLER_INQUIRY", "inquiry should create seller notification");
  assert(inquiry.mode === "mock_email", "supabase smoke should not send real email");
  assert(Boolean(inquiryId), "inquiry should return id");

  const created = await getSellerInquiry(inquiryId);
  assert(created?.seller_id === seed.sellerId, "created inquiry should resolve seller id");
  assert(created?.listing_id === seed.listingId, "created inquiry should resolve listing id");
  assert(created?.notification_status === "PENDING", "created inquiry should store notification status");

  const rejected = await patchJson(
    `/api/seller/inquiries/${inquiryId}/status`,
    { status: "RESOLVED" },
    buyerToken,
    403,
  );

  assert(rejected.error === "INQUIRY_SELLER_MISMATCH", "buyer should not update seller inquiry status");

  const resolved = await patchJson(
    `/api/seller/inquiries/${inquiryId}/status`,
    { status: "RESOLVED" },
    sellerToken,
  );

  assert(resolved.mode === "supabase", "seller inquiry status should use Supabase mode");
  assert(resolved.inquiryStatus === "RESOLVED", "seller inquiry status should resolve");

  const noted = await patchJson(
    `/api/seller/inquiries/${inquiryId}/note`,
    { note: "Supabase smoke note" },
    sellerToken,
  );

  assert(noted.mode === "supabase", "seller inquiry note should use Supabase mode");
  assert(noted.sellerNote === "Supabase smoke note", "seller inquiry note should persist");

  const updated = await getSellerInquiry(inquiryId);
  assert(updated?.status === "RESOLVED", "database inquiry status should be resolved");
  assert(updated?.seller_note === "Supabase smoke note", "database inquiry note should match");
}

async function getSellerInquiry(inquiryId) {
  const { data, error } = await supabaseAdmin
    .from("seller_inquiries")
    .select("id, seller_id, listing_id, status, seller_note, notification_status")
    .eq("id", inquiryId)
    .maybeSingle();

  assert(!error, `seller inquiry lookup should succeed: ${error?.message}`);
  return data;
}

async function assertAdminPageRejectsUser(token) {
  const response = await fetch(`${server.baseUrl}/admin/notifications`, {
    headers: { Cookie: authCookie(token) },
    redirect: "manual",
  });
  const location = response.headers.get("location") ?? "";
  const html = await response.text();
  const redirectsToForbidden =
    location.includes("/forbidden") ||
    (response.status === 200 && html.includes("NEXT_REDIRECT") && html.includes("/forbidden"));

  assert(
    response.status >= 300 && response.status < 400 || redirectsToForbidden,
    `/admin/notifications should redirect non-admin users, received ${response.status}`,
  );
  assert(redirectsToForbidden, "non-admin redirect should point to forbidden page");
}

async function assertHtml(path, expectedTexts, token) {
  const response = await fetch(`${server.baseUrl}${path}`, {
    headers: token ? { Cookie: authCookie(token) } : undefined,
    redirect: "manual",
  });
  const html = await response.text();

  assert(response.status === 200, `${path} should return 200, received ${response.status}`);
  expectedTexts.forEach((text) => {
    assert(html.includes(text), `${path} should include ${JSON.stringify(text)}`);
  });
}

async function postJson(path, body, token) {
  const request = jsonRequest(body);
  const response = await fetch(`${server.baseUrl}${path}`, {
    ...request,
    headers: {
      ...request.headers,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });
  const json = await response.json();

  assert(response.status === 200, `${path} should return 200, received ${response.status}`);
  return json;
}

async function postForm(path, formData, token, expectedStatus = 200) {
  const response = await fetch(`${server.baseUrl}${path}`, {
    method: "POST",
    body: formData,
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  const json = await response.json();

  assert(
    response.status === expectedStatus,
    `${path} should return ${expectedStatus}, received ${response.status}: ${JSON.stringify(json)}`,
  );
  return json;
}

async function getJson(path, token, expectedStatus = 200) {
  const response = await fetch(`${server.baseUrl}${path}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
  const json = await response.json();

  assert(
    response.status === expectedStatus,
    `${path} should return ${expectedStatus}, received ${response.status}: ${JSON.stringify(json)}`,
  );
  return json;
}

async function patchJson(path, body, token, expectedStatus = 200) {
  const response = await fetch(`${server.baseUrl}${path}`, {
    ...jsonRequest(body, "PATCH"),
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
  });
  const json = await response.json();

  assert(
    response.status === expectedStatus,
    `${path} should return ${expectedStatus}, received ${response.status}: ${JSON.stringify(json)}`,
  );
  return json;
}

async function signIn(email) {
  const { data, error } = await supabaseAuth.auth.signInWithPassword({
    email,
    password: seed.password,
  });

  assert(!error, `${email} should sign in: ${error?.message}`);
  assert(Boolean(data.session?.access_token), `${email} should return an access token`);
  return data.session.access_token;
}

async function cleanup() {
  for (const object of uploadedStorageObjects) {
    const { error } = await supabaseAdmin.storage
      .from(object.bucket)
      .remove([object.path]);

    if (error) {
      console.warn(`[supabase-smoke] storage cleanup failed: ${error.message}`);
    }
  }

  if (createdInquiryIds.length > 0) {
    const { error } = await supabaseAdmin
      .from("seller_inquiries")
      .delete()
      .in("id", createdInquiryIds);

    if (error) {
      console.warn(`[supabase-smoke] inquiry cleanup failed: ${error.message}`);
    }
  }

  if (createdDraftIds.length > 0) {
    const { error } = await supabaseAdmin
      .from("listings")
      .delete()
      .in("id", createdDraftIds);

    if (error) {
      console.warn(`[supabase-smoke] draft cleanup failed: ${error.message}`);
    }
  }
}

function authCookie(token) {
  return `codeswap_access_token=${encodeURIComponent(token)}`;
}

function createReadmeUploadForm(content) {
  return createFileFormData(
    {
      content,
      fileName: "upload-smoke-readme.md",
      type: "text/markdown",
    },
    [
      ["assetType", "README"],
      ["visibility", "PURCHASED_ONLY"],
    ],
  );
}

function createUserClient(accessToken) {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      auth: { persistSession: false },
      global: {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      },
    },
  );
}

function createSupabaseSmokeEnv(baseEnv) {
  return {
    ...baseEnv,
    CODESWAP_DEV_ADMIN_ID: seed.adminId,
    CODESWAP_DEV_BUYER_ID: seed.buyerId,
    CODESWAP_DEV_SELLER_ID: seed.sellerId,
    CODESWAP_EMAIL_PROVIDER: "",
    CODESWAP_EMAIL_FROM: "",
    RESEND_API_KEY: "",
    TOSS_SECRET_KEY: "",
  };
}

function loadLocalEnv() {
  for (const fileName of [".env.local", ".env"]) {
    if (!existsSync(fileName)) {
      continue;
    }

    const lines = readFileSync(fileName, "utf8").split(/\r?\n/);

    for (const line of lines) {
      const trimmed = line.trim();

      if (!trimmed || trimmed.startsWith("#")) {
        continue;
      }

      const separatorIndex = trimmed.indexOf("=");

      if (separatorIndex === -1) {
        continue;
      }

      const key = trimmed.slice(0, separatorIndex).trim();
      const value = trimmed.slice(separatorIndex + 1).trim().replace(/^['"]|['"]$/g, "");

      if (key && process.env[key] === undefined) {
        process.env[key] = value;
      }
    }
  }
}

main().catch((error) => {
  server.stop();
  console.error(error);
  process.exit(1);
});
