import { createSupabasePublicClient } from "@/lib/supabase/client";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export type ListingReview = {
  id: string;
  buyerName: string;
  rating: number;
  title: string;
  body: string;
  setupSuccess: boolean;
  isVerifiedPurchase: boolean;
  createdAt: string;
};

type ListingReviewRow = {
  id: string;
  rating: number;
  title: string;
  body: string;
  setup_success: boolean;
  is_verified_purchase: boolean;
  created_at: string;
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

const reviewSelect = `
  id,
  rating,
  title,
  body,
  setup_success,
  is_verified_purchase,
  created_at,
  buyer_profile:user_profiles!listing_reviews_buyer_id_fkey(display_name, github_username)
`;

export async function getListingReviews(
  listingSlug: string,
  listingDatabaseId?: string,
): Promise<ListingReview[]> {
  const supabase = createSupabasePublicClient();

  if (!supabase || !listingDatabaseId) {
    return getFallbackListingReviews(listingSlug);
  }

  const { data, error } = await supabase
    .from("listing_reviews")
    .select(reviewSelect)
    .eq("listing_id", listingDatabaseId)
    .eq("is_hidden", false)
    .order("created_at", { ascending: false });

  if (error) {
    return getFallbackListingReviews(listingSlug);
  }

  return (data as unknown as ListingReviewRow[]).map(mapListingReview);
}

export function getListingReviewSummary(reviews: ListingReview[]) {
  const ratingSum = reviews.reduce((sum, review) => sum + review.rating, 0);

  return {
    count: reviews.length,
    averageRating: reviews.length > 0 ? ratingSum / reviews.length : 0,
    setupSuccessCount: reviews.filter((review) => review.setupSuccess).length,
  };
}

export async function getBuyerReviewForOrder(
  orderId: string,
  buyerId: string,
): Promise<ListingReview | null> {
  const supabase = createSupabaseAdminClient();

  if (!supabase || !orderId || !buyerId) {
    return null;
  }

  const { data, error } = await supabase
    .from("listing_reviews")
    .select(reviewSelect)
    .eq("order_id", orderId)
    .eq("buyer_id", buyerId)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  return mapListingReview(data as unknown as ListingReviewRow);
}

function mapListingReview(row: ListingReviewRow): ListingReview {
  const buyer = first(row.buyer_profile);

  return {
    id: row.id,
    buyerName: buyer?.github_username ?? buyer?.display_name ?? "구매자",
    rating: row.rating,
    title: row.title,
    body: row.body,
    setupSuccess: row.setup_success,
    isVerifiedPurchase: row.is_verified_purchase,
    createdAt: row.created_at,
  };
}

function getFallbackListingReviews(listingSlug: string): ListingReview[] {
  if (listingSlug !== "toss-membership-starter") {
    return [];
  }

  return [
    {
      id: "50000000-0000-0000-0000-000000000001",
      buyerName: "buyer-dev",
      rating: 5,
      title: "결제 플로우 검증 시간을 크게 줄였습니다",
      body:
        "README 순서대로 설정하니 TossPayments 위젯과 권한 체크를 바로 확인할 수 있었습니다.",
      setupSuccess: true,
      isVerifiedPurchase: true,
      createdAt: new Date(Date.now() - 3 * 86_400_000).toISOString(),
    },
    {
      id: "50000000-0000-0000-0000-000000000002",
      buyerName: "maker-kim",
      rating: 4.5,
      title: "환경 변수 설명이 명확합니다",
      body:
        "Supabase와 TossPayments 키를 어디에 넣어야 하는지 명확해서 PoC에 바로 붙였습니다.",
      setupSuccess: true,
      isVerifiedPurchase: true,
      createdAt: new Date(Date.now() - 8 * 86_400_000).toISOString(),
    },
  ];
}

function first<T>(value: T | T[] | null | undefined) {
  return Array.isArray(value) ? value[0] : value;
}
