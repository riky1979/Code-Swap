import {
  ArrowLeft,
  CheckCircle2,
  PackageCheck,
  ReceiptText,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckoutPaymentButton } from "./CheckoutPaymentButton";
import { getListing, getListingStaticParams } from "@/lib/listing-queries";
import { canUseRuntimeMockFallback } from "@/lib/runtime-guards";

type CheckoutPageProps = {
  params: Promise<{
    id: string;
  }>;
};

const priceFormatter = new Intl.NumberFormat("ko-KR");

export const dynamic = "force-dynamic";
export const revalidate = 60;

export async function generateStaticParams() {
  return getListingStaticParams();
}

export async function generateMetadata({ params }: CheckoutPageProps) {
  const { id } = await params;
  const listing = await getListing(id);

  return {
    title: listing ? `${listing.title} 결제 | CodeSwap` : "결제 | CodeSwap",
  };
}

export default async function CheckoutPage({ params }: CheckoutPageProps) {
  const { id } = await params;
  const listing = await getListing(id);

  if (!listing) {
    notFound();
  }

  const orderId = `mock-${listing.id}`;
  const successHref = `/checkout/success?listing=${listing.id}&orderId=${orderId}`;
  const failHref = `/checkout/fail?listing=${listing.id}&reason=PAYMENT_CANCELLED`;

  return (
    <main className="checkout-shell">
      <header className="detail-nav">
        <Link className="back-link" href={`/listings/${listing.id}`}>
          <ArrowLeft size={18} />
          상품 상세로 돌아가기
        </Link>
        <Link className="brand compact" href="/">
          <span className="brand-mark">CS</span>
          <span>CodeSwap</span>
        </Link>
      </header>

      <section className="checkout-layout">
        <div className="checkout-main">
          <p className="eyebrow">CHECKOUT</p>
          <h1>결제 전 마지막 확인</h1>
          <p>
            TossPayments 샌드박스 키가 설정되면 실제 결제창을 호출하고, 키가
            없으면 목업 성공 흐름으로 로컬 검증을 이어갑니다.
          </p>

          <section className="checkout-section">
            <div className="section-heading">
              <PackageCheck size={20} />
              <h2>제공 자료</h2>
            </div>
            <ul className="resource-grid">
              {listing.includes.map((item) => (
                <li key={item}>
                  <CheckCircle2 size={18} />
                  {item}
                </li>
              ))}
            </ul>
          </section>

          <section className="checkout-section two-column-section">
            <div className="policy-note light-note">
              <ShieldCheck size={20} />
              <strong>구매 권리</strong>
              <p>{listing.licenseSummary}</p>
              <Link className="policy-note-link" href="/license">
                표준 라이선스 보기
              </Link>
            </div>
            <div className="policy-note light-note">
              <ReceiptText size={20} />
              <strong>환불 정책</strong>
              <p>{listing.refundPolicy}</p>
              <Link className="policy-note-link" href="/refund-policy">
                환불 정책 보기
              </Link>
            </div>
          </section>
        </div>

        <aside className="checkout-summary">
          <p className="listing-type">{listing.type}</p>
          <h2>{listing.title}</h2>
          <p>{listing.seller}</p>
          <dl>
            <div>
              <dt>결제 금액</dt>
              <dd>{priceFormatter.format(listing.priceKrw)}원</dd>
            </div>
            <div>
              <dt>Launch Pack</dt>
              <dd>{listing.launchScore}</dd>
            </div>
            <div>
              <dt>예상 실행 시간</dt>
              <dd>{listing.setupMinutes}분</dd>
            </div>
          </dl>
          <CheckoutPaymentButton
            listingId={listing.id}
            title={listing.title}
            priceKrw={listing.priceKrw}
            allowMockPayment={canUseRuntimeMockFallback()}
            mockSuccessHref={successHref}
            failHref={failHref}
          />
          <Link className="secondary-action" href={failHref}>
            실패 화면 확인
            <XCircle size={17} />
          </Link>
        </aside>
      </section>
    </main>
  );
}
