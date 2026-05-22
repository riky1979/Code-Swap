import { createSupabasePublicClient, hasSupabaseConfig } from "@/lib/supabase/client";
import { Listing, listings as fallbackListings } from "@/lib/listings";
import { PageResult, paginateItems } from "@/lib/pagination";
import { getLicenseSummary, getRefundSummary } from "@/lib/policy-copy";
import { canUseRuntimeMockFallback } from "@/lib/runtime-guards";

export type ListingTypeFilter = "ALL" | "CODE_PACK" | "MVP_PACK";
export type ListingSortOrder = "recent" | "price-low" | "price-high" | "setup" | "launch";

export type ListingQueryOptions = {
  page?: number;
  pageSize?: number;
  searchQuery?: string;
  sortOrder?: ListingSortOrder;
  stackFilter?: string;
  typeFilter?: ListingTypeFilter;
};

export type ListingPageResult = PageResult<Listing>;

export const MARKET_PAGE_SIZE = 2;

type ListingRow = {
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
    asset_type: string;
    visibility: string;
  }[];
};

const listingSelect = `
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
  listing_assets(asset_type, visibility)
`;

const accentByType = {
  CODE_PACK: "#0f766e",
  MVP_PACK: "#b45309",
} satisfies Record<ListingRow["type"], string>;

const assetLabels: Record<string, string> = {
  SOURCE_ZIP: "Source ZIP",
  README: "README",
  SETUP_GUIDE: "Setup guide",
  ENV_EXAMPLE: ".env.example",
  SCREENSHOT: "Screenshots",
  DOC_SAMPLE: "Doc sample",
  OTHER: "Other files",
};

export async function getListings(options: ListingQueryOptions = {}): Promise<Listing[]> {
  const supabase = createSupabasePublicClient();

  if (!supabase) {
    return canUseRuntimeMockFallback()
      ? applyListingQuery(fallbackListings, options)
      : [];
  }

  const { data, error } = await supabase
    .from("listings")
    .select(listingSelect)
    .eq("status", "ACTIVE")
    .order("created_at", { ascending: false });

  if (error || !data) {
    return canUseRuntimeMockFallback()
      ? applyListingQuery(fallbackListings, options)
      : [];
  }

  return applyListingQuery((data as unknown as ListingRow[]).map(mapListingRow), options);
}

export async function getListingPage(
  options: ListingQueryOptions = {},
): Promise<ListingPageResult> {
  const listings = await getListings(options);
  return paginateItems(listings, options.page ?? 1, options.pageSize ?? MARKET_PAGE_SIZE);
}

export async function getListing(id: string): Promise<Listing | undefined> {
  const supabase = createSupabasePublicClient();

  if (!supabase) {
    return canUseRuntimeMockFallback()
      ? fallbackListings.find((listing) => listing.id === id)
      : undefined;
  }

  const { data, error } = await supabase
    .from("listings")
    .select(listingSelect)
    .eq("slug", id)
    .maybeSingle();

  if (error || !data) {
    return canUseRuntimeMockFallback()
      ? fallbackListings.find((listing) => listing.id === id)
      : undefined;
  }

  return mapListingRow(data as unknown as ListingRow);
}

export async function getListingStaticParams() {
  if (!hasSupabaseConfig()) {
    return canUseRuntimeMockFallback()
      ? fallbackListings.map((listing) => ({
          id: listing.id,
        }))
      : [];
  }

  const listings = await getListings();

  return listings.map((listing) => ({
    id: listing.id,
  }));
}

function mapListingRow(row: ListingRow): Listing {
  const envVars = row.listing_env_vars ?? [];
  const services = Array.from(
    new Set(envVars.map((envVar) => envVar.service_name).filter(Boolean)),
  ) as string[];
  const includes = mapIncludes(row.listing_assets ?? []);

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
    includes,
    envVars: envVars.map((envVar) => ({
      name: envVar.key,
      purpose: envVar.description ?? "용도 미입력",
    })),
    externalServices: services.length > 0 ? services : ["외부 서비스 없음"],
    setupCommands: ["npm install", "npm run dev"],
    refundPolicy: getRefundSummary(row.refund_summary),
    licenseSummary: getLicenseSummary(row.license_summary),
    accent: accentByType[row.type],
  };
}

function applyListingQuery(listings: Listing[], options: ListingQueryOptions) {
  const searchQuery = options.searchQuery?.trim().toLowerCase();
  const sortOrder = options.sortOrder ?? "recent";
  const stackFilter = options.stackFilter?.trim();
  const typeFilter = options.typeFilter ?? "ALL";
  const filteredByType = typeFilter === "ALL"
    ? listings
    : listings.filter((listing) => listing.type === mapTypeFilter(typeFilter));
  const filteredByStack = stackFilter
    ? filteredByType.filter((listing) => listing.tags.includes(stackFilter))
    : filteredByType;
  const filteredBySearch = searchQuery
    ? filteredByStack.filter((listing) => listingSearchText(listing).includes(searchQuery))
    : filteredByStack;

  return sortListings(filteredBySearch, sortOrder);
}

function listingSearchText(listing: Listing) {
  return [
    listing.title,
    listing.seller,
    listing.type,
    listing.summary,
    listing.description,
    ...listing.tags,
    ...listing.externalServices,
  ]
    .join(" ")
    .toLowerCase();
}

function sortListings(listings: Listing[], sortOrder: ListingSortOrder) {
  return listings.slice().sort((a, b) => {
    if (sortOrder === "price-low") {
      return a.priceKrw - b.priceKrw;
    }

    if (sortOrder === "price-high") {
      return b.priceKrw - a.priceKrw;
    }

    if (sortOrder === "setup") {
      return a.setupMinutes - b.setupMinutes;
    }

    if (sortOrder === "launch") {
      return parseLaunchScore(b.launchScore) - parseLaunchScore(a.launchScore);
    }

    return 0;
  });
}

function mapTypeFilter(typeFilter: ListingTypeFilter): Listing["type"] {
  return typeFilter === "MVP_PACK" ? "MVP Pack" : "Code Pack";
}

function parseLaunchScore(launchScore: string) {
  return Number(launchScore.split("/")[0]) || 0;
}

function getSellerName(row: ListingRow) {
  const profile = Array.isArray(row.user_profiles)
    ? row.user_profiles[0]
    : row.user_profiles;

  return profile?.github_username ?? profile?.display_name ?? "unknown";
}

function mapIncludes(assets: ListingRow["listing_assets"] = []) {
  const labels = assets.map((asset) => assetLabels[asset.asset_type] ?? asset.asset_type);
  const uniqueLabels = Array.from(new Set(labels));

  return uniqueLabels.length > 0
    ? uniqueLabels
    : ["Source ZIP", "README", ".env.example"];
}

function mapDifficulty(difficulty: ListingRow["difficulty"]): Listing["difficulty"] {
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
