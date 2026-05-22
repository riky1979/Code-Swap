// Static JSON API cases; dynamic FormData flows stay in smoke.mjs scenarios.
import { assert, jsonRequest } from "./smoke-helpers.mjs";

export function orderAndAssetApiCases(fixtures) {
  return [
    {
      path: "/api/orders",
      init: jsonRequest({
        listingId: fixtures.listingId,
        amount: fixtures.orderAmount,
      }),
      check: (json) => {
        assert(json.mode === "mock", "orders should use mock mode without Supabase");
        assert(json.orderId?.startsWith("codeswap-"), "orders should return provider order id");
        assert(json.amount === fixtures.orderAmount, "orders should echo amount");
      },
    },
    {
      path: "/api/payments/confirm",
      init: jsonRequest({
        paymentKey: "mock-payment",
        orderId: fixtures.mockPaymentOrderId,
        amount: fixtures.orderAmount,
      }),
      check: (json) => {
        assert(json.mode === "mock", "payment confirm should use mock mode without Toss secret");
        assert(json.status === "DONE", "payment confirm should complete in mock mode");
        assert(
          json.notification?.type === "ORDER_DELIVERED",
          "payment confirm should queue order delivered email",
        );
      },
    },
    {
      path: `/api/assets/${fixtures.asset.binaryId}/signed-url`,
      init: {},
      check: (json) => {
        assert(json.mode === "mock", "signed URL should use mock mode without Supabase");
        assert(json.signedUrl, "signed URL should be present");
      },
    },
    {
      path: `/api/assets/${fixtures.asset.textId}/content`,
      init: {},
      check: (json) => {
        assert(json.mode === "mock", "asset content should use mock mode without Supabase");
        assert(
          typeof json.content === "string" && json.content.includes("TossPayments"),
          "README mock content should be returned",
        );
        assert(json.redactedSecrets === false, "README mock content should not redact empty values");
      },
    },
    {
      path: `/api/assets/${fixtures.asset.binaryId}/content`,
      init: {},
      expectedStatus: 415,
      check: (json) => {
        assert(
          json.error === "ASSET_NOT_TEXT_READABLE",
          "binary asset content should be rejected",
        );
      },
    },
  ];
}

export function listingStateApiCases(fixtures) {
  return [
    {
      path: `/api/listings/${fixtures.mockListingId}/submit`,
      init: { method: "POST" },
      check: (json) => {
        assert(json.mode === "mock", "listing submit should use mock mode without Supabase");
        assert(json.status === "PENDING", "listing submit should move to pending");
      },
    },
    {
      path: `/api/listings/${fixtures.mockListingId}/revision`,
      init: { method: "POST" },
      check: (json) => {
        assert(json.mode === "mock", "listing revision should use mock mode without Supabase");
        assert(json.status === "DRAFT", "listing revision should create draft");
        assert(json.draftId, "listing revision should return draft id");
      },
    },
  ];
}

export function reviewApiCases(fixtures) {
  return [
    {
      path: "/api/reviews",
      init: jsonRequest({
        orderId: fixtures.mockOrderId,
        rating: 5,
        title: "문서대로 바로 실행했습니다",
        body: "README와 환경 변수 설명이 충분해서 결제 플로우를 바로 확인했습니다.",
        setupSuccess: true,
      }),
      check: (json) => {
        assert(json.mode === "mock", "review should use mock mode without Supabase");
        assert(json.action === "created", "review mock should create review");
        assert(json.rating === 5, "review should echo rating");
      },
    },
    {
      path: "/api/reviews",
      init: jsonRequest({
        orderId: fixtures.mockOrderId,
        rating: 6,
        title: "invalid",
        body: "invalid body",
      }),
      expectedStatus: 400,
      check: (json) => {
        assert(json.error === "INVALID_RATING", "invalid review rating should be rejected");
      },
    },
  ];
}

export function sellerInquiryApiCases() {
  return [
    {
      path: "/api/inquiries/seller",
      init: jsonRequest({
        listingId: "toss-membership-starter",
        listingTitle: "TossPayments 멤버십 스타터",
        sellerName: "minho.dev",
        orderId: "mock-order-toss-membership-starter",
        contactEmail: "buyer@example.com",
        message: "구매 전 TossPayments 테스트 계정 준비 범위를 확인하고 싶습니다.",
      }),
      check: (json) => {
        assert(json.notification?.type === "SELLER_INQUIRY", "seller inquiry should send notification");
        assert(json.mode === "mock_email", "seller inquiry should use mock email by default");
        assert(json.inquiryId, "seller inquiry should return inquiry id");
        assert(
          json.notification?.metadata?.listingId === "toss-membership-starter",
          "seller inquiry should include listing id metadata",
        );
      },
    },
    {
      path: "/api/inquiries/seller",
      init: jsonRequest({
        listingTitle: "TossPayments 멤버십 스타터",
        sellerName: "minho.dev",
        message: "short",
      }),
      expectedStatus: 400,
      check: (json) => {
        assert(json.error === "MESSAGE_TOO_SHORT", "short inquiry should be rejected");
      },
    },
  ];
}

export function adminReviewApiCases(fixtures) {
  return [
    {
      path: `/api/admin/listings/${fixtures.mockListingId}/review`,
      init: jsonRequest({
        action: "approve",
        note: "mock approval note",
      }),
      check: (json) => {
        assert(json.mode === "mock", "admin review should use mock mode without Supabase");
        assert(json.toStatus === "ACTIVE", "approve should map to ACTIVE");
        assert(json.note === "mock approval note", "admin review should echo note in mock mode");
      },
    },
    {
      path: `/api/admin/listings/${fixtures.mockListingId}/review`,
      init: jsonRequest({ action: "invalid" }),
      expectedStatus: 400,
      check: (json) => {
        assert(
          json.error === "INVALID_REVIEW_ACTION",
          "invalid review action should be rejected",
        );
      },
    },
    {
      path: `/api/admin/buyer-reviews/${fixtures.reviewId}`,
      init: { method: "DELETE" },
      check: (json) => {
        assert(json.mode === "mock", "buyer review hide should use mock mode without Supabase");
        assert(json.action === "hidden", "buyer review hide should return hidden action");
        assert(json.hiddenAt, "buyer review hide should include hidden timestamp");
        assert(json.reviewId === fixtures.reviewId, "buyer review hide should echo review id");
      },
    },
  ];
}

export function notificationAndSessionApiCases(fixtures) {
  return [
    {
      path: "/api/admin/notifications/retry",
      init: jsonRequest({ limit: 5 }),
      check: (json) => {
        assert(json.mode === "mock", "notification retry should use mock mode without Supabase");
        assert(json.retried === 0, "notification retry mock should not retry anything");
      },
    },
    {
      path: "/api/auth/session",
      init: { method: "DELETE" },
      check: (json) => {
        assert(json.cleared === true, "auth session delete should clear server cookie");
      },
    },
    {
      path: `/api/seller/inquiries/${fixtures.sellerInquiryId}/status`,
      init: jsonRequest({ status: "RESOLVED" }, "PATCH"),
      check: (json) => {
        assert(json.mode === "mock", "seller inquiry status should use mock mode without Supabase");
        assert(json.inquiryStatus === "RESOLVED", "seller inquiry status should update to resolved");
        assert(json.resolvedAt, "seller inquiry resolved status should include resolved timestamp");
      },
    },
    {
      path: `/api/seller/inquiries/${fixtures.sellerInquiryId}/note`,
      init: jsonRequest({ note: "테스트 계정 준비 범위를 확인해 회신합니다." }, "PATCH"),
      check: (json) => {
        assert(json.mode === "mock", "seller inquiry note should use mock mode without Supabase");
        assert(
          json.sellerNote === "테스트 계정 준비 범위를 확인해 회신합니다.",
          "seller inquiry note should echo saved note",
        );
        assert(json.sellerNoteUpdatedAt, "seller inquiry note should include updated timestamp");
      },
    },
    {
      path: `/api/admin/refunds/${fixtures.refundRequestId}/resolve`,
      init: jsonRequest({ action: "review", adminNote: "증빙 검토를 시작합니다." }),
      check: (json) => {
        assert(json.mode === "mock", "refund review should use mock mode without Supabase");
        assert(json.refundStatus === "REVIEWING", "review action should move refund to reviewing");
        assert(json.notifications === null, "review action should not send resolved notifications");
      },
    },
    {
      path: `/api/admin/refunds/${fixtures.refundRequestId}/resolve`,
      init: jsonRequest({ action: "invalid" }),
      expectedStatus: 400,
      check: (json) => {
        assert(
          json.error === "INVALID_REFUND_ACTION",
          "invalid refund action should be rejected",
        );
      },
    },
  ];
}
