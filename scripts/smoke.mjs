import {
  adminReviewApiCases,
  listingStateApiCases,
  notificationAndSessionApiCases,
  orderAndAssetApiCases,
  reviewApiCases,
  sellerInquiryApiCases,
} from "./smoke-api-cases.mjs";
import { smokePageCases } from "./smoke-cases.mjs";
import { createSmokeEnv, smokeFixtures as fixtures } from "./smoke-fixtures.mjs";
import {
  assert,
  createFileFormData,
  createSmokeAssertions,
  jsonRequest,
  startSmokeServer,
} from "./smoke-helpers.mjs";

const port = Number(process.env.CODESWAP_SMOKE_PORT ?? 3010);
const server = startSmokeServer({
  port,
  env: createSmokeEnv(process.env),
});
const {
  assertJson,
  assertJsonCases,
  assertStatuses,
  assertUiCases,
} = createSmokeAssertions(server.baseUrl);
const apiScenarios = [
  { name: "order-and-asset", run: runOrderAndAssetScenario },
  { name: "listing", run: runListingScenario },
  { name: "review", run: runReviewScenario },
  { name: "seller-inquiry", run: runSellerInquiryScenario },
  { name: "admin-review", run: runAdminReviewScenario },
  { name: "refund", run: runRefundScenario },
  { name: "notification-and-session", run: runNotificationAndSessionScenario },
];

async function main() {
  try {
    await server.waitUntilReady();

    for (const pageCase of smokePageCases) {
      await runPageCase(pageCase);
    }

    for (const scenario of apiScenarios) {
      await runScenario(scenario);
    }

    console.log("Smoke tests passed");
  } finally {
    server.stop();
  }
}

async function runPageCase(pageCase) {
  try {
    await assertStatuses(pageCase.paths);
    await assertUiCases(pageCase.ui);
  } catch (error) {
    throw new Error(`[smoke:page-case] ${pageCase.name}: ${getErrorMessage(error)}`);
  }
}

async function runScenario(scenario) {
  try {
    await scenario.run();
  } catch (error) {
    throw new Error(`[smoke:scenario] ${scenario.name}: ${getErrorMessage(error)}`);
  }
}

async function runOrderAndAssetScenario() {
  await assertJsonCases(orderAndAssetApiCases(fixtures));
}

async function runListingScenario() {
  const uploadForm = createFileFormData(
    { content: "mock zip", type: "application/zip", fileName: "source.zip" },
    fixtures.sourceZipFields,
  );
  await assertJson(`/api/listings/${fixtures.mockListingId}/assets`, {
    method: "POST",
    body: uploadForm,
  }, (json) => {
    assert(json.mode === "mock", "asset upload should use mock mode without Supabase");
    assert(json.assetType === "SOURCE_ZIP", "asset upload should echo type");
  });

  await assertJsonCases(listingStateApiCases(fixtures));

  const invalidUploadForm = createFileFormData(
    { content: "not zip", type: "text/plain", fileName: "source.txt" },
    fixtures.sourceZipFields,
  );
  await assertJson(
    `/api/listings/${fixtures.mockListingId}/assets`,
    {
      method: "POST",
      body: invalidUploadForm,
    },
    (json) => {
      assert(
        json.error === "SOURCE_ZIP_REQUIRES_ZIP_EXTENSION",
        "invalid source zip extension should be rejected",
      );
    },
    400,
  );
}

async function runAdminReviewScenario() {
  await assertJsonCases(adminReviewApiCases(fixtures));
}

async function runReviewScenario() {
  await assertJsonCases(reviewApiCases(fixtures));
}

async function runSellerInquiryScenario() {
  await assertJsonCases(sellerInquiryApiCases());
}

async function runRefundScenario() {
  const evidenceForm = createFileFormData(
    { content: "mock stack trace", type: "text/plain", fileName: "refund-log.txt" },
    [["orderId", fixtures.mockOrderId]],
  );
  let evidenceAssetId = "";
  await assertJson("/api/refunds/evidence", {
    method: "POST",
    body: evidenceForm,
  }, (json) => {
    assert(json.mode === "mock", "refund evidence upload should use mock mode without Supabase");
    assert(json.assetId, "refund evidence upload should return asset id");
    evidenceAssetId = json.assetId;
  });

  await assertJson(
    "/api/refunds",
    jsonRequest({
      orderId: fixtures.mockOrderId,
      reasonCode: "CORE_FEATURE_NOT_WORKING",
      description: fixtures.refundDescription,
      evidenceAssetId,
    }),
    (json) => {
      assert(json.mode === "mock", "refund request should use mock mode without Supabase");
      assert(json.status === "REQUESTED", "refund request should be requested");
      assert(
        json.evidenceAssetId === evidenceAssetId,
        "refund request should include evidence asset",
      );
      assert(
        json.notifications?.buyer?.type === "REFUND_REQUESTED",
        "refund request should queue buyer email",
      );
      assert(
        json.notifications?.seller?.type === "REFUND_REQUESTED",
        "refund request should queue seller email",
      );
    },
  );

  await assertJson(
    "/api/refunds",
    jsonRequest({
      orderId: fixtures.mockOrderId,
      reasonCode: "INVALID",
      description: fixtures.refundDescription,
    }),
    (json) => {
      assert(json.error === "INVALID_REASON_CODE", "invalid refund reason should be rejected");
    },
    400,
  );

  await assertJson(
    `/api/admin/refunds/${fixtures.refundRequestId}/resolve`,
    jsonRequest({ action: "approve", adminNote: "mock approved" }),
    (json) => {
      assert(json.mode === "mock", "admin refund resolve should use mock mode without Supabase");
      assert(json.refundStatus === "APPROVED", "refund approve should map to APPROVED");
      assert(json.orderStatus === "REFUNDED", "refund approve should map order to REFUNDED");
      assert(
        json.notifications?.buyer?.type === "REFUND_RESOLVED",
        "refund resolve should queue buyer email",
      );
      assert(
        json.notifications?.seller?.type === "REFUND_RESOLVED",
        "refund resolve should queue seller email",
      );
    },
  );
}

async function runNotificationAndSessionScenario() {
  await assertJsonCases(notificationAndSessionApiCases(fixtures));
}

function getErrorMessage(error) {
  return error instanceof Error ? error.message : String(error);
}

main().catch((error) => {
  server.stop();
  console.error(error);
  process.exit(1);
});
