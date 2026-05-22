import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { canUseRuntimeMockFallback } from "@/lib/runtime-guards";
import {
  getPayoutAmountKrw,
  getSettlementEligibleAt,
  getSettlementHoldReason,
  type SettlementHoldReason,
} from "@/lib/operations-sla";

export type AdminSettlementStatusFilter = "ALL" | "ELIGIBLE" | "HELD";
export type AdminSettlementSortOrder = "eligible" | "amount" | "seller";

export type AdminSettlementQueryOptions = {
  cutoffDate: Date;
  statusFilter?: AdminSettlementStatusFilter;
  sortOrder?: AdminSettlementSortOrder;
};

export type AdminSettlementItem = {
  orderId: string;
  providerOrderId: string;
  sellerId: string;
  sellerName: string;
  sellerEmail: string;
  listingId: string;
  listingTitle: string;
  paidAt: string | null;
  deliveredAt: string | null;
  settlementEligibleAt: string | null;
  grossAmountKrw: number;
  platformFeeKrw: number;
  pgFeePaidByPlatformKrw: number;
  payoutAmountKrw: number;
  paymentStatus: string;
  refundStatus: string;
  holdReason: SettlementHoldReason | null;
  holdReasonLabel: string;
  payoutStatus: "PENDING" | "HELD";
};

type SettlementOrderRow = {
  id: string;
  provider_order_id: string;
  seller_id: string;
  listing_id: string;
  amount_krw: number;
  payment_status: string;
  paid_at: string | null;
  delivered_at: string | null;
  listings?: { title: string } | { title: string }[] | null;
  seller_profile?:
    | { email: string | null; display_name: string; github_username: string | null }
    | { email: string | null; display_name: string; github_username: string | null }[]
    | null;
  refund_requests?: { status: string }[] | null;
};

const settlementOrderSelect = `
  id,
  provider_order_id,
  seller_id,
  listing_id,
  amount_krw,
  payment_status,
  paid_at,
  delivered_at,
  listings(title),
  seller_profile:user_profiles!orders_seller_id_fkey(email, display_name, github_username),
  refund_requests(status)
`;

export async function getAdminSettlementItems(
  options: AdminSettlementQueryOptions,
): Promise<AdminSettlementItem[]> {
  const supabase = createSupabaseAdminClient();

  if (!supabase) {
    return canUseRuntimeMockFallback()
      ? applySettlementQuery(getFallbackSettlementItems(options.cutoffDate), options)
      : [];
  }

  const { data, error } = await supabase
    .from("orders")
    .select(settlementOrderSelect)
    .order("delivered_at", { ascending: true, nullsFirst: false })
    .limit(200);

  if (error || !data) {
    return canUseRuntimeMockFallback()
      ? applySettlementQuery(getFallbackSettlementItems(options.cutoffDate), options)
      : [];
  }

  return applySettlementQuery(
    (data as unknown as SettlementOrderRow[]).map((row) =>
      mapSettlementOrder(row, options.cutoffDate),
    ),
    options,
  );
}

export function getAdminSettlementSummary(items: AdminSettlementItem[]) {
  const eligibleItems = items.filter((item) => item.payoutStatus === "PENDING");

  return {
    eligibleCount: eligibleItems.length,
    heldCount: items.filter((item) => item.payoutStatus === "HELD").length,
    totalGrossAmountKrw: eligibleItems.reduce((sum, item) => sum + item.grossAmountKrw, 0),
    totalPayoutAmountKrw: eligibleItems.reduce((sum, item) => sum + item.payoutAmountKrw, 0),
  };
}

function mapSettlementOrder(row: SettlementOrderRow, cutoffDate: Date): AdminSettlementItem {
  const listing = first(row.listings);
  const seller = first(row.seller_profile);
  const refundStatuses = row.refund_requests?.map((refund) => refund.status) ?? [];
  const holdReason = getSettlementHoldReason({
    cutoffDate,
    deliveredAt: row.delivered_at,
    paymentStatus: row.payment_status,
    refundStatuses,
  });
  const platformFeeKrw = 0;
  const settlementEligibleAt = getSettlementEligibleAt(row.delivered_at);

  return {
    orderId: row.id,
    providerOrderId: row.provider_order_id,
    sellerId: row.seller_id,
    sellerName: seller?.github_username ?? seller?.display_name ?? "unknown seller",
    sellerEmail: seller?.email ?? "미기재",
    listingId: row.listing_id,
    listingTitle: listing?.title ?? "상품 정보 없음",
    paidAt: row.paid_at,
    deliveredAt: row.delivered_at,
    settlementEligibleAt: settlementEligibleAt?.toISOString() ?? null,
    grossAmountKrw: row.amount_krw,
    platformFeeKrw,
    pgFeePaidByPlatformKrw: 0,
    payoutAmountKrw: getPayoutAmountKrw(row.amount_krw, platformFeeKrw),
    paymentStatus: row.payment_status,
    refundStatus: refundStatuses.find((status) =>
      status === "REQUESTED" || status === "REVIEWING",
    ) ?? "NONE",
    holdReason,
    holdReasonLabel: getSettlementHoldReasonLabel(holdReason),
    payoutStatus: holdReason ? "HELD" : "PENDING",
  };
}

function first<T>(value: T | T[] | null | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function getFallbackSettlementItems(cutoffDate: Date): AdminSettlementItem[] {
  const now = cutoffDate.getTime();
  const eligibleDeliveredAt = new Date(now - 10 * 24 * 60 * 60 * 1000).toISOString();
  const heldDeliveredAt = new Date(now - 2 * 24 * 60 * 60 * 1000).toISOString();

  return [
    mapSettlementOrder({
      id: "mock-settlement-order-001",
      provider_order_id: "mock-sale-001",
      seller_id: "00000000-0000-0000-0000-000000000001",
      listing_id: "toss-membership-starter",
      amount_krw: 29000,
      payment_status: "DELIVERED",
      paid_at: eligibleDeliveredAt,
      delivered_at: eligibleDeliveredAt,
      listings: { title: "TossPayments 멤버십 스타터" },
      seller_profile: {
        email: "seller@example.com",
        display_name: "minho.dev",
        github_username: "minho-dev",
      },
      refund_requests: [],
    }, cutoffDate),
    mapSettlementOrder({
      id: "mock-settlement-order-002",
      provider_order_id: "mock-sale-002",
      seller_id: "00000000-0000-0000-0000-000000000001",
      listing_id: "toss-membership-starter",
      amount_krw: 29000,
      payment_status: "REFUND_REQUESTED",
      paid_at: heldDeliveredAt,
      delivered_at: heldDeliveredAt,
      listings: { title: "TossPayments 멤버십 스타터" },
      seller_profile: {
        email: "seller@example.com",
        display_name: "minho.dev",
        github_username: "minho-dev",
      },
      refund_requests: [{ status: "REQUESTED" }],
    }, cutoffDate),
  ];
}

function applySettlementQuery(
  items: AdminSettlementItem[],
  options: AdminSettlementQueryOptions,
) {
  const statusFilter = options.statusFilter ?? "ALL";
  const sortOrder = options.sortOrder ?? "eligible";
  const filteredItems = statusFilter === "ALL"
    ? items
    : items.filter((item) =>
      statusFilter === "ELIGIBLE"
        ? item.payoutStatus === "PENDING"
        : item.payoutStatus === "HELD",
    );

  return sortSettlementItems(filteredItems, sortOrder);
}

function sortSettlementItems(
  items: AdminSettlementItem[],
  sortOrder: AdminSettlementSortOrder,
) {
  return items.slice().sort((a, b) => {
    if (sortOrder === "amount") {
      return b.payoutAmountKrw - a.payoutAmountKrw;
    }

    if (sortOrder === "seller") {
      return a.sellerName.localeCompare(b.sellerName);
    }

    return getTime(a.settlementEligibleAt) - getTime(b.settlementEligibleAt);
  });
}

function getTime(value: string | null) {
  return value ? new Date(value).getTime() : Number.MAX_SAFE_INTEGER;
}

function getSettlementHoldReasonLabel(reason: SettlementHoldReason | null) {
  if (reason === "REFUNDED") {
    return "환불 완료";
  }

  if (reason === "CANCELLED") {
    return "결제 취소";
  }

  if (reason === "OPEN_REFUND") {
    return "열린 환불 요청";
  }

  if (reason === "NOT_DELIVERED") {
    return "자료 제공 완료 전";
  }

  if (reason === "MISSING_DELIVERED_AT") {
    return "자료 접근 부여 시각 없음";
  }

  if (reason === "D7_HOLD") {
    return "D+7 보류";
  }

  return "정산 가능";
}
