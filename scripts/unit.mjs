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
