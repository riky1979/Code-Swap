import { listings as fallbackListings } from "@/lib/listings";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { canUseRuntimeMockFallback } from "@/lib/runtime-guards";
import { getSellerInquiryOperationalSla } from "@/lib/operations-sla";

export type SellerListing = {
  id: string;
  slug: string;
  title: string;
  shortDescription: string;
  status: "DRAFT" | "PENDING" | "NEEDS_CHANGES" | "ACTIVE" | "PAUSED" | "ARCHIVED";
  type: "CODE_PACK" | "MVP_PACK";
  priceKrw: number;
  launchPackScore: number;
  submittedAt: string | null;
  updatedAt: string;
  createdAt: string;
  orderCount: number;
  revenueKrw: number;
  missingChecks: string[];
  revisionOfListingId: string | null;
  revisionSourceTitle: string | null;
  revisions: SellerListingRevision[];
};

export type SellerListingRevision = {
  id: string;
  slug: string;
  title: string;
  status: SellerListing["status"];
  submittedAt: string | null;
  updatedAt: string;
};

export type SellerListingDraft = {
  draftId: string;
  status: SellerListing["status"];
  listingType: SellerListing["type"];
  fields: {
    title: string;
    slug: string;
    shortDescription: string;
    description: string;
    setupMinutes: string;
    monthlyCostMin: string;
    monthlyCostMax: string;
    commands: string;
    demoUrl: string;
    envKey: string;
    envPurpose: string;
    envService: string;
    priceKrw: string;
  };
  selectedTags: string[];
  assetTypes: string[];
  launchChecks: boolean[];
};

export type SellerSale = {
  id: string;
  providerOrderId: string;
  listingId: string;
  listingSlug: string;
  listingTitle: string;
  buyerName: string;
  amountKrw: number;
  paymentStatus: Exclude<SellerSaleStatusFilter, "ALL">;
  paidAt: string | null;
  deliveredAt: string | null;
  refundRequestedAt: string | null;
  refundedAt: string | null;
  cancelledAt: string | null;
  createdAt: string;
};

export type SellerSaleStatusFilter =
  | "ALL"
  | "PENDING"
  | "PAID"
  | "DELIVERED"
  | "REFUND_REQUESTED"
  | "REFUNDED"
  | "CANCELLED";

export type SellerSaleSortOrder = "recent" | "amount" | "status";

export type SellerSaleQueryOptions = {
  statusFilter?: SellerSaleStatusFilter;
  searchQuery?: string;
  sortOrder?: SellerSaleSortOrder;
};

export type SellerInquiry = {
  id: string;
  listingId: string | null;
  listingTitle: string;
  sellerName: string;
  orderId: string | null;
  contactEmail: string | null;
  message: string;
  inquiryStatus: "OPEN" | "RESOLVED";
  resolvedAt: string | null;
  sellerNote: string | null;
  sellerNoteUpdatedAt: string | null;
  notificationStatus: "PENDING" | "SENT" | "FAILED" | "DEAD";
  providerError: string | null;
  createdAt: string;
};

type SellerListingRow = {
  id: string;
  slug: string;
  title: string;
  short_description: string;
  status: SellerListing["status"];
  type: SellerListing["type"];
  price_krw: number;
  launch_pack_score: number;
  submitted_at: string | null;
  updated_at: string;
  created_at: string;
  revision_of_listing_id: string | null;
  listing_launch_checks?:
    | LaunchCheckRow
    | LaunchCheckRow[]
    | null;
};

type SellerListingDraftRow = SellerListingRow & {
  description_md: string;
  demo_url: string | null;
  estimated_setup_minutes: number | null;
  estimated_monthly_cost_min_krw: number | null;
  estimated_monthly_cost_max_krw: number | null;
  listing_tech_tags?: {
    tag: string;
  }[];
  listing_env_vars?: {
    key: string;
    description: string | null;
    service_name: string | null;
  }[];
  listing_assets?: {
    asset_type: string;
  }[];
};

type LaunchCheckRow = {
  has_readme: boolean;
  has_env_example: boolean;
  has_run_command: boolean;
  has_setup_guide: boolean;
  has_demo: boolean;
  has_screenshot: boolean;
  has_api_list: boolean;
  has_estimated_cost: boolean;
};

type SellerOrderRow = {
  listing_id: string;
  amount_krw: number;
  payment_status: string;
};

type SellerSaleRow = {
  id: string;
  provider_order_id: string;
  listing_id: string;
  amount_krw: number;
  payment_status: Exclude<SellerSaleStatusFilter, "ALL">;
  paid_at: string | null;
  delivered_at: string | null;
  refund_requested_at: string | null;
  refunded_at: string | null;
  cancelled_at: string | null;
  created_at: string;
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
};

type SellerInquiryRow = {
  id: string;
  listing_id: string | null;
  listing_title: string;
  seller_name: string;
  order_id: string | null;
  contact_email: string | null;
  message: string;
  status: SellerInquiry["inquiryStatus"];
  resolved_at: string | null;
  seller_note: string | null;
  seller_note_updated_at: string | null;
  notification_status: SellerInquiry["notificationStatus"];
  provider_error: string | null;
  created_at: string;
};

type LegacySellerInquiryRow = {
  id: string;
  status: SellerInquiry["notificationStatus"];
  payload: Record<string, unknown> | null;
  provider_error: string | null;
  created_at: string;
};

const sellerListingSelect = `
  id,
  slug,
  title,
  short_description,
  status,
  type,
  price_krw,
  launch_pack_score,
  submitted_at,
  updated_at,
  created_at,
  revision_of_listing_id,
  listing_launch_checks(
    has_readme,
    has_env_example,
    has_run_command,
    has_setup_guide,
    has_demo,
    has_screenshot,
    has_api_list,
    has_estimated_cost
  )
`;

const sellerListingDraftSelect = `
  id,
  slug,
  title,
  short_description,
  description_md,
  status,
  type,
  price_krw,
  demo_url,
  estimated_setup_minutes,
  estimated_monthly_cost_min_krw,
  estimated_monthly_cost_max_krw,
  launch_pack_score,
  submitted_at,
  updated_at,
  created_at,
  revision_of_listing_id,
  listing_tech_tags(tag),
  listing_env_vars(key, description, service_name),
  listing_assets(asset_type),
  listing_launch_checks(
    has_readme,
    has_env_example,
    has_run_command,
    has_setup_guide,
    has_demo,
    has_screenshot,
    has_api_list,
    has_estimated_cost
  )
`;

const sellerSaleSelect = `
  id,
  provider_order_id,
  listing_id,
  amount_krw,
  payment_status,
  paid_at,
  delivered_at,
  refund_requested_at,
  refunded_at,
  cancelled_at,
  created_at,
  listings(title, slug),
  buyer_profile:user_profiles!orders_buyer_id_fkey(display_name, github_username)
`;

const sellerInquirySelect = `
  id,
  listing_id,
  listing_title,
  seller_name,
  order_id,
  contact_email,
  message,
  status,
  resolved_at,
  seller_note,
  seller_note_updated_at,
  notification_status,
  provider_error,
  created_at
`;

const legacySellerInquirySelect = `
  id,
  status,
  payload,
  provider_error,
  created_at
`;

const revenueStatuses = new Set(["PAID", "DELIVERED", "REFUND_REQUESTED"]);
const editableStatuses = new Set<SellerListing["status"]>(["DRAFT", "NEEDS_CHANGES"]);

export async function getSellerListings(sellerIdOverride?: string): Promise<SellerListing[]> {
  const supabase = createSupabaseAdminClient();
  const sellerId = sellerIdOverride ??
    (canUseRuntimeMockFallback() ? process.env.CODESWAP_DEV_SELLER_ID : undefined);

  if (!supabase || !sellerId) {
    return canUseRuntimeMockFallback() ? getFallbackSellerListings() : [];
  }

  const { data, error } = await supabase
    .from("listings")
    .select(sellerListingSelect)
    .eq("seller_id", sellerId)
    .order("updated_at", { ascending: false });

  if (error || !data) {
    return canUseRuntimeMockFallback() ? getFallbackSellerListings() : [];
  }

  const listingRows = data as unknown as SellerListingRow[];
  const listingIds = listingRows.map((listing) => listing.id);
  const orderSummary = listingIds.length > 0
    ? await getOrderSummary(supabase, listingIds)
    : new Map<string, { orderCount: number; revenueKrw: number }>();

  return attachRevisionHistory(
    listingRows.map((listing) => mapSellerListing(listing, orderSummary)),
  );
}

export function getSellerListingSummary(listings: SellerListing[]) {
  return {
    totalCount: listings.length,
    activeCount: listings.filter((listing) => listing.status === "ACTIVE").length,
    reviewCount: listings.filter((listing) =>
      ["PENDING", "NEEDS_CHANGES"].includes(listing.status),
    ).length,
    totalRevenueKrw: listings.reduce((sum, listing) => sum + listing.revenueKrw, 0),
  };
}

export async function getSellerListing(
  listingId: string,
  sellerIdOverride?: string,
): Promise<SellerListing | null> {
  if (!listingId) {
    return null;
  }

  const listings = await getSellerListings(sellerIdOverride);
  return listings.find((listing) =>
    listing.id === listingId || listing.slug === listingId,
  ) ?? null;
}

export async function getSellerSales(
  sellerIdOverride?: string,
  options: SellerSaleQueryOptions = {},
): Promise<SellerSale[]> {
  const supabase = createSupabaseAdminClient();
  const sellerId = sellerIdOverride ??
    (canUseRuntimeMockFallback() ? process.env.CODESWAP_DEV_SELLER_ID : undefined);
  const statusFilter = options.statusFilter ?? "ALL";

  if (!supabase || !sellerId) {
    return canUseRuntimeMockFallback()
      ? applySellerSaleQuery(getFallbackSellerSales(), options)
      : [];
  }

  let query = supabase
    .from("orders")
    .select(sellerSaleSelect)
    .eq("seller_id", sellerId)
    .order("created_at", { ascending: false });

  if (statusFilter !== "ALL") {
    query = query.eq("payment_status", statusFilter);
  }

  const { data, error } = await query;

  if (error || !data) {
    return canUseRuntimeMockFallback()
      ? applySellerSaleQuery(getFallbackSellerSales(), options)
      : [];
  }

  return applySellerSaleQuery((data as unknown as SellerSaleRow[]).map(mapSellerSale), options);
}

export function getSellerSalesSummary(sales: SellerSale[]) {
  return {
    totalCount: sales.length,
    deliveredCount: sales.filter((sale) =>
      ["PAID", "DELIVERED", "REFUND_REQUESTED"].includes(sale.paymentStatus),
    ).length,
    refundCount: sales.filter((sale) =>
      sale.paymentStatus === "REFUND_REQUESTED" || sale.paymentStatus === "REFUNDED",
    ).length,
    totalRevenueKrw: sales.reduce(
      (sum, sale) => revenueStatuses.has(sale.paymentStatus) ? sum + sale.amountKrw : sum,
      0,
    ),
  };
}

export async function getSellerInquiries(sellerIdOverride?: string): Promise<SellerInquiry[]> {
  const supabase = createSupabaseAdminClient();
  const sellerId = sellerIdOverride ??
    (canUseRuntimeMockFallback() ? process.env.CODESWAP_DEV_SELLER_ID : undefined);

  if (!supabase || !sellerId) {
    return canUseRuntimeMockFallback() ? getFallbackSellerInquiries() : [];
  }

  const sellerListings = await getSellerListings(sellerId);
  const sellerListingIds = new Set(sellerListings.map((listing) => listing.id));
  const sellerListingTitles = new Set(sellerListings.map((listing) => listing.title));

  if (sellerListingIds.size === 0 && sellerListingTitles.size === 0) {
    return [];
  }

  const { data, error } = await supabase
    .from("seller_inquiries")
    .select(sellerInquirySelect)
    .eq("seller_id", sellerId)
    .order("created_at", { ascending: false })
    .limit(100);

  if (error || !data) {
    return getLegacySellerInquiries(supabase, sellerListingIds, sellerListingTitles);
  }

  return (data as unknown as SellerInquiryRow[])
    .map(mapSellerInquiry);
}

export function getSellerInquirySummary(inquiries: SellerInquiry[], now = new Date()) {
  return {
    totalCount: inquiries.length,
    openCount: inquiries.filter((inquiry) => inquiry.inquiryStatus === "OPEN").length,
    resolvedCount: inquiries.filter((inquiry) => inquiry.inquiryStatus === "RESOLVED").length,
    slaOverdueCount: inquiries.filter((inquiry) =>
      getSellerInquiryOperationalSla(inquiry.inquiryStatus, inquiry.createdAt, now).isOverdue,
    ).length,
    pendingCount: inquiries.filter((inquiry) =>
      inquiry.notificationStatus === "PENDING" || inquiry.notificationStatus === "FAILED",
    ).length,
    linkedOrderCount: inquiries.filter((inquiry) => inquiry.orderId).length,
  };
}

export async function getSellerListingDraft(
  listingId: string,
  sellerIdOverride?: string,
): Promise<SellerListingDraft | null> {
  const supabase = createSupabaseAdminClient();
  const sellerId = sellerIdOverride ??
    (canUseRuntimeMockFallback() ? process.env.CODESWAP_DEV_SELLER_ID : undefined);

  if (!listingId) {
    return null;
  }

  if (!supabase || !sellerId) {
    return canUseRuntimeMockFallback() ? getFallbackSellerListingDraft(listingId) : null;
  }

  const { data, error } = await supabase
    .from("listings")
    .select(sellerListingDraftSelect)
    .eq("id", listingId)
    .eq("seller_id", sellerId)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  const draft = mapSellerListingDraft(data as unknown as SellerListingDraftRow);
  return editableStatuses.has(draft.status) ? draft : null;
}

async function getOrderSummary(
  supabase: NonNullable<ReturnType<typeof createSupabaseAdminClient>>,
  listingIds: string[],
) {
  const { data, error } = await supabase
    .from("orders")
    .select("listing_id, amount_krw, payment_status")
    .in("listing_id", listingIds);

  if (error || !data) {
    return new Map<string, { orderCount: number; revenueKrw: number }>();
  }

  return (data as unknown as SellerOrderRow[]).reduce((summary, order) => {
    if (!revenueStatuses.has(order.payment_status)) {
      return summary;
    }

    const current = summary.get(order.listing_id) ?? {
      orderCount: 0,
      revenueKrw: 0,
    };

    summary.set(order.listing_id, {
      orderCount: current.orderCount + 1,
      revenueKrw: current.revenueKrw + order.amount_krw,
    });

    return summary;
  }, new Map<string, { orderCount: number; revenueKrw: number }>());
}

function mapSellerListing(
  row: SellerListingRow,
  orderSummary: Map<string, { orderCount: number; revenueKrw: number }>,
): SellerListing {
  const summary = orderSummary.get(row.id) ?? {
    orderCount: 0,
    revenueKrw: 0,
  };

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    shortDescription: row.short_description,
    status: row.status,
    type: row.type,
    priceKrw: row.price_krw,
    launchPackScore: row.launch_pack_score,
    submittedAt: row.submitted_at,
    updatedAt: row.updated_at,
    createdAt: row.created_at,
    orderCount: summary.orderCount,
    revenueKrw: summary.revenueKrw,
    missingChecks: getMissingChecks(first(row.listing_launch_checks)),
    revisionOfListingId: row.revision_of_listing_id,
    revisionSourceTitle: null,
    revisions: [],
  };
}

function getFallbackSellerListings(): SellerListing[] {
  const statuses: SellerListing["status"][] = ["ACTIVE", "PENDING", "NEEDS_CHANGES"];

  const sourceId = fallbackListings[0]?.databaseId ?? fallbackListings[0]?.id ?? null;
  const listings: SellerListing[] = fallbackListings.map((listing, index) => ({
    id: listing.databaseId ?? listing.id,
    slug: listing.id,
    title: listing.title,
    shortDescription: listing.summary,
    status: statuses[index] ?? "DRAFT",
    type: listing.type === "MVP Pack" ? "MVP_PACK" : "CODE_PACK",
    priceKrw: listing.priceKrw,
    launchPackScore: Number(listing.launchScore.split("/")[0] ?? 0),
    submittedAt: index === 0 ? new Date().toISOString() : null,
    updatedAt: new Date(Date.now() - index * 86_400_000).toISOString(),
    createdAt: new Date(Date.now() - (index + 4) * 86_400_000).toISOString(),
    orderCount: index === 0 ? 4 : 0,
    revenueKrw: index === 0 ? listing.priceKrw * 4 : 0,
    missingChecks: index === 2 ? ["Live Demo", "Setup Guide"] : [],
    revisionOfListingId: index === 1 ? sourceId : null,
    revisionSourceTitle: null,
    revisions: [],
  }));

  return attachRevisionHistory(listings);
}

function attachRevisionHistory(listings: SellerListing[]) {
  const byId = new Map(listings.map((listing) => [listing.id, listing]));
  const revisionsBySource = new Map<string, SellerListingRevision[]>();

  for (const listing of listings) {
    if (!listing.revisionOfListingId) {
      continue;
    }

    const source = byId.get(listing.revisionOfListingId);
    listing.revisionSourceTitle = source?.title ?? null;

    const sourceRevisions = revisionsBySource.get(listing.revisionOfListingId) ?? [];
    sourceRevisions.push(toSellerListingRevision(listing));
    revisionsBySource.set(listing.revisionOfListingId, sourceRevisions);
  }

  return listings.map((listing) => ({
    ...listing,
    revisions: (revisionsBySource.get(listing.id) ?? []).sort(
      (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
    ),
  }));
}

function toSellerListingRevision(listing: SellerListing): SellerListingRevision {
  return {
    id: listing.id,
    slug: listing.slug,
    title: listing.title,
    status: listing.status,
    submittedAt: listing.submittedAt,
    updatedAt: listing.updatedAt,
  };
}

function mapSellerSale(row: SellerSaleRow): SellerSale {
  const listing = first(row.listings);
  const buyer = first(row.buyer_profile);

  return {
    id: row.id,
    providerOrderId: row.provider_order_id,
    listingId: row.listing_id,
    listingSlug: listing?.slug ?? "",
    listingTitle: listing?.title ?? "상품 정보 없음",
    buyerName: buyer?.github_username ?? buyer?.display_name ?? "unknown buyer",
    amountKrw: row.amount_krw,
    paymentStatus: row.payment_status,
    paidAt: row.paid_at,
    deliveredAt: row.delivered_at,
    refundRequestedAt: row.refund_requested_at,
    refundedAt: row.refunded_at,
    cancelledAt: row.cancelled_at,
    createdAt: row.created_at,
  };
}

function mapSellerInquiry(row: SellerInquiryRow): SellerInquiry {
  return {
    id: row.id,
    listingId: row.listing_id,
    listingTitle: row.listing_title,
    sellerName: row.seller_name,
    orderId: row.order_id,
    contactEmail: row.contact_email,
    message: row.message,
    inquiryStatus: row.status,
    resolvedAt: row.resolved_at,
    sellerNote: row.seller_note,
    sellerNoteUpdatedAt: row.seller_note_updated_at,
    notificationStatus: row.notification_status,
    providerError: row.provider_error,
    createdAt: row.created_at,
  };
}

async function getLegacySellerInquiries(
  supabase: NonNullable<ReturnType<typeof createSupabaseAdminClient>>,
  sellerListingIds: Set<string>,
  sellerListingTitles: Set<string>,
) {
  const { data, error } = await supabase
    .from("notification_events")
    .select(legacySellerInquirySelect)
    .eq("type", "SELLER_INQUIRY")
    .order("created_at", { ascending: false })
    .limit(100);

  if (error || !data) {
    return getFallbackSellerInquiries();
  }

  return (data as unknown as LegacySellerInquiryRow[])
    .map(mapLegacySellerInquiry)
    .filter((inquiry) =>
      inquiry.listingId
        ? sellerListingIds.has(inquiry.listingId)
        : sellerListingTitles.has(inquiry.listingTitle),
    );
}

function mapLegacySellerInquiry(row: LegacySellerInquiryRow): SellerInquiry {
  const payload = row.payload ?? {};

  return {
    id: row.id,
    listingId: payloadStringOrNull(payload.listingId),
    listingTitle: payloadString(payload.listingTitle, "상품 정보 없음"),
    sellerName: payloadString(payload.sellerName, "판매자"),
    orderId: payloadStringOrNull(payload.orderId),
    contactEmail: payloadStringOrNull(payload.contactEmail),
    message: payloadString(payload.message, "문의 내용이 없습니다."),
    inquiryStatus: payloadInquiryStatus(payload.inquiryStatus),
    resolvedAt: payloadStringOrNull(payload.inquiryResolvedAt),
    sellerNote: payloadStringOrNull(payload.sellerNote),
    sellerNoteUpdatedAt: payloadStringOrNull(payload.sellerNoteUpdatedAt),
    notificationStatus: row.status,
    providerError: row.provider_error,
    createdAt: row.created_at,
  };
}

function getFallbackSellerSales(): SellerSale[] {
  const listing = fallbackListings[0];
  const listingId = listing?.databaseId ?? listing?.id ?? "toss-membership-starter";
  const listingSlug = listing?.id ?? "toss-membership-starter";
  const listingTitle = listing?.title ?? "TossPayments 멤버십 스타터";
  const now = Date.now();

  return [
    {
      id: "40000000-0000-0000-0000-000000000001",
      providerOrderId: "mock-sale-001",
      listingId,
      listingSlug,
      listingTitle,
      buyerName: "buyer-dev",
      amountKrw: listing?.priceKrw ?? 29000,
      paymentStatus: "DELIVERED",
      paidAt: new Date(now - 2 * 86_400_000).toISOString(),
      deliveredAt: new Date(now - 2 * 86_400_000 + 90_000).toISOString(),
      refundRequestedAt: null,
      refundedAt: null,
      cancelledAt: null,
      createdAt: new Date(now - 2 * 86_400_000).toISOString(),
    },
    {
      id: "40000000-0000-0000-0000-000000000002",
      providerOrderId: "mock-sale-002",
      listingId,
      listingSlug,
      listingTitle,
      buyerName: "startup-ops",
      amountKrw: listing?.priceKrw ?? 29000,
      paymentStatus: "REFUND_REQUESTED",
      paidAt: new Date(now - 3 * 86_400_000).toISOString(),
      deliveredAt: new Date(now - 3 * 86_400_000 + 80_000).toISOString(),
      refundRequestedAt: new Date(now - 86_400_000).toISOString(),
      refundedAt: null,
      cancelledAt: null,
      createdAt: new Date(now - 3 * 86_400_000).toISOString(),
    },
    {
      id: "40000000-0000-0000-0000-000000000003",
      providerOrderId: "mock-sale-003",
      listingId,
      listingSlug,
      listingTitle,
      buyerName: "maker-kim",
      amountKrw: listing?.priceKrw ?? 29000,
      paymentStatus: "DELIVERED",
      paidAt: new Date(now - 5 * 86_400_000).toISOString(),
      deliveredAt: new Date(now - 5 * 86_400_000 + 110_000).toISOString(),
      refundRequestedAt: null,
      refundedAt: null,
      cancelledAt: null,
      createdAt: new Date(now - 5 * 86_400_000).toISOString(),
    },
    {
      id: "40000000-0000-0000-0000-000000000004",
      providerOrderId: "mock-sale-004",
      listingId,
      listingSlug,
      listingTitle,
      buyerName: "founder-lee",
      amountKrw: listing?.priceKrw ?? 29000,
      paymentStatus: "PAID",
      paidAt: new Date(now - 7 * 86_400_000).toISOString(),
      deliveredAt: null,
      refundRequestedAt: null,
      refundedAt: null,
      cancelledAt: null,
      createdAt: new Date(now - 7 * 86_400_000).toISOString(),
    },
  ];
}

function getFallbackSellerInquiries(): SellerInquiry[] {
  const listing = fallbackListings[0];
  const listingTitle = listing?.title ?? "TossPayments 멤버십 스타터";
  const now = Date.now();

  return [
    {
      id: "40000000-0000-0000-0000-000000000002",
      listingId: listing?.databaseId ?? listing?.id ?? "toss-membership-starter",
      listingTitle,
      sellerName: "minho.dev",
      orderId: "mock-order-toss-membership-starter",
      contactEmail: "buyer@example.com",
      message: "구매 전 TossPayments 테스트 계정 준비 범위를 확인하고 싶습니다.",
      inquiryStatus: "OPEN",
      resolvedAt: null,
      sellerNote: "TossPayments 테스트 계정 범위 확인 후 회신 예정",
      sellerNoteUpdatedAt: new Date(now - 600_000).toISOString(),
      notificationStatus: "PENDING",
      providerError: null,
      createdAt: new Date(now - 1_200_000).toISOString(),
    },
  ];
}

function applySellerSaleQuery(sales: SellerSale[], options: SellerSaleQueryOptions) {
  const statusFilter = options.statusFilter ?? "ALL";
  const sortOrder = options.sortOrder ?? "recent";
  const searchQuery = options.searchQuery?.trim().toLowerCase();
  const filteredByStatus = statusFilter === "ALL"
    ? sales
    : sales.filter((sale) => sale.paymentStatus === statusFilter);
  const filteredBySearch = searchQuery
    ? filteredByStatus.filter((sale) => sellerSaleSearchText(sale).includes(searchQuery))
    : filteredByStatus;

  return sortSellerSales(filteredBySearch, sortOrder);
}

function sellerSaleSearchText(sale: SellerSale) {
  return [
    sale.providerOrderId,
    sale.listingTitle,
    sale.listingSlug,
    sale.buyerName,
    sale.paymentStatus,
  ]
    .join(" ")
    .toLowerCase();
}

function sortSellerSales(sales: SellerSale[], sortOrder: SellerSaleSortOrder) {
  return sales.slice().sort((a, b) => {
    if (sortOrder === "amount") {
      return b.amountKrw - a.amountKrw;
    }

    if (sortOrder === "status") {
      return a.paymentStatus.localeCompare(b.paymentStatus);
    }

    return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });
}

function getFallbackSellerListingDraft(listingId: string): SellerListingDraft | null {
  const listing = fallbackListings.find(
    (fallbackListing) =>
      fallbackListing.id === listingId || fallbackListing.databaseId === listingId,
  );

  if (!listing) {
    return null;
  }

  const status: SellerListing["status"] = "NEEDS_CHANGES";

  return {
    draftId: listing.databaseId ?? listing.id,
    status,
    listingType: listing.type === "MVP Pack" ? "MVP_PACK" : "CODE_PACK",
    fields: {
      title: listing.title,
      slug: listing.id,
      shortDescription: listing.summary,
      description: listing.descriptionMarkdown,
      setupMinutes: String(listing.setupMinutes),
      monthlyCostMin: parseMonthlyCost(listing.monthlyCost, "min"),
      monthlyCostMax: parseMonthlyCost(listing.monthlyCost, "max"),
      commands: listing.setupCommands.join("\n"),
      demoUrl: listing.demoUrl ?? "",
      envKey: listing.envVars[0]?.name ?? "",
      envPurpose: listing.envVars[0]?.purpose ?? "",
      envService: listing.externalServices[0] ?? "",
      priceKrw: String(listing.priceKrw),
    },
    selectedTags: listing.tags,
    assetTypes: ["SOURCE_ZIP", "README", "SETUP_GUIDE", "ENV_EXAMPLE"],
    launchChecks: launchChecksFromFallbackScore(listing.launchScore),
  };
}

function mapSellerListingDraft(row: SellerListingDraftRow): SellerListingDraft {
  const checks = first(row.listing_launch_checks);
  const envVar = row.listing_env_vars?.[0];

  return {
    draftId: row.id,
    status: row.status,
    listingType: row.type,
    fields: {
      title: row.title,
      slug: row.slug,
      shortDescription: row.short_description,
      description: row.description_md,
      setupMinutes: row.estimated_setup_minutes?.toString() ?? "",
      monthlyCostMin: row.estimated_monthly_cost_min_krw?.toString() ?? "",
      monthlyCostMax: row.estimated_monthly_cost_max_krw?.toString() ?? "",
      commands: checks?.has_run_command
        ? "README 또는 Setup Guide의 실행 명령어를 확인하세요."
        : "",
      demoUrl: row.demo_url ?? "",
      envKey: envVar?.key ?? "",
      envPurpose: envVar?.description ?? "",
      envService: envVar?.service_name ?? "",
      priceKrw: row.price_krw.toString(),
    },
    selectedTags: (row.listing_tech_tags ?? []).map((tag) => tag.tag),
    assetTypes: (row.listing_assets ?? []).map((asset) => asset.asset_type),
    launchChecks: checks
      ? [
          checks.has_readme,
          checks.has_env_example,
          checks.has_run_command,
          checks.has_setup_guide,
          checks.has_demo,
          checks.has_screenshot,
          checks.has_api_list,
          checks.has_estimated_cost,
        ]
      : [],
  };
}

function getMissingChecks(checks: LaunchCheckRow | null | undefined) {
  if (!checks) {
    return ["Launch Pack 체크"];
  }

  const checkMap = [
    ["README", checks.has_readme],
    [".env.example", checks.has_env_example],
    ["실행 명령어", checks.has_run_command],
    ["Setup Guide", checks.has_setup_guide],
    ["Live Demo", checks.has_demo],
    ["스크린샷", checks.has_screenshot],
    ["API 목록", checks.has_api_list],
    ["예상 유지 비용", checks.has_estimated_cost],
  ] as const;

  return checkMap
    .filter(([, checked]) => !checked)
    .map(([label]) => label);
}

function first<T>(value: T | T[] | null | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function payloadString(value: unknown, fallback: string) {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

function payloadStringOrNull(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function payloadInquiryStatus(value: unknown): SellerInquiry["inquiryStatus"] {
  return value === "RESOLVED" ? "RESOLVED" : "OPEN";
}

function parseMonthlyCost(monthlyCost: string, direction: "min" | "max") {
  const values = monthlyCost.match(/\d[\d,]*/g)?.map((value) => value.replace(/,/g, "")) ?? [];
  return direction === "min" ? values[0] ?? "" : values[1] ?? values[0] ?? "";
}

function launchChecksFromFallbackScore(score: string) {
  const checkedCount = Number(score.split("/")[0] ?? 0);
  return Array.from({ length: 8 }, (_, index) => index < checkedCount);
}
