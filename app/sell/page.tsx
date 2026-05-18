import { SellForm } from "./SellForm";
import { requireSellerAccess } from "@/lib/auth/server";
import { getSellerListingDraft } from "@/lib/seller-listing-queries";

type SellPageProps = {
  searchParams: Promise<{
    listingId?: string;
  }>;
};

export const metadata = {
  title: "판매 등록/수정 | CodeSwap",
  description: "CodeSwap 상품 등록 초안 작성 및 수정 화면",
};

export default async function SellPage({ searchParams }: SellPageProps) {
  const { listingId } = await searchParams;
  const seller = await requireSellerAccess(
    listingId ? `/sell?listingId=${encodeURIComponent(listingId)}` : "/sell",
  );
  const initialDraft = listingId ? await getSellerListingDraft(listingId, seller.id) : null;

  return <SellForm initialDraft={initialDraft} />;
}
