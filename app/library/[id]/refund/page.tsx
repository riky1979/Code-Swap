import { ArrowLeft, LifeBuoy, ShieldAlert } from "lucide-react";
import Link from "next/link";
import { RefundRequestForm } from "./RefundRequestForm";
import { redirectToForbidden, requireBuyerAccess } from "@/lib/auth/server";
import { getLibraryItemByListingId } from "@/lib/library-queries";

type RefundPageProps = {
  params: Promise<{
    id: string;
  }>;
};

const dateFormatter = new Intl.DateTimeFormat("ko-KR", {
  dateStyle: "medium",
  timeStyle: "short",
});

export async function generateMetadata({ params }: RefundPageProps) {
  const { id } = await params;

  return {
    title: `${id} 환불 요청 | CodeSwap`,
  };
}

export default async function RefundRequestPage({ params }: RefundPageProps) {
  const { id } = await params;
  const buyer = await requireBuyerAccess(`/library/${id}/refund`);
  const item = await getLibraryItemByListingId(id, buyer.id);

  if (!item) {
    redirectToForbidden("purchase", `/library/${id}/refund`);
  }

  if (item.orderStatus !== "DELIVERED") {
    redirectToForbidden("purchase", `/library/${id}/refund`);
  }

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
        <p className="eyebrow">REFUND REQUEST</p>
        <h1>환불 요청</h1>
        <p>
          실행 불가, 설명 불일치, 파일 누락처럼 검토 가능한 문제를 구체적으로
          남기면 운영자가 확인합니다.
        </p>
      </section>

      <section className="library-detail-layout">
        <div className="library-main">
          <section className="detail-section">
            <div className="section-heading">
              <LifeBuoy size={20} />
              <h2>요청 정보</h2>
            </div>
            <RefundRequestForm orderId={item.orderId} />
          </section>
        </div>

        <aside className="policy-panel">
          <div className="section-heading">
            <ShieldAlert size={20} />
            <h2>검토 기준</h2>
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
            <strong>환불 정책</strong>
            <p>{item.listing.refundPolicy}</p>
          </div>
        </aside>
      </section>
    </main>
  );
}
