import { ArrowLeft, MessageSquareText, ShieldCheck, Star } from "lucide-react";
import Link from "next/link";
import { ReviewForm } from "./ReviewForm";
import { redirectToForbidden, requireBuyerAccess } from "@/lib/auth/server";
import { getLibraryItemByListingId } from "@/lib/library-queries";
import { getBuyerReviewForOrder } from "@/lib/listing-review-queries";

type ReviewPageProps = {
  params: Promise<{
    id: string;
  }>;
};

const dateFormatter = new Intl.DateTimeFormat("ko-KR", {
  dateStyle: "medium",
  timeStyle: "short",
});

export async function generateMetadata({ params }: ReviewPageProps) {
  const { id } = await params;

  return {
    title: `${id} 리뷰 작성 | CodeSwap`,
  };
}

export default async function ReviewPage({ params }: ReviewPageProps) {
  const { id } = await params;
  const buyer = await requireBuyerAccess(`/library/${id}/review`);
  const item = await getLibraryItemByListingId(id, buyer.id);

  if (!item) {
    redirectToForbidden("purchase", `/library/${id}/review`);
  }

  if (!["DELIVERED", "REFUND_REQUESTED"].includes(item.orderStatus)) {
    redirectToForbidden("purchase", `/library/${id}/review`);
  }

  const existingReview = await getBuyerReviewForOrder(item.orderId, buyer.id);

  return (
    <main className="library-shell">
      <header className="detail-nav">
        <Link className="back-link" href={`/library/${item.listing.id}`}>
          <ArrowLeft size={18} />
          구매 자료로 돌아가기
        </Link>
        <Link className="brand compact" href="/">
          <span className="brand-mark">CS</span>
          <span>CodeSwap</span>
        </Link>
      </header>

      <section className="library-detail-hero">
        <p className="eyebrow">BUYER REVIEW</p>
        <h1>{existingReview ? "리뷰 수정" : "리뷰 작성"}</h1>
        <p>실행 성공 여부와 문서 품질을 남겨 다음 구매자의 판단을 돕습니다.</p>
      </section>

      <section className="library-detail-layout">
        <div className="library-main">
          <section className="detail-section">
            <div className="section-heading">
              <MessageSquareText size={20} />
              <h2>리뷰 내용</h2>
            </div>
            <ReviewForm
              initialBody={existingReview?.body}
              initialRating={existingReview?.rating}
              initialSetupSuccess={existingReview?.setupSuccess}
              initialTitle={existingReview?.title}
              orderId={item.orderId}
            />
          </section>
        </div>

        <aside className="policy-panel">
          <div className="section-heading">
            <ShieldCheck size={20} />
            <h2>검증된 구매</h2>
          </div>
          <dl className="result-list">
            <div>
              <dt>상품</dt>
              <dd>{item.listing.title}</dd>
            </div>
            <div>
              <dt>구매일</dt>
              <dd>{dateFormatter.format(new Date(item.purchasedAt))}</dd>
            </div>
            <div>
              <dt>주문 ID</dt>
              <dd>{item.orderId}</dd>
            </div>
          </dl>
          <div className="support-panel">
            <Star size={20} />
            <strong>작성 기준</strong>
            <p>
              실행 성공 여부, README 품질, 환경 변수 설명, 설정 난이도를 중심으로
              구체적으로 작성해 주세요.
            </p>
          </div>
        </aside>
      </section>
    </main>
  );
}
