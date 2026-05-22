import { dirname, resolve } from "node:path";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const ts = require("typescript");

const { buildHref } = loadTsModule("lib/url-query.ts");
const {
  createSellerInquiryNotificationUpdate,
  shouldSyncSellerInquiryNotification,
} = loadTsModule("lib/notification-retry.ts");
const {
  canUseRuntimeMockFallback,
  getMissingProductionEnv,
  getProductionConfigError,
  isProductionDeployment,
} = loadTsModule("lib/runtime-guards.ts");
const {
  formatSettlementDateInput,
  getBusinessDaysElapsed,
  getNextManualSettlementDate,
  getRefundOperationalSla,
  getSellerInquiryOperationalSla,
  getSettlementHoldReason,
} = loadTsModule("lib/operations-sla.ts");
const { redactSecretValues } = loadTsModule("lib/secret-redaction.ts");

assertEqual(
  buildHref("/", {
    q: "Toss",
    type: "CODE_PACK",
    stack: "",
    sort: null,
    page: undefined,
  }),
  "/?q=Toss&type=CODE_PACK",
  "buildHref should omit empty, null, and undefined values",
);

assertEqual(
  buildHref("/library", { status: "DELIVERED", page: 2 }),
  "/library?status=DELIVERED&page=2",
  "buildHref should stringify number values",
);

assertEqual(
  buildHref("/admin/refunds", { q: "buyer email@example.com", amount: 0 }),
  "/admin/refunds?q=buyer+email%40example.com&amount=0",
  "buildHref should URL-encode values and keep zero",
);

assertEqual(
  buildHref("/seller", {}),
  "/seller",
  "buildHref should return the path when no query values are present",
);

assertEqual(
  shouldSyncSellerInquiryNotification("SELLER_INQUIRY"),
  true,
  "seller inquiry notifications should sync retry status",
);

assertEqual(
  shouldSyncSellerInquiryNotification("REFUND_REQUESTED"),
  false,
  "non-inquiry notifications should not sync seller inquiry status",
);

assertDeepEqual(
  createSellerInquiryNotificationUpdate({
    providerError: null,
    providerMessageId: "resend-message-1",
    status: "SENT",
  }),
  {
    notification_status: "SENT",
    notification_provider_message_id: "resend-message-1",
    provider_error: null,
  },
  "successful seller inquiry retry should clear error and store provider message id",
);

assertDeepEqual(
  createSellerInquiryNotificationUpdate({
    providerError: "provider timeout",
    providerMessageId: null,
    status: "DEAD",
  }),
  {
    notification_status: "DEAD",
    notification_provider_message_id: null,
    provider_error: "provider timeout",
  },
  "failed seller inquiry retry should persist terminal provider error",
);

assertEqual(
  isProductionDeployment({ CODESWAP_DEPLOY_ENV: "production" }),
  true,
  "CODESWAP_DEPLOY_ENV=production should mark a production deployment",
);

assertEqual(
  isProductionDeployment({ NODE_ENV: "production" }),
  false,
  "NODE_ENV alone should not disable local smoke mock fallback",
);

assertEqual(
  canUseRuntimeMockFallback({ VERCEL_ENV: "production" }),
  false,
  "production deployments should not use runtime mock fallback",
);

assertDeepEqual(
  getMissingProductionEnv(["TOSS_SECRET_KEY"], {
    CODESWAP_DEPLOY_ENV: "production",
  }),
  ["TOSS_SECRET_KEY"],
  "production env check should report missing required values",
);

assertDeepEqual(
  getProductionConfigError("payment_confirm", ["TOSS_SECRET_KEY"]),
  {
    error: "PRODUCTION_CONFIG_MISSING",
    feature: "payment_confirm",
    missingEnv: ["TOSS_SECRET_KEY"],
  },
  "production config error should expose feature and env names only",
);

assertEqual(
  getBusinessDaysElapsed(
    "2026-05-15T09:00:00.000Z",
    new Date("2026-05-18T09:00:00.000Z"),
  ),
  1,
  "business day SLA should skip weekend dates",
);

assertDeepEqual(
  getRefundOperationalSla(
    "REQUESTED",
    "2026-05-18T09:00:00.000Z",
    new Date("2026-05-20T09:00:00.000Z"),
  ),
  {
    elapsedBusinessDays: 2,
    isDueSoon: false,
    isOverdue: true,
    label: "1차 확인 SLA",
    targetBusinessDays: 1,
  },
  "requested refunds should be overdue after one business day",
);

assertDeepEqual(
  getSellerInquiryOperationalSla(
    "OPEN",
    "2026-05-18T09:00:00.000Z",
    new Date("2026-05-20T09:00:00.000Z"),
  ),
  {
    elapsedBusinessDays: 2,
    isDueSoon: true,
    isOverdue: false,
    label: "응답 SLA",
    targetBusinessDays: 2,
  },
  "seller inquiries should warn on the second business day",
);

assertEqual(
  getSettlementHoldReason({
    cutoffDate: new Date("2026-05-20T23:59:59.999Z"),
    deliveredAt: "2026-05-10T09:00:00.000Z",
    paymentStatus: "DELIVERED",
    refundStatuses: [],
  }),
  null,
  "delivered orders older than D+7 without open refunds should be settlement candidates",
);

assertEqual(
  getSettlementHoldReason({
    cutoffDate: new Date("2026-05-20T23:59:59.999Z"),
    deliveredAt: "2026-05-18T09:00:00.000Z",
    paymentStatus: "DELIVERED",
    refundStatuses: [],
  }),
  "D7_HOLD",
  "D+7 hold should exclude recent delivered orders",
);

assertEqual(
  getSettlementHoldReason({
    cutoffDate: new Date("2026-05-20T23:59:59.999Z"),
    deliveredAt: "2026-05-10T09:00:00.000Z",
    paymentStatus: "DELIVERED",
    refundStatuses: ["REQUESTED"],
  }),
  "OPEN_REFUND",
  "open refund requests should hold settlement candidates",
);

assertEqual(
  formatSettlementDateInput(getNextManualSettlementDate(new Date("2026-05-23T09:00:00.000Z"))),
  "2026-05-25",
  "manual settlement date should use the next 10th or 25th weekday",
);

assertDeepEqual(
  redactSecretValues([
    envLine("TOSS_SECRET_KEY", "local-payment-secret"),
    envLine("SUPABASE_SERVICE_ROLE_KEY", ""),
    envLine("NEXT_PUBLIC_SUPABASE_ANON_KEY", "public-anon-key-value"),
    envLine("OPENAI_API_KEY", "your_openai_api_key"),
    envLine("AUTH_SECRET", "local-auth-secret"),
  ].join("\n")),
  {
    content: [
      envLine("TOSS_SECRET_KEY", "[REDACTED]"),
      envLine("SUPABASE_SERVICE_ROLE_KEY", ""),
      envLine("NEXT_PUBLIC_SUPABASE_ANON_KEY", "public-anon-key-value"),
      envLine("OPENAI_API_KEY", "your_openai_api_key"),
      envLine("AUTH_SECRET", "[REDACTED]"),
    ].join("\n"),
    redactedCount: 2,
  },
  "secret redaction should hide real-looking sensitive env values only",
);

console.log("Unit tests passed");

function loadTsModule(path) {
  const sourcePath = resolve(path);
  const source = readFileSync(sourcePath, "utf8");
  const compiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
  });
  const sourceRequire = createRequire(sourcePath);
  const sourceModule = { exports: {} };

  new Function("exports", "require", "module", "__filename", "__dirname", compiled.outputText)(
    sourceModule.exports,
    sourceRequire,
    sourceModule,
    sourcePath,
    dirname(sourcePath),
  );

  return sourceModule.exports;
}

function envLine(key, value) {
  return `${key}=${value}`;
}

function assertEqual(actual, expected, message) {
  if (actual !== expected) {
    throw new Error(`${message}: expected ${JSON.stringify(expected)}, received ${JSON.stringify(actual)}`);
  }
}

function assertDeepEqual(actual, expected, message) {
  const actualJson = JSON.stringify(actual);
  const expectedJson = JSON.stringify(expected);

  if (actualJson !== expectedJson) {
    throw new Error(`${message}: expected ${expectedJson}, received ${actualJson}`);
  }
}
