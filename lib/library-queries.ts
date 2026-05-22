import { Listing, listings as fallbackListings } from "@/lib/listings";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getLicenseSummary, getRefundSummary } from "@/lib/policy-copy";
import { canUseRuntimeMockFallback } from "@/lib/runtime-guards";

export type LibraryAsset = {
  id: string;
  type: string;
  visibility: string;
  fileName: string;
  contentType: string | null;
  sizeBytes: number | null;
};

export type LibraryItem = {
  id: string;
  listing: LibraryListing;
  orderId: string;
  orderStatus: string;
  amountKrw: number;
  purchasedAt: string;
  refundRequestedAt: string | null;
  lastAccessedAt: string | null;
  assets: LibraryAsset[];
};

export type LibraryStatusFilter =
  | "ALL"
  | "DELIVERED"
  | "REFUND_REQUESTED"
  | "REFUNDED"
  | "CANCELLED";

export type LibrarySortOrder = "recent" | "title" | "status";

export type LibraryQueryOptions = {
  statusFilter?: LibraryStatusFilter;
  searchQuery?: string;
  sortOrder?: LibrarySortOrder;
};

type LibraryListing = Listing & {
  databaseId: string;
  assets: LibraryAsset[];
};

type LibraryItemRow = {
  id: string;
  order_id: string;
  listing_id: string;
  access_granted_at: string;
  last_accessed_at: string | null;
  orders?: {
    amount_krw: number;
    payment_status: string;
    delivered_at: string | null;
    paid_at: string | null;
    refund_requested_at: string | null;
    created_at: string;
  } | null;
};

type ListingDetailRow = {
  id: string;
  type: "CODE_PACK" | "MVP_PACK";
  title: string;
  slug: string;
  short_description: string;
  description_md: string;
  price_krw: number;
  demo_url: string | null;
  estimated_setup_minutes: number | null;
  estimated_monthly_cost_min_krw: number | null;
  estimated_monthly_cost_max_krw: number | null;
  difficulty: "BEGINNER" | "INTERMEDIATE" | "ADVANCED" | null;
  launch_pack_score: number;
  license_summary: string;
  refund_summary: string;
  user_profiles?:
    | {
        display_name: string;
        github_username: string | null;
      }
    | {
        display_name: string;
        github_username: string | null;
      }[]
    | null;
  listing_tech_tags?: {
    tag: string;
  }[];
  listing_env_vars?: {
    key: string;
    description: string | null;
    service_name: string | null;
  }[];
  listing_assets?: {
    id: string;
    asset_type: string;
    visibility: string;
    file_name: string;
    content_type: string | null;
    size_bytes: number | null;
    sort_order: number;
  }[];
};

const listingDetailSelect = `
  id,
  type,
  title,
  slug,
  short_description,
  description_md,
  price_krw,
  demo_url,
  estimated_setup_minutes,
  estimated_monthly_cost_min_krw,
  estimated_monthly_cost_max_krw,
  difficulty,
  launch_pack_score,
  license_summary,
  refund_summary,
  user_profiles(display_name, github_username),
  listing_tech_tags(tag),
  listing_env_vars(key, description, service_name),
  listing_assets(id, asset_type, visibility, file_name, content_type, size_bytes, sort_order)
`;

const accentByType = {
  CODE_PACK: "#0f766e",
  MVP_PACK: "#b45309",
} satisfies Record<ListingDetailRow["type"], string>;

const assetLabels: Record<string, string> = {
  SOURCE_ZIP: "Source ZIP",
  README: "README",
  SETUP_GUIDE: "Setup guide",
  ENV_EXAMPLE: ".env.example",
  SCREENSHOT: "Screenshots",
  DOC_SAMPLE: "Doc sample",
  OTHER: "Other files",
};

const fallbackAssets: LibraryAsset[] = [
  {
    id: "20000000-0000-0000-0000-000000000002",
    type: "Source ZIP",
    visibility: "PURCHASED_ONLY",
    fileName: "toss-membership-starter.zip",
    contentType: "application/zip",
    sizeBytes: 1840000,
  },
  {
    id: "20000000-0000-0000-0000-000000000003",
    type: "README",
    visibility: "PURCHASED_ONLY",
    fileName: "README.md",
    contentType: "text/markdown",
    sizeBytes: 3200,
  },
  {
    id: "20000000-0000-0000-0000-000000000004",
    type: "Setup guide",
    visibility: "PURCHASED_ONLY",
    fileName: "SETUP.md",
    contentType: "text/markdown",
    sizeBytes: 2800,
  },
  {
    id: "20000000-0000-0000-0000-000000000005",
    type: ".env.example",
    visibility: "PURCHASED_ONLY",
    fileName: ".env.example",
    contentType: "text/plain",
    sizeBytes: 420,
  },
];

export async function getLibraryItems(
  buyerIdOverride?: string,
  options: LibraryQueryOptions = {},
): Promise<LibraryItem[]> {
  const supabase = createSupabaseAdminClient();
  const buyerId = buyerIdOverride ??
    (canUseRuntimeMockFallback() ? process.env.CODESWAP_DEV_BUYER_ID : undefined);

  if (!supabase || !buyerId) {
    return canUseRuntimeMockFallback()
      ? applyLibraryQuery([getFallbackLibraryItem()], options)
      : [];
  }

  const { data, error } = await supabase
    .from("library_items")
    .select("id, order_id, listing_id, access_granted_at, last_accessed_at, orders(amount_krw, payment_status, delivered_at, paid_at, refund_requested_at, created_at)")
    .eq("buyer_id", buyerId)
    .order("access_granted_at", { ascending: false });

  if (error || !data || data.length === 0) {
    return [];
  }

  const items = await Promise.all(
    (data as unknown as LibraryItemRow[]).map(async (item) => {
      const listing = await getListingDetailByDatabaseId(item.listing_id);
      return listing ? mapLibraryItem(item, listing) : null;
    }),
  );

  return applyLibraryQuery(items.filter(Boolean) as LibraryItem[], options);
}

export async function getLibraryItemByListingId(
  listingId: string,
  buyerIdOverride?: string,
): Promise<LibraryItem | null> {
  const supabase = createSupabaseAdminClient();
  const buyerId = buyerIdOverride ??
    (canUseRuntimeMockFallback() ? process.env.CODESWAP_DEV_BUYER_ID : undefined);

  if (!supabase || !buyerId) {
    return canUseRuntimeMockFallback() && listingId === fallbackListings[0]?.id
      ? getFallbackLibraryItem()
      : null;
  }

  const listing = await getListingDetailBySlug(listingId);

  if (!listing) {
    return null;
  }

  const { data, error } = await supabase
    .from("library_items")
    .select("id, order_id, listing_id, access_granted_at, last_accessed_at, orders(amount_krw, payment_status, delivered_at, paid_at, refund_requested_at, created_at)")
    .eq("buyer_id", buyerId)
    .eq("listing_id", listing.databaseId)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  return mapLibraryItem(data as unknown as LibraryItemRow, listing);
}

async function getListingDetailByDatabaseId(listingId: string) {
  const supabase = createSupabaseAdminClient();

  if (!supabase) {
    return null;
  }

  const { data, error } = await supabase
    .from("listings")
    .select(listingDetailSelect)
    .eq("id", listingId)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  return mapListingDetail(data as unknown as ListingDetailRow);
}

async function getListingDetailBySlug(slug: string) {
  const supabase = createSupabaseAdminClient();

  if (!supabase) {
    return null;
  }

  const { data, error } = await supabase
    .from("listings")
    .select(listingDetailSelect)
    .eq("slug", slug)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  return mapListingDetail(data as unknown as ListingDetailRow);
}

function mapLibraryItem(item: LibraryItemRow, listing: LibraryListing): LibraryItem {
  return {
    id: item.id,
    listing,
    orderId: item.order_id,
    orderStatus: item.orders?.payment_status ?? "DELIVERED",
    amountKrw: item.orders?.amount_krw ?? listing.priceKrw,
    purchasedAt:
      item.orders?.delivered_at ??
      item.orders?.paid_at ??
      item.access_granted_at ??
      item.orders?.created_at ??
      new Date().toISOString(),
    refundRequestedAt: item.orders?.refund_requested_at ?? null,
    lastAccessedAt: item.last_accessed_at,
    assets: listing.assets,
  };
}

function mapListingDetail(row: ListingDetailRow): LibraryListing {
  const envVars = row.listing_env_vars ?? [];
  const assets = (row.listing_assets ?? [])
    .slice()
    .sort((a, b) => a.sort_order - b.sort_order)
    .map((asset) => ({
      id: asset.id,
      type: assetLabels[asset.asset_type] ?? asset.asset_type,
      visibility: asset.visibility,
      fileName: asset.file_name,
      contentType: asset.content_type,
      sizeBytes: asset.size_bytes,
    }));

  return {
    id: row.slug,
    databaseId: row.id,
    title: row.title,
    seller: getSellerName(row),
    type: row.type === "MVP_PACK" ? "MVP Pack" : "Code Pack",
    summary: row.short_description,
    description: stripMarkdown(row.description_md),
    descriptionMarkdown: row.description_md,
    priceKrw: row.price_krw,
    setupMinutes: row.estimated_setup_minutes ?? 30,
    monthlyCost: formatMonthlyCost(
      row.estimated_monthly_cost_min_krw,
      row.estimated_monthly_cost_max_krw,
    ),
    launchScore: `${row.launch_pack_score}/8`,
    hasDemo: Boolean(row.demo_url),
    demoUrl: row.demo_url ?? undefined,
    apiKeys: envVars.length,
    difficulty: mapDifficulty(row.difficulty),
    tags: (row.listing_tech_tags ?? []).map((tag) => tag.tag),
    includes: assets.map((asset) => asset.type),
    envVars: envVars.map((envVar) => ({
      name: envVar.key,
      purpose: envVar.description ?? "용도 미입력",
    })),
    externalServices: Array.from(
      new Set(envVars.map((envVar) => envVar.service_name).filter(Boolean)),
    ) as string[],
    setupCommands: ["npm install", "npm run dev"],
    refundPolicy: getRefundSummary(row.refund_summary),
    licenseSummary: getLicenseSummary(row.license_summary),
    accent: accentByType[row.type],
    assets,
  };
}

function getFallbackLibraryItem(): LibraryItem {
  const listing = fallbackListings[0];
  const libraryListing: LibraryListing = {
    ...listing,
    databaseId: listing.databaseId ?? "10000000-0000-0000-0000-000000000001",
    assets: fallbackAssets,
  };

  return {
    id: "mock-library-toss-membership-starter",
    listing: libraryListing,
    orderId: "mock-order-toss-membership-starter",
    orderStatus: "DELIVERED",
    amountKrw: listing.priceKrw,
    purchasedAt: new Date().toISOString(),
    refundRequestedAt: null,
    lastAccessedAt: null,
    assets: libraryListing.assets,
  };
}

function applyLibraryQuery(items: LibraryItem[], options: LibraryQueryOptions) {
  const statusFilter = options.statusFilter ?? "ALL";
  const sortOrder = options.sortOrder ?? "recent";
  const searchQuery = options.searchQuery?.trim().toLowerCase();
  const filteredByStatus = statusFilter === "ALL"
    ? items
    : items.filter((item) => item.orderStatus === statusFilter);
  const filteredBySearch = searchQuery
    ? filteredByStatus.filter((item) => librarySearchText(item).includes(searchQuery))
    : filteredByStatus;

  return sortLibraryItems(filteredBySearch, sortOrder);
}

function librarySearchText(item: LibraryItem) {
  return [
    item.listing.title,
    item.listing.summary,
    item.listing.seller,
    item.listing.type,
    item.orderId,
    item.orderStatus,
  ]
    .join(" ")
    .toLowerCase();
}

function sortLibraryItems(items: LibraryItem[], sortOrder: LibrarySortOrder) {
  return items.slice().sort((a, b) => {
    if (sortOrder === "title") {
      return a.listing.title.localeCompare(b.listing.title, "ko-KR");
    }

    if (sortOrder === "status") {
      return a.orderStatus.localeCompare(b.orderStatus, "ko-KR");
    }

    return new Date(b.purchasedAt).getTime() - new Date(a.purchasedAt).getTime();
  });
}

function getSellerName(row: ListingDetailRow) {
  const profile = Array.isArray(row.user_profiles)
    ? row.user_profiles[0]
    : row.user_profiles;

  return profile?.github_username ?? profile?.display_name ?? "unknown";
}

function mapDifficulty(difficulty: ListingDetailRow["difficulty"]): Listing["difficulty"] {
  if (difficulty === "ADVANCED") {
    return "Advanced";
  }

  if (difficulty === "INTERMEDIATE") {
    return "Intermediate";
  }

  return "Beginner";
}

function formatMonthlyCost(min: number | null, max: number | null) {
  const formatter = new Intl.NumberFormat("ko-KR");

  if (min === null && max === null) {
    return "미입력";
  }

  if (min !== null && max !== null) {
    return `${formatter.format(min)}원~${formatter.format(max)}원`;
  }

  if (min !== null) {
    return `${formatter.format(min)}원~`;
  }

  return `~${formatter.format(max ?? 0)}원`;
}

function stripMarkdown(markdown: string) {
  return markdown
    .replace(/^#{1,6}\s+/gm, "")
    .replace(/[*_`]/g, "")
    .replace(/\n{2,}/g, " ")
    .trim();
}
