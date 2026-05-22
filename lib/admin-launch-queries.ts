import {
  getAdminNotificationEvents,
  getAdminNotificationSummary,
} from "@/lib/admin-notification-queries";
import { getAdminRefundRequests, getAdminRefundSummary } from "@/lib/admin-refund-queries";
import {
  getAdminBuyerReviews,
  getAdminBuyerReviewSummary,
} from "@/lib/admin-review-queries";
import { getAdminSettlementItems } from "@/lib/admin-settlement-queries";
import { getListings } from "@/lib/listing-queries";

export type LaunchMetricStatus = "OK" | "WATCH" | "MANUAL";

export type LaunchMetric = {
  label: string;
  target: string;
  current: string;
  source: string;
  status: LaunchMetricStatus;
};

export type LaunchChecklistItem = {
  label: string;
  owner: string;
  evidence: string;
  status: LaunchMetricStatus;
};

export async function getAdminLaunchSnapshot() {
  const [
    listings,
    settlementItems,
    refunds,
    reviews,
    notifications,
  ] = await Promise.all([
    getListings(),
    getAdminSettlementItems({ cutoffDate: new Date() }),
    getAdminRefundRequests(),
    getAdminBuyerReviews(),
    getAdminNotificationEvents(),
  ]);
  const refundSummary = getAdminRefundSummary(refunds);
  const reviewSummary = getAdminBuyerReviewSummary(reviews);
  const notificationSummary = getAdminNotificationSummary(notifications);
  const orderCount = settlementItems.length;
  const openRefundCount = refundSummary.requestedCount + refundSummary.reviewingCount;
  const setupSuccessReviewCount = reviews.filter((review) => review.setupSuccess).length;

  return {
    activeListingCount: listings.length,
    orderCount,
    openRefundCount,
    notificationDueCount: notificationSummary.dueCount,
    reviewCount: reviewSummary.reviewCount,
    metrics: getLaunchMetrics({
      activeListingCount: listings.length,
      orderCount,
      openRefundCount,
      reviewCount: reviewSummary.reviewCount,
      setupSuccessReviewCount,
    }),
    checklist: getLaunchChecklist({
      activeListingCount: listings.length,
      orderCount,
      openRefundCount,
      notificationDueCount: notificationSummary.dueCount,
    }),
  };
}

function getLaunchMetrics({
  activeListingCount,
  orderCount,
  openRefundCount,
  reviewCount,
  setupSuccessReviewCount,
}: {
  activeListingCount: number;
  orderCount: number;
  openRefundCount: number;
  reviewCount: number;
  setupSuccessReviewCount: number;
}): LaunchMetric[] {
  return [
    {
      label: "판매자 신청 수",
      target: "첫 4주 10건 이상",
      current: "외부 신청 폼 수동 집계",
      source: "판매자 신청 폼",
      status: "MANUAL",
    },
    {
      label: "판매자 승인율",
      target: "품질 기준 충족 판매자 중심",
      current: "외부 신청 폼 + 승인 점수표 수동 집계",
      source: "SELLER_ONBOARDING_PLAN.md",
      status: "MANUAL",
    },
    {
      label: "ACTIVE 상품 수",
      target: "출시 시 10개 이상",
      current: `${activeListingCount}개`,
      source: "listings.status = ACTIVE",
      status: activeListingCount >= 10 ? "OK" : "WATCH",
    },
    {
      label: "첫 4주 구매 수",
      target: "20건 이상",
      current: `${orderCount}건`,
      source: "orders",
      status: orderCount >= 20 ? "OK" : "WATCH",
    },
    {
      label: "환불 요청률",
      target: "10% 이하",
      current: orderCount > 0 ? formatPercent(openRefundCount / orderCount) : "주문 없음",
      source: "orders + 열린 refund_requests",
      status: orderCount > 0 && openRefundCount / orderCount <= 0.1 ? "OK" : "WATCH",
    },
    {
      label: "리뷰 작성률",
      target: "첫 4주 추세 확인",
      current: orderCount > 0 ? formatPercent(reviewCount / orderCount) : "주문 없음",
      source: "listing_reviews / orders",
      status: "WATCH",
    },
    {
      label: "실행 성공 리뷰 비율",
      target: "80% 이상",
      current: reviewCount > 0 ? formatPercent(setupSuccessReviewCount / reviewCount) : "리뷰 없음",
      source: "listing_reviews.setup_success",
      status: reviewCount > 0 && setupSuccessReviewCount / reviewCount >= 0.8 ? "OK" : "WATCH",
    },
    {
      label: "판매자 문의 2영업일 응답률",
      target: "80% 이상",
      current: "first_responded_at 도입 전 수동 집계",
      source: "seller_inquiries + 운영 스프레드시트",
      status: "MANUAL",
    },
  ];
}

function getLaunchChecklist({
  activeListingCount,
  orderCount,
  openRefundCount,
  notificationDueCount,
}: {
  activeListingCount: number;
  orderCount: number;
  openRefundCount: number;
  notificationDueCount: number;
}): LaunchChecklistItem[] {
  return [
    {
      label: "실결제 또는 샌드박스 결제 1건 완료",
      owner: "운영자",
      evidence: orderCount > 0 ? `${orderCount}건 주문 확인` : "결제 리허설 필요",
      status: orderCount > 0 ? "OK" : "WATCH",
    },
    {
      label: "구매 자료 상세, 다운로드, 본문 미리보기 확인",
      owner: "운영자",
      evidence: "library, signed URL, text content smoke",
      status: "OK",
    },
    {
      label: "알림 outbox 미처리 이벤트 확인",
      owner: "운영자",
      evidence: `${notificationDueCount}건 재시도 대상`,
      status: notificationDueCount === 0 ? "OK" : "WATCH",
    },
    {
      label: "환불 요청 큐 확인",
      owner: "운영자",
      evidence: `${openRefundCount}건 열린 환불`,
      status: openRefundCount === 0 ? "OK" : "WATCH",
    },
    {
      label: "ACTIVE 상품 수와 판매자 응답 채널 확인",
      owner: "운영자",
      evidence: `${activeListingCount}개 ACTIVE 상품`,
      status: activeListingCount >= 10 ? "OK" : "WATCH",
    },
    {
      label: "정산 후보와 D+7 보류 기준 dry-run",
      owner: "운영자",
      evidence: "/admin/settlements 확인",
      status: "OK",
    },
  ];
}

function formatPercent(value: number) {
  return `${Math.round(value * 1000) / 10}%`;
}
