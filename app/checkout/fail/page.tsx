import { ArrowLeft, RotateCcw, XCircle } from "lucide-react";
import Link from "next/link";
import { getListing } from "@/lib/listing-queries";

type CheckoutFailProps = {
  searchParams: Promise<{
    listing?: string;
    reason?: string;
  }>;
};

export const metadata = {
  title: "결제 실패 | CodeSwap",
};

export default async function CheckoutFailPage({ searchParams }: CheckoutFailProps) {
  const { listing: listingId, reason } = await searchParams;
  const listing = listingId ? await getListing(listingId) : undefined;
  const retryHref = listing ? `/checkout/${listing.id}` : "/";

  return (
    <main className="result-shell">
      <section className="result-panel">
        <XCircle className="result-icon fail" size={38} />
        <p className="eyebrow">PAYMENT FAILED</p>
        <h1>결제가 완료되지 않았습니다</h1>
        <p>
          결제창에서 취소했거나 승인 검증에 실패한 경우 이 화면으로 돌아옵니다.
        </p>

        <dl className="result-list">
          <div>
            <dt>상품명</dt>
            <dd>{listing?.title ?? "상품 정보 없음"}</dd>
          </div>
          <div>
            <dt>실패 사유</dt>
            <dd>{reason ?? "UNKNOWN"}</dd>
          </div>
        </dl>

        <div className="result-actions">
          <Link className="primary-action" href={retryHref}>
            다시 결제
            <RotateCcw size={18} />
          </Link>
          <Link className="secondary-action" href={listing ? `/listings/${listing.id}` : "/"}>
            상품 상세로 돌아가기
            <ArrowLeft size={17} />
          </Link>
        </div>
      </section>
    </main>
  );
}
