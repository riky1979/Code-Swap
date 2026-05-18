import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export type AdminReviewListing = {
  id: string;
  slug: string;
  title: string;
  status: "DRAFT" | "PENDING" | "NEEDS_CHANGES" | "ACTIVE" | "PAUSED" | "ARCHIVED";
  type: "CODE_PACK" | "MVP_PACK";
  sellerName: string;
  shortDescription: string;
  priceKrw: number;
  launchPackScore: number;
  submittedAt: string | null;
  createdAt: string;
  revisionOfListingId: string | null;
  assetCount: number;
  hasReadme: boolean;
  hasEnvExample: boolean;
  hasSetupGuide: boolean;
  hasDemo: boolean;
  hasScreenshot: boolean;
  hasApiList: boolean;
  adminChecked: boolean;
};

export type AdminBuyerReview = {
  id: string;
  listingTitle: string;
  listingSlug: string;
  buyerName: string;
  rating: number;
  title: string;
  body: string;
  setupSuccess: boolean;
  isVerifiedPurchase: boolean;
  isHidden: boolean;
  hiddenReason: string | null;
  hiddenAt: string | null;
  createdAt: string;
};

type AdminReviewListingRow = {
  id: string;
  slug: string;
  title: string;
  status: AdminReviewListing["status"];
  type: AdminReviewListing["type"];
  short_description: string;
  price_krw: number;
  launch_pack_score: number;
  submitted_at: string | null;
  created_at: string;
  revision_of_listing_id: string | null;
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
  listing_assets?: {
    id: string;
  }[];
  listing_launch_checks?:
    | {
        has_readme: boolean;
        has_env_example: boolean;
        has_setup_guide: boolean;
        has_demo: boolean;
        has_screenshot: boolean;
        has_api_list: boolean;
        admin_checked: boolean;
      }
    | {
        has_readme: boolean;
        has_env_example: boolean;
        has_setup_guide: boolean;
        has_demo: boolean;
        has_screenshot: boolean;
        has_api_list: boolean;
        admin_checked: boolean;
      }[]
    | null;
};

type AdminBuyerReviewRow = {
  id: string;
  rating: number;
  title: string;
  body: string;
  setup_success: boolean;
  is_verified_purchase: boolean;
  is_hidden: boolean;
  hidden_reason: string | null;
  hidden_at: string | null;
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

const adminReviewSelect = `
  id,
  slug,
  title,
  status,
  type,
  short_description,
  price_krw,
  launch_pack_score,
  submitted_at,
  created_at,
  revision_of_listing_id,
  user_profiles(display_name, github_username),
  listing_assets(id),
  listing_launch_checks(
    has_readme,
    has_env_example,
    has_setup_guide,
    has_demo,
    has_screenshot,
    has_api_list,
    admin_checked
  )
`;

const adminBuyerReviewSelect = `
  id,
  rating,
  title,
  body,
  setup_success,
  is_verified_purchase,
  is_hidden,
  hidden_reason,
  hidden_at,
  created_at,
  listings(title, slug),
  buyer_profile:user_profiles!listing_reviews_buyer_id_fkey(display_name, github_username)
`;

export async function getAdminReviewListings(): Promise<AdminReviewListing[]> {
  const supabase = createSupabaseAdminClient();

  if (!supabase) {
    return getFallbackReviewListings();
  }

  const { data, error } = await supabase
    .from("listings")
    .select(adminReviewSelect)
    .in("status", ["PENDING", "NEEDS_CHANGES"])
    .order("submitted_at", { ascending: true, nullsFirst: false })
    .order("created_at", { ascending: true });

  if (error || !data) {
    return getFallbackReviewListings();
  }

  return (data as unknown as AdminReviewListingRow[]).map(mapReviewListing);
}

export async function getAdminBuyerReviews(): Promise<AdminBuyerReview[]> {
  const supabase = createSupabaseAdminClient();

  if (!supabase) {
    return getFallbackBuyerReviews();
  }

  const { data, error } = await supabase
    .from("listing_reviews")
    .select(adminBuyerReviewSelect)
    .order("created_at", { ascending: false })
    .limit(20);

  if (error || !data) {
    return getFallbackBuyerReviews();
  }

  return (data as unknown as AdminBuyerReviewRow[]).map(mapBuyerReview);
}

export function getAdminReviewSummary(listings: AdminReviewListing[]) {
  return {
    pendingCount: listings.filter((listing) => listing.status === "PENDING").length,
    needsChangesCount: listings.filter((listing) => listing.status === "NEEDS_CHANGES").length,
    lowLaunchPackCount: listings.filter((listing) => listing.launchPackScore < 6).length,
  };
}

export function getAdminBuyerReviewSummary(reviews: AdminBuyerReview[]) {
  return {
    reviewCount: reviews.length,
    verifiedCount: reviews.filter((review) => review.isVerifiedPurchase).length,
    failedSetupCount: reviews.filter((review) => !review.setupSuccess).length,
    hiddenCount: reviews.filter((review) => review.isHidden).length,
  };
}

function mapReviewListing(row: AdminReviewListingRow): AdminReviewListing {
  const seller = Array.isArray(row.user_profiles)
    ? row.user_profiles[0]
    : row.user_profiles;
  const checks = Array.isArray(row.listing_launch_checks)
    ? row.listing_launch_checks[0]
    : row.listing_launch_checks;

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    status: row.status,
    type: row.type,
    sellerName: seller?.github_username ?? seller?.display_name ?? "unknown",
    shortDescription: row.short_description,
    priceKrw: row.price_krw,
    launchPackScore: row.launch_pack_score,
    submittedAt: row.submitted_at,
    createdAt: row.created_at,
    revisionOfListingId: row.revision_of_listing_id,
    assetCount: row.listing_assets?.length ?? 0,
    hasReadme: Boolean(checks?.has_readme),
    hasEnvExample: Boolean(checks?.has_env_example),
    hasSetupGuide: Boolean(checks?.has_setup_guide),
    hasDemo: Boolean(checks?.has_demo),
    hasScreenshot: Boolean(checks?.has_screenshot),
    hasApiList: Boolean(checks?.has_api_list),
    adminChecked: Boolean(checks?.admin_checked),
  };
}

function mapBuyerReview(row: AdminBuyerReviewRow): AdminBuyerReview {
  const listing = first(row.listings);
  const buyer = first(row.buyer_profile);

  return {
    id: row.id,
    listingTitle: listing?.title ?? "알 수 없는 상품",
    listingSlug: listing?.slug ?? "",
    buyerName: buyer?.github_username ?? buyer?.display_name ?? "구매자",
    rating: row.rating,
    title: row.title,
    body: row.body,
    setupSuccess: row.setup_success,
    isVerifiedPurchase: row.is_verified_purchase,
    isHidden: row.is_hidden,
    hiddenReason: row.hidden_reason,
    hiddenAt: row.hidden_at,
    createdAt: row.created_at,
  };
}

function getFallbackReviewListings(): AdminReviewListing[] {
  return [
    {
      id: "10000000-0000-0000-0000-000000000001",
      slug: "toss-membership-starter",
      title: "TossPayments 멤버십 스타터",
      status: "PENDING",
      type: "CODE_PACK",
      sellerName: "minho-dev",
      shortDescription:
        "API 키만 교체하면 유료 멤버십 결제와 권한 체크를 테스트할 수 있는 Next.js 스타터입니다.",
      priceKrw: 29000,
      launchPackScore: 7,
      submittedAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      revisionOfListingId: null,
      assetCount: 4,
      hasReadme: true,
      hasEnvExample: true,
      hasSetupGuide: true,
      hasDemo: true,
      hasScreenshot: true,
      hasApiList: true,
      adminChecked: false,
    },
  ];
}

function getFallbackBuyerReviews(): AdminBuyerReview[] {
  return [
    {
      id: "50000000-0000-0000-0000-000000000001",
      listingTitle: "TossPayments 멤버십 스타터",
      listingSlug: "toss-membership-starter",
      buyerName: "buyer-dev",
      rating: 5,
      title: "결제 플로우 검증 시간을 크게 줄였습니다",
      body:
        "README 순서대로 설정하니 TossPayments 위젯과 권한 체크를 바로 확인할 수 있었습니다.",
      setupSuccess: true,
      isVerifiedPurchase: true,
      isHidden: false,
      hiddenReason: null,
      hiddenAt: null,
      createdAt: new Date(Date.now() - 3 * 86_400_000).toISOString(),
    },
    {
      id: "50000000-0000-0000-0000-000000000002",
      listingTitle: "TossPayments 멤버십 스타터",
      listingSlug: "toss-membership-starter",
      buyerName: "maker-kim",
      rating: 4.5,
      title: "환경 변수 설명이 명확합니다",
      body:
        "Supabase와 TossPayments 키를 어디에 넣어야 하는지 명확해서 PoC에 바로 붙였습니다.",
      setupSuccess: true,
      isVerifiedPurchase: true,
      isHidden: false,
      hiddenReason: null,
      hiddenAt: null,
      createdAt: new Date(Date.now() - 8 * 86_400_000).toISOString(),
    },
  ];
}

function first<T>(value: T | T[] | null | undefined) {
  return Array.isArray(value) ? value[0] : value;
}
