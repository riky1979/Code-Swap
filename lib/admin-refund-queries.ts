import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getRefundOperationalSla } from "@/lib/operations-sla";

export type AdminRefundRequest = {
  id: string;
  orderId: string;
  listingTitle: string;
  listingSlug: string;
  buyerName: string;
  sellerName: string;
  status: "REQUESTED" | "REVIEWING" | "APPROVED" | "REJECTED" | "REFUNDED";
  reasonCode: string;
  description: string;
  adminNote: string | null;
  requestedAt: string;
  resolvedAt: string | null;
  updatedAt: string;
  amountKrw: number;
  evidenceAsset: {
    id: string;
    fileName: string;
  } | null;
};

export type AdminRefundStatusFilter = "ALL" | "REQUESTED" | "REVIEWING";

export type AdminRefundSortOrder = "oldest" | "newest" | "amount";

export type AdminRefundQueryOptions = {
  statusFilter?: AdminRefundStatusFilter;
  searchQuery?: string;
  sortOrder?: AdminRefundSortOrder;
};

type RefundRequestRow = {
  id: string;
  order_id: string;
  status: AdminRefundRequest["status"];
  reason_code: string;
  description: string;
  admin_note: string | null;
  requested_at: string;
  resolved_at: string | null;
  updated_at: string;
  evidence_asset_id: string | null;
  orders?: {
    amount_krw: number;
  } | null;
  listings?:
    | {
        title: string;
        slug: string;
      }
    | {
        title: string;
        slug: string;
      }[]
    | null;
  buyer_profile?:
    | {
        display_name: string;
        github_username: string | null;
      }
    | {
        display_name: string;
        github_username: string | null;
      }[]
    | null;
  seller_profile?:
    | {
        display_name: string;
        github_username: string | null;
      }
    | {
        display_name: string;
        github_username: string | null;
      }[]
    | null;
  evidence_asset?:
    | {
        id: string;
        file_name: string;
      }
    | {
        id: string;
        file_name: string;
      }[]
    | null;
};

const refundSelect = `
  id,
  order_id,
  status,
  reason_code,
  description,
  admin_note,
  requested_at,
  resolved_at,
  updated_at,
  evidence_asset_id,
  orders(amount_krw),
  listings(title, slug),
  evidence_asset:listing_assets!refund_requests_evidence_asset_id_fkey(id, file_name),
  buyer_profile:user_profiles!refund_requests_buyer_id_fkey(display_name, github_username),
  seller_profile:user_profiles!refund_requests_seller_id_fkey(display_name, github_username)
`;

export async function getAdminRefundRequests(
  options: AdminRefundQueryOptions = {},
): Promise<AdminRefundRequest[]> {
  const supabase = createSupabaseAdminClient();
  const statusFilter = options.statusFilter ?? "ALL";

  if (!supabase) {
    return applyRefundQuery(getFallbackRefundRequests(), options);
  }

  let query = supabase
    .from("refund_requests")
    .select(refundSelect)
    .order("requested_at", { ascending: true });

  query = statusFilter === "ALL"
    ? query.in("status", ["REQUESTED", "REVIEWING"])
    : query.eq("status", statusFilter);

  const { data, error } = await query;

  if (error || !data) {
    return applyRefundQuery(getFallbackRefundRequests(), options);
  }

  return applyRefundQuery((data as unknown as RefundRequestRow[]).map(mapRefundRequest), options);
}

export function getAdminRefundSummary(refunds: AdminRefundRequest[], now = new Date()) {
  return {
    requestedCount: refunds.filter((refund) => refund.status === "REQUESTED").length,
    reviewingCount: refunds.filter((refund) => refund.status === "REVIEWING").length,
    slaOverdueCount: refunds.filter((refund) =>
      getRefundOperationalSla(refund.status, refund.requestedAt, now).isOverdue,
    ).length,
    totalAmountKrw: refunds.reduce((sum, refund) => sum + refund.amountKrw, 0),
  };
}

function mapRefundRequest(row: RefundRequestRow): AdminRefundRequest {
  const listing = first(row.listings);
  const buyer = first(row.buyer_profile);
  const seller = first(row.seller_profile);
  const evidenceAsset = first(row.evidence_asset);

  return {
    id: row.id,
    orderId: row.order_id,
    listingTitle: listing?.title ?? "상품 정보 없음",
    listingSlug: listing?.slug ?? "",
    buyerName: buyer?.github_username ?? buyer?.display_name ?? "unknown buyer",
    sellerName: seller?.github_username ?? seller?.display_name ?? "unknown seller",
    status: row.status,
    reasonCode: row.reason_code,
    description: row.description,
    adminNote: row.admin_note,
    requestedAt: row.requested_at,
    resolvedAt: row.resolved_at,
    updatedAt: row.updated_at,
    amountKrw: row.orders?.amount_krw ?? 0,
    evidenceAsset: evidenceAsset
      ? {
          id: evidenceAsset.id,
          fileName: evidenceAsset.file_name,
        }
      : null,
  };
}

function first<T>(value: T | T[] | null | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function getFallbackRefundRequests(): AdminRefundRequest[] {
  return [
    {
      id: "30000000-0000-0000-0000-000000000001",
      orderId: "mock-order-toss-membership-starter",
      listingTitle: "TossPayments 멤버십 스타터",
      listingSlug: "toss-membership-starter",
      buyerName: "buyer-dev",
      sellerName: "minho-dev",
      status: "REQUESTED",
      reasonCode: "CORE_FEATURE_NOT_WORKING",
      description:
        "문서대로 실행했지만 결제 승인 API가 동작하지 않아 환불 검토를 요청합니다.",
      adminNote: "판매자 재현 가능 여부 확인 예정",
      requestedAt: new Date().toISOString(),
      resolvedAt: null,
      updatedAt: new Date().toISOString(),
      amountKrw: 29000,
      evidenceAsset: {
        id: "20000000-0000-0000-0000-000000000003",
        fileName: "refund-error-log.md",
      },
    },
  ];
}

function applyRefundQuery(refunds: AdminRefundRequest[], options: AdminRefundQueryOptions) {
  const statusFilter = options.statusFilter ?? "ALL";
  const sortOrder = options.sortOrder ?? "oldest";
  const searchQuery = options.searchQuery?.trim().toLowerCase();
  const filteredByStatus = statusFilter === "ALL"
    ? refunds
    : refunds.filter((refund) => refund.status === statusFilter);
  const filteredBySearch = searchQuery
    ? filteredByStatus.filter((refund) => refundSearchText(refund).includes(searchQuery))
    : filteredByStatus;

  return sortRefundRequests(filteredBySearch, sortOrder);
}

function refundSearchText(refund: AdminRefundRequest) {
  return [
    refund.orderId,
    refund.listingTitle,
    refund.buyerName,
    refund.sellerName,
    refund.status,
    refund.reasonCode,
    refund.description,
  ]
    .join(" ")
    .toLowerCase();
}

function sortRefundRequests(refunds: AdminRefundRequest[], sortOrder: AdminRefundSortOrder) {
  return refunds.slice().sort((a, b) => {
    if (sortOrder === "newest") {
      return new Date(b.requestedAt).getTime() - new Date(a.requestedAt).getTime();
    }

    if (sortOrder === "amount") {
      return b.amountKrw - a.amountKrw;
    }

    return new Date(a.requestedAt).getTime() - new Date(b.requestedAt).getTime();
  });
}
