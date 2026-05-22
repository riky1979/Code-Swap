import {
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  Clock3,
  CreditCard,
  ExternalLink,
  FileText,
  KeyRound,
  LifeBuoy,
  PackageCheck,
  ReceiptText,
  Star,
  ShieldCheck,
  TerminalSquare,
} from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MarkdownContent } from "@/components/MarkdownContent";
import { SellerInquiryForm } from "@/components/SellerInquiryForm";
import {
  getListingReviews,
  getListingReviewSummary,
} from "@/lib/listing-review-queries";
import { getListing, getListingStaticParams } from "@/lib/listing-queries";
import { buildSellerContactHref, getSellerContactEmail } from "@/lib/seller-contact";

type ListingPageProps = {
  params: Promise<{
    id: string;
  }>;
};

const priceFormatter = new Intl.NumberFormat("ko-KR");
const ratingFormatter = new Intl.NumberFormat("ko-KR", {
  maximumFractionDigits: 1,
  minimumFractionDigits: 1,
});
const dateFormatter = new Intl.DateTimeFormat("ko-KR", {
  dateStyle: "medium",
});

export const revalidate = 60;

export async function generateStaticParams() {
  return getListingStaticParams();
}

export async function generateMetadata({ params }: ListingPageProps) {
  const { id } = await params;
  const listing = await getListing(id);

  if (!listing) {
    return {
      title: "상품을 찾을 수 없습니다 | CodeSwap",
    };
  }

  return {
    title: `${listing.title} | CodeSwap`,
    description: listing.summary,
  };
}

export default async function ListingPage({ params }: ListingPageProps) {
  const { id } = await params;
  const listing = await getListing(id);

  if (!listing) {
    notFound();
  }

  const reviews = await getListingReviews(listing.id, listing.databaseId);
  const reviewSummary = getListingReviewSummary(reviews);

  return (
    <main className="listing-detail-shell">
      <header className="detail-nav">
        <Link className="back-link" href="/">
          <ArrowLeft size={18} />
          마켓으로 돌아가기
        </Link>
        <Link className="brand compact" href="/">
          <span className="brand-mark">CS</span>
          <span>CodeSwap</span>
        </Link>
      </header>

      <section className="listing-hero">
        <div className="hero-copy">
          <p className="listing-type">{listing.type}</p>
          <h1>{listing.title}</h1>
          <p>{listing.description}</p>
          <div className="tag-row">
            {listing.tags.map((tag) => (
              <span key={tag}>{tag}</span>
            ))}
          </div>
        </div>

        <aside className="purchase-panel" aria-label="구매 요약">
          <div>
            <p className="eyebrow">PRICE</p>
            <strong className="detail-price">
              {priceFormatter.format(listing.priceKrw)}원
            </strong>
          </div>
          <dl className="purchase-metrics">
            <div>
              <dt>Launch Pack</dt>
              <dd>{listing.launchScore}</dd>
            </div>
            <div>
              <dt>판매자</dt>
              <dd>{listing.seller}</dd>
            </div>
            <div>
              <dt>Demo</dt>
              <dd>{listing.hasDemo ? "있음" : "스크린샷 제공"}</dd>
            </div>
          </dl>
          <Link className="primary-action full-width" href={`/checkout/${listing.id}`}>
            구매하기
            <CreditCard size={18} />
          </Link>
          {listing.demoUrl ? (
            <a className="secondary-action" href={listing.demoUrl}>
              데모 열기
              <ExternalLink size={17} />
            </a>
          ) : (
            <button className="secondary-action" type="button">
              스크린샷 보기
              <ArrowUpRight size={17} />
            </button>
          )}
        </aside>
      </section>

      <section className="detail-signal-grid" aria-label="핵심 판단 정보">
        <article>
          <Clock3 size={20} />
          <p>예상 실행 시간</p>
          <strong>{listing.setupMinutes}분</strong>
        </article>
        <article>
          <ReceiptText size={20} />
          <p>예상 월 유지비</p>
          <strong>{listing.monthlyCost}</strong>
        </article>
        <article>
          <ShieldCheck size={20} />
          <p>난이도</p>
          <strong>{listing.difficulty}</strong>
        </article>
        <article>
          <KeyRound size={20} />
          <p>필요한 API 키</p>
          <strong>{listing.apiKeys}개</strong>
        </article>
      </section>

      <section className="detail-layout">
        <div className="detail-main">
          <section className="detail-section">
            <div className="section-heading">
              <FileText size={20} />
              <h2>상품 설명</h2>
            </div>
            <MarkdownContent markdown={listing.descriptionMarkdown} />
          </section>

          <section className="detail-section">
            <div className="section-heading">
              <PackageCheck size={20} />
              <h2>포함 자료</h2>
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

          <section className="detail-section">
            <div className="section-heading">
              <TerminalSquare size={20} />
              <h2>로컬 실행 명령어</h2>
            </div>
            <div className="command-list">
              {listing.setupCommands.map((command) => (
                <code key={command}>{command}</code>
              ))}
            </div>
          </section>

          <section className="detail-section">
            <div className="section-heading">
              <KeyRound size={20} />
              <h2>Environment Variable Preview</h2>
            </div>
            <div className="env-list">
              {listing.envVars.map((envVar) => (
                <div className="env-item" key={envVar.name}>
                  <code>{envVar.name}</code>
                  <span>{envVar.purpose}</span>
                </div>
              ))}
            </div>
          </section>

          <section className="detail-section">
            <div className="section-heading">
              <Star size={20} />
              <h2>구매자 리뷰</h2>
            </div>
            <dl className="review-meta">
              <div>
                <dt>평점</dt>
                <dd>
                  {reviewSummary.count > 0
                    ? `${ratingFormatter.format(reviewSummary.averageRating)}/5`
                    : "아직 없음"}
                </dd>
              </div>
              <div>
                <dt>리뷰</dt>
                <dd>{reviewSummary.count}개</dd>
              </div>
              <div>
                <dt>실행 성공</dt>
                <dd>{reviewSummary.setupSuccessCount}건</dd>
              </div>
            </dl>
            {reviews.length > 0 ? (
              <div className="buyer-review-list">
                {reviews.map((review) => (
                  <article key={review.id}>
                    <div>
                      <strong>{review.title}</strong>
                      <span>{ratingFormatter.format(review.rating)}/5</span>
                    </div>
                    <p>{review.body}</p>
                    <div className="review-check-grid">
                      <span className="review-check ok">{review.buyerName}</span>
                      {review.isVerifiedPurchase ? (
                        <span className="review-check ok">검증된 구매</span>
                      ) : null}
                      <span className={review.setupSuccess ? "review-check ok" : "review-check pending"}>
                        실행 {review.setupSuccess ? "성공" : "확인 중"}
                      </span>
                      <span className="review-check pending">
                        {dateFormatter.format(new Date(review.createdAt))}
                      </span>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <p className="admin-empty">
                아직 공개된 구매자 리뷰가 없습니다. 구매 후 실행 경험이 쌓이면 이
                영역에 표시됩니다.
              </p>
            )}
          </section>
        </div>

        <aside className="policy-panel">
          <section>
            <h2>외부 서비스</h2>
            <div className="service-list">
              {listing.externalServices.map((service) => (
                <span key={service}>{service}</span>
              ))}
            </div>
          </section>

          <section>
            <h2>구매 권리</h2>
            <p>{listing.licenseSummary}</p>
            <Link className="policy-text-link" href="/license">
              표준 라이선스 보기
            </Link>
          </section>

          <section>
            <h2>환불 정책</h2>
            <p>{listing.refundPolicy}</p>
            <Link className="policy-text-link" href="/refund-policy">
              환불 정책 보기
            </Link>
          </section>

          <section>
            <div className="section-heading">
              <LifeBuoy size={20} />
              <h2>판매자 문의</h2>
            </div>
            <p>
              구매 전 확인이 필요한 내용은 CodeSwap 지원 이메일로 전달하면 판매자
              컨텍스트와 함께 회신을 이어갑니다.
            </p>
            <a
              className="secondary-action"
              href={buildSellerContactHref({
                listingTitle: listing.title,
                sellerName: listing.seller,
              })}
            >
              판매자에게 문의
              <ExternalLink size={17} />
            </a>
            <p className="payment-note">수신: {getSellerContactEmail()}</p>
            <SellerInquiryForm
              listingId={listing.databaseId ?? listing.id}
              listingTitle={listing.title}
              sellerName={listing.seller}
            />
          </section>
        </aside>
      </section>
    </main>
  );
}
