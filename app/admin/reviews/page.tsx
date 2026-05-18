import {
  ArrowLeft,
  CheckCircle2,
  FileArchive,
  ListChecks,
  PackageSearch,
  Star,
} from "lucide-react";
import Link from "next/link";
import { ListStateSummary } from "@/components/ListStateSummary";
import { PaginationNav } from "@/components/PaginationNav";
import { AdminBuyerReviewActions } from "./AdminBuyerReviewActions";
import { AdminReviewActions } from "./AdminReviewActions";
import { requireAdminAccess } from "@/lib/auth/server";
import {
  getAdminBuyerReviewSummary,
  getAdminBuyerReviews,
  getAdminReviewListings,
} from "@/lib/admin-review-queries";
import { paginateItems, parsePageNumber } from "@/lib/pagination";
import { buildHref } from "@/lib/url-query";

export const metadata = {
  title: "상품 검토 | CodeSwap",
  description: "CodeSwap 상품 검토 큐",
};

export const dynamic = "force-dynamic";

type AdminReviewsPageProps = {
  searchParams: Promise<{
    page?: string;
  }>;
};

const priceFormatter = new Intl.NumberFormat("ko-KR");
const dateFormatter = new Intl.DateTimeFormat("ko-KR", {
  dateStyle: "medium",
  timeStyle: "short",
});
const ratingFormatter = new Intl.NumberFormat("ko-KR", {
  maximumFractionDigits: 1,
  minimumFractionDigits: 1,
});
const pageSize = 5;

export default async function AdminReviewsPage({ searchParams }: AdminReviewsPageProps) {
  const { page } = await searchParams;
  const pageNumber = parsePageNumber(page);
  await requireAdminAccess("/admin/reviews");
  const [listings, buyerReviews] = await Promise.all([
    getAdminReviewListings(),
    getAdminBuyerReviews(),
  ]);
  const listingPage = paginateItems(listings, pageNumber, pageSize);
  const buyerReviewSummary = getAdminBuyerReviewSummary(buyerReviews);

  return (
    <main className="admin-shell">
      <header className="detail-nav">
        <Link className="back-link" href="/admin">
          <ArrowLeft size={18} />
          관리자 대시보드
        </Link>
        <Link className="brand compact" href="/">
          <span className="brand-mark">CS</span>
          <span>CodeSwap</span>
        </Link>
      </header>

      <section className="admin-heading">
        <p className="eyebrow">LISTING REVIEW</p>
        <h1>상품 검토</h1>
        <p>Launch Pack 요건, 자료 업로드, 상품 설명을 확인하고 판매 상태를 결정합니다.</p>
      </section>

      <ListStateSummary page={listingPage} />

      <section className="review-queue">
        {listingPage.items.map((listing) => (
          <article className="review-card" key={listing.id}>
            <div className="review-card-main">
              <div>
                <p className="listing-type">{listing.status}</p>
                <h2>{listing.title}</h2>
                <p>{listing.shortDescription}</p>
              </div>
              {listing.revisionOfListingId ? (
                <p className="payment-note">
                  활성 상품 개정본입니다. 승인하면 기존 활성 상품은 `PAUSED`로 전환됩니다.
                </p>
              ) : null}
              <dl className="review-meta">
                <div>
                  <dt>판매자</dt>
                  <dd>{listing.sellerName}</dd>
                </div>
                <div>
                  <dt>가격</dt>
                  <dd>{priceFormatter.format(listing.priceKrw)}원</dd>
                </div>
                <div>
                  <dt>제출일</dt>
                  <dd>{dateFormatter.format(new Date(listing.submittedAt ?? listing.createdAt))}</dd>
                </div>
              </dl>
              <div className="review-check-grid">
                <CheckItem label="README" checked={listing.hasReadme} />
                <CheckItem label=".env.example" checked={listing.hasEnvExample} />
                <CheckItem label="Setup Guide" checked={listing.hasSetupGuide} />
                <CheckItem label="Demo" checked={listing.hasDemo} />
                <CheckItem label="Screenshot" checked={listing.hasScreenshot} />
                <CheckItem label="API list" checked={listing.hasApiList} />
              </div>
            </div>

            <aside className="review-side">
              <div className="review-score">
                <ListChecks size={20} />
                <span>Launch Pack</span>
                <strong>{listing.launchPackScore}/8</strong>
              </div>
              <div className="review-score">
                <FileArchive size={20} />
                <span>자료</span>
                <strong>{listing.assetCount}개</strong>
              </div>
              <Link className="secondary-action" href={`/listings/${listing.slug}`}>
                상품 상세 보기
                <PackageSearch size={17} />
              </Link>
              <AdminReviewActions listingId={listing.id} />
            </aside>
          </article>
        ))}
        <PaginationNav
          ariaLabel="상품 검토 페이지"
          getHref={getReviewsHref}
          page={listingPage}
        />
        {listings.length === 0 ? (
          <section className="admin-panel">
            <div className="section-heading">
              <CheckCircle2 size={20} />
              <h2>검토 대기 상품이 없습니다</h2>
            </div>
            <p className="admin-empty">새 제출이 들어오면 이 화면에 표시됩니다.</p>
          </section>
        ) : null}
      </section>

      <section className="admin-panel" aria-label="구매자 리뷰 관리">
        <div className="section-heading">
          <Star size={20} />
          <h2>구매자 리뷰 관리</h2>
        </div>
        <p>
          최근 리뷰를 확인하고, 부적절하거나 검증이 필요한 리뷰는 공개 상품
          상세에서 숨깁니다. 숨김 리뷰는 row를 보존해 운영 이력을 남깁니다.
        </p>
        <dl className="review-meta">
          <div>
            <dt>최근 리뷰</dt>
            <dd>{buyerReviewSummary.reviewCount}개</dd>
          </div>
          <div>
            <dt>검증된 구매</dt>
            <dd>{buyerReviewSummary.verifiedCount}개</dd>
          </div>
          <div>
            <dt>실행 실패</dt>
            <dd>{buyerReviewSummary.failedSetupCount}개</dd>
          </div>
          <div>
            <dt>숨김</dt>
            <dd>{buyerReviewSummary.hiddenCount}개</dd>
          </div>
        </dl>
        {buyerReviews.length > 0 ? (
          <div className="review-queue">
            {buyerReviews.map((review) => (
              <article className="review-card" key={review.id}>
                <div className="review-card-main">
                  <div>
                    <p className="listing-type">{review.buyerName}</p>
                    <h2>{review.title}</h2>
                    <p>{review.body}</p>
                  </div>
                  <dl className="review-meta">
                    <div>
                      <dt>상품</dt>
                      <dd>{review.listingTitle}</dd>
                    </div>
                    <div>
                      <dt>평점</dt>
                      <dd>{ratingFormatter.format(review.rating)}/5</dd>
                    </div>
                    <div>
                      <dt>작성일</dt>
                      <dd>{dateFormatter.format(new Date(review.createdAt))}</dd>
                    </div>
                  </dl>
                  <div className="review-check-grid">
                    <span className={review.isHidden ? "review-check missing" : "review-check ok"}>
                      {review.isHidden ? "숨김" : "공개"}
                    </span>
                    <span className={review.isVerifiedPurchase ? "review-check ok" : "review-check pending"}>
                      {review.isVerifiedPurchase ? "검증된 구매" : "구매 검증 필요"}
                    </span>
                    <span className={review.setupSuccess ? "review-check ok" : "review-check missing"}>
                      실행 {review.setupSuccess ? "성공" : "실패"}
                    </span>
                  </div>
                  {review.hiddenReason ? (
                    <p className="payment-note">숨김 사유: {review.hiddenReason}</p>
                  ) : null}
                </div>
                <aside className="review-side">
                  {review.listingSlug ? (
                    <Link className="secondary-action" href={`/listings/${review.listingSlug}`}>
                      상품 상세 보기
                      <PackageSearch size={17} />
                    </Link>
                  ) : null}
                  <AdminBuyerReviewActions reviewId={review.id} />
                </aside>
              </article>
            ))}
          </div>
        ) : (
          <p className="admin-empty">최근 구매자 리뷰가 없습니다.</p>
        )}
      </section>
    </main>
  );
}

function CheckItem({ label, checked }: { label: string; checked: boolean }) {
  return (
    <span className={checked ? "review-check ok" : "review-check missing"}>
      {checked ? "OK" : "MISS"} · {label}
    </span>
  );
}

function getReviewsHref(page: number) {
  return buildHref("/admin/reviews", {
    page: page > 1 ? page : undefined,
  });
}
