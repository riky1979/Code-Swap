import { ArrowLeft, CheckCircle2, Download, ListChecks } from "lucide-react";
import Link from "next/link";
import { PaymentConfirmStatus } from "./PaymentConfirmStatus";
import { getListing } from "@/lib/listing-queries";

type CheckoutSuccessProps = {
  searchParams: Promise<{
    listing?: string;
    orderId?: string;
    paymentKey?: string;
    amount?: string;
  }>;
};

const priceFormatter = new Intl.NumberFormat("ko-KR");

export const metadata = {
  title: "결제 성공 | CodeSwap",
};

export default async function CheckoutSuccessPage({
  searchParams,
}: CheckoutSuccessProps) {
  const { listing: listingId, orderId, paymentKey, amount } = await searchParams;
  const listing = listingId ? await getListing(listingId) : undefined;
  const libraryHref = listing ? `/library/${listing.id}` : "/library";
  const purchasedAt = new Intl.DateTimeFormat("ko-KR", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date());

  return (
    <main className="result-shell">
      <section className="result-panel">
        <CheckCircle2 className="result-icon success" size={38} />
        <p className="eyebrow">PAYMENT COMPLETE</p>
        <h1>결제가 완료되었습니다</h1>
        <p>
          TossPayments 결제창에서 돌아온 경우 서버 승인 API로 paymentKey,
          orderId, amount를 확인합니다.
        </p>
        <PaymentConfirmStatus paymentKey={paymentKey} orderId={orderId} amount={amount} />

        <dl className="result-list">
          <div>
            <dt>상품명</dt>
            <dd>{listing?.title ?? "상품 정보 없음"}</dd>
          </div>
          <div>
            <dt>결제 금액</dt>
            <dd>{listing ? `${priceFormatter.format(listing.priceKrw)}원` : "-"}</dd>
          </div>
          <div>
            <dt>주문 ID</dt>
            <dd>{orderId ?? "mock-order"}</dd>
          </div>
          <div>
            <dt>구매 일시</dt>
            <dd>{purchasedAt}</dd>
          </div>
        </dl>

        <section className="start-checklist">
          <div className="section-heading">
            <ListChecks size={20} />
            <h2>실행 시작 체크리스트</h2>
          </div>
          <ul>
            <li>ZIP 파일 다운로드</li>
            <li>.env.example 확인</li>
            <li>필요한 API 키 준비</li>
            <li>로컬 실행 명령어 실행</li>
            <li>배포 가이드 확인</li>
          </ul>
        </section>

        <div className="result-actions">
          <Link className="primary-action" href={libraryHref}>
            구매 자료 열기
            <Download size={18} />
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
