// Shared smoke data and mock environment values.
export const smokeFixtures = {
  asset: {
    binaryId: "20000000-0000-0000-0000-000000000002",
    textId: "20000000-0000-0000-0000-000000000003",
  },
  listingId: "toss-membership-starter",
  mockListingId: "mock-listing-id",
  mockOrderId: "mock-order-toss-membership-starter",
  mockPaymentOrderId: "mock-order",
  sellerInquiryId: "40000000-0000-0000-0000-000000000002",
  orderAmount: 29000,
  refundDescription: "문서대로 실행했지만 결제 승인 API가 동작하지 않아 환불 검토를 요청합니다.",
  refundRequestId: "mock-refund-request-id",
  reviewId: "50000000-0000-0000-0000-000000000001",
  sourceZipFields: [
    ["assetType", "SOURCE_ZIP"],
    ["visibility", "PURCHASED_ONLY"],
  ],
};

export function createSmokeEnv(baseEnv) {
  return {
    ...baseEnv,
    CODESWAP_DEV_BUYER_ID: "00000000-0000-0000-0000-000000000002",
    CODESWAP_DEV_SELLER_ID: "00000000-0000-0000-0000-000000000001",
    CODESWAP_DEV_ADMIN_ID: "00000000-0000-0000-0000-000000000003",
    NEXT_PUBLIC_SUPABASE_URL: "",
    NEXT_PUBLIC_SUPABASE_ANON_KEY: "",
    SUPABASE_SERVICE_ROLE_KEY: "",
    TOSS_SECRET_KEY: "",
  };
}
