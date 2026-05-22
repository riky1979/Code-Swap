import {
  ArrowLeft,
  ArrowUpRight,
  CircleDollarSign,
  ClipboardCheck,
  Clock3,
  ListChecks,
  PackageCheck,
  PlusCircle,
} from "lucide-react";
import Link from "next/link";
import { ListStateSummary } from "@/components/ListStateSummary";
import { PaginationNav } from "@/components/PaginationNav";
import { CreateRevisionButton } from "./CreateRevisionButton";
import { requireSellerAccess } from "@/lib/auth/server";
import { paginateItems, parsePageNumber } from "@/lib/pagination";
import {
  getSellerListings,
  getSellerListingSummary,
  SellerListing,
} from "@/lib/seller-listing-queries";
import { buildHref } from "@/lib/url-query";

export const metadata = {
  title: "내 상품 관리 | CodeSwap",
  description: "CodeSwap 판매자 상품 관리 화면",
};

type SellerDashboardPageProps = {
  searchParams: Promise<{
    page?: string;
  }>;
};

const priceFormatter = new Intl.NumberFormat("ko-KR");
const dateFormatter = new Intl.DateTimeFormat("ko-KR", {
  dateStyle: "medium",
  timeStyle: "short",
});
const pageSize = 2;

const statusLabel: Record<SellerListing["status"], string> = {
  DRAFT: "초안",
  PENDING: "검토 중",
  NEEDS_CHANGES: "보완 필요",
  ACTIVE: "판매 중",
  PAUSED: "일시 중지",
  ARCHIVED: "보관됨",
};

export default async function SellerDashboardPage({ searchParams }: SellerDashboardPageProps) {
  const { page } = await searchParams;
  const pageNumber = parsePageNumber(page);
  const seller = await requireSellerAccess("/seller");
  const listings = await getSellerListings(seller.id);
  const summary = getSellerListingSummary(listings);
  const listingPage = paginateItems(listings, pageNumber, pageSize);

  return (
    <main className="admin-shell">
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

      <section className="admin-heading">
        <p className="eyebrow">SELLER DASHBOARD</p>
        <h1>내 상품 관리</h1>
        <p>등록한 Launch Pack의 상태, 검토 진행, 판매 요약, 보완 필요 항목을 확인합니다.</p>
      </section>

      <section className="admin-stats" aria-label="Seller summary">
        <article>
          <PackageCheck size={20} />
          <p>등록 상품</p>
          <strong>{summary.totalCount}개</strong>
        </article>
        <article>
          <ListChecks size={20} />
          <p>검토/보완</p>
          <strong>{summary.reviewCount}개</strong>
        </article>
        <article>
          <CircleDollarSign size={20} />
          <p>판매 금액</p>
          <strong>{priceFormatter.format(summary.totalRevenueKrw)}원</strong>
        </article>
      </section>

      <section className="seller-dashboard-actions">
        <Link className="primary-action" href="/sell">
          새 상품 등록
          <PlusCircle size={18} />
        </Link>
        <Link className="secondary-action compact-action" href="/seller/apply">
          판매자 신청 안내
          <ClipboardCheck size={17} />
        </Link>
        <Link className="secondary-action compact-action" href="/admin/reviews">
          검토 큐 확인
          <ArrowUpRight size={17} />
        </Link>
        <Link className="secondary-action compact-action" href="/seller/sales">
          판매 내역 보기
          <ArrowUpRight size={17} />
        </Link>
        <Link className="secondary-action compact-action" href="/seller/inquiries">
          문의 내역 보기
          <ArrowUpRight size={17} />
        </Link>
      </section>

      <ListStateSummary page={listingPage} />

      <section className="seller-listing-list">
        {listingPage.items.map((listing) => (
          <article className="seller-listing-card" key={listing.id}>
            <div className="seller-listing-main">
              <div>
                <p className="listing-type">{statusLabel[listing.status]}</p>
                <h2>{listing.title}</h2>
                <p>{listing.shortDescription}</p>
              </div>
              <dl className="review-meta">
                <div>
                  <dt>가격</dt>
                  <dd>{priceFormatter.format(listing.priceKrw)}원</dd>
                </div>
                <div>
                  <dt>판매</dt>
                  <dd>{listing.orderCount}건</dd>
                </div>
                <div>
                  <dt>수정일</dt>
                  <dd>{dateFormatter.format(new Date(listing.updatedAt))}</dd>
                </div>
              </dl>
              <div className="review-check-grid">
                <span className={statusClassName(listing.status)}>
                  {listing.status}
                </span>
                <span className="review-check ok">
                  Launch Pack {listing.launchPackScore}/8
                </span>
                <span className="review-check ok">
                  매출 {priceFormatter.format(listing.revenueKrw)}원
                </span>
              </div>
            </div>

            <aside className="review-side">
              <div className="review-score">
                <Clock3 size={20} />
                <span>제출일</span>
                <strong>
                  {listing.submittedAt
                    ? dateFormatter.format(new Date(listing.submittedAt))
                    : "미제출"}
                </strong>
              </div>
              <div className="seller-missing-panel">
                <span>보완 필요</span>
                {listing.missingChecks.length > 0 ? (
                  <div className="review-check-grid">
                    {listing.missingChecks.slice(0, 4).map((check) => (
                      <span className="review-check missing" key={check}>
                        {check}
                      </span>
                    ))}
                  </div>
                ) : (
                  <strong>없음</strong>
                )}
              </div>
              {listing.revisionSourceTitle ? (
                <div className="seller-revision-panel">
                  <span>원본 상품</span>
                  <strong>{listing.revisionSourceTitle}</strong>
                  <p>이 상품은 활성 상품에서 만든 개정본입니다.</p>
                </div>
              ) : null}
              {listing.revisions.length > 0 ? (
                <div className="seller-revision-panel">
                  <span>개정 이력</span>
                  <ul>
                    {listing.revisions.slice(0, 3).map((revision) => (
                      <li key={revision.id}>
                        <div>
                          <strong>{revision.title}</strong>
                          <small>
                            {revision.submittedAt
                              ? `제출 ${dateFormatter.format(new Date(revision.submittedAt))}`
                              : `수정 ${dateFormatter.format(new Date(revision.updatedAt))}`}
                          </small>
                        </div>
                        <span className={statusClassName(revision.status)}>
                          {statusLabel[revision.status]}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
              <Link className="secondary-action" href={`/seller/listings/${listing.id}`}>
                내 상품 상세
                <ArrowUpRight size={17} />
              </Link>
              {listing.status === "ACTIVE" ? (
                <>
                  <Link className="secondary-action" href={`/listings/${listing.slug}`}>
                    공개 페이지 보기
                    <ArrowUpRight size={17} />
                  </Link>
                  <p className="payment-note">
                    판매 중 상품은 직접 수정하지 않습니다. 개정 초안 흐름에서 별도
                    검토 후 교체합니다.
                  </p>
                  <CreateRevisionButton listingId={listing.id} />
                </>
              ) : canEditListing(listing.status) ? (
                <Link className="secondary-action" href={`/sell?listingId=${listing.id}`}>
                  수정 계속하기
                  <ArrowUpRight size={17} />
                </Link>
              ) : (
                <p className="payment-note">검토 중에는 운영자 판정을 기다려야 합니다.</p>
              )}
            </aside>
          </article>
        ))}
        <PaginationNav
          ariaLabel="판매자 상품 페이지"
          getHref={getSellerHref}
          page={listingPage}
        />
        {listings.length === 0 ? (
          <section className="admin-panel">
            <div className="section-heading">
              <PackageCheck size={20} />
              <h2>등록한 상품이 없습니다</h2>
            </div>
            <p className="admin-empty">첫 Launch Pack 초안을 작성해 검토를 요청하세요.</p>
            <Link className="primary-action compact-action" href="/sell">
              판매 등록 시작
              <PlusCircle size={17} />
            </Link>
            <Link className="secondary-action compact-action" href="/seller/apply">
              신청 기준 보기
              <ClipboardCheck size={17} />
            </Link>
          </section>
        ) : null}
      </section>
    </main>
  );
}

function statusClassName(status: SellerListing["status"]) {
  if (status === "ACTIVE") {
    return "review-check ok";
  }

  if (status === "NEEDS_CHANGES" || status === "ARCHIVED") {
    return "review-check missing";
  }

  return "review-check pending";
}

function canEditListing(status: SellerListing["status"]) {
  return status === "DRAFT" || status === "NEEDS_CHANGES";
}

function getSellerHref(page: number) {
  return buildHref("/seller", {
    page: page > 1 ? page : undefined,
  });
}
