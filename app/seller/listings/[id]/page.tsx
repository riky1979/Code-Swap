import {
  ArrowLeft,
  ArrowUpRight,
  CircleDollarSign,
  Clock3,
  FileText,
  ListChecks,
  MessageCircle,
  PackageCheck,
} from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CreateRevisionButton } from "../../CreateRevisionButton";
import { requireSellerAccess } from "@/lib/auth/server";
import {
  getSellerListing,
  SellerListing,
} from "@/lib/seller-listing-queries";
import { getSellerContactEmail } from "@/lib/seller-contact";

export const metadata = {
  title: "내 상품 상세 | CodeSwap",
  description: "CodeSwap 판매자 상품 상세 화면",
};

type SellerListingDetailPageProps = {
  params: Promise<{
    id: string;
  }>;
};

const priceFormatter = new Intl.NumberFormat("ko-KR");
const dateFormatter = new Intl.DateTimeFormat("ko-KR", {
  dateStyle: "medium",
  timeStyle: "short",
});

const statusLabel: Record<SellerListing["status"], string> = {
  DRAFT: "초안",
  PENDING: "검토 중",
  NEEDS_CHANGES: "보완 필요",
  ACTIVE: "판매 중",
  PAUSED: "일시 중지",
  ARCHIVED: "보관됨",
};

const typeLabel: Record<SellerListing["type"], string> = {
  CODE_PACK: "Code Pack",
  MVP_PACK: "MVP Pack",
};

export default async function SellerListingDetailPage({
  params,
}: SellerListingDetailPageProps) {
  const { id } = await params;
  const seller = await requireSellerAccess(`/seller/listings/${id}`);
  const listing = await getSellerListing(id, seller.id);

  if (!listing) {
    notFound();
  }

  return (
    <main className="admin-shell">
      <header className="detail-nav">
        <Link className="back-link" href="/seller">
          <ArrowLeft size={18} />
          내 상품 관리로 돌아가기
        </Link>
        <Link className="brand compact" href="/">
          <span className="brand-mark">CS</span>
          <span>CodeSwap</span>
        </Link>
      </header>

      <section className="admin-heading">
        <p className="eyebrow">SELLER LISTING DETAIL</p>
        <h1>{listing.title}</h1>
        <p>{listing.shortDescription}</p>
      </section>

      <section className="admin-stats" aria-label="Seller listing summary">
        <article>
          <PackageCheck size={20} />
          <p>공개 상태</p>
          <strong>{statusLabel[listing.status]}</strong>
        </article>
        <article>
          <ListChecks size={20} />
          <p>Launch Pack</p>
          <strong>{listing.launchPackScore}/8</strong>
        </article>
        <article>
          <CircleDollarSign size={20} />
          <p>판매 금액</p>
          <strong>{priceFormatter.format(listing.revenueKrw)}원</strong>
        </article>
      </section>

      <section className="detail-layout">
        <div className="detail-main">
          <section className="detail-section">
            <div className="section-heading">
              <FileText size={20} />
              <h2>상품 상세 미리보기</h2>
            </div>
            <p>{listing.shortDescription}</p>
            <dl className="review-meta seller-detail-meta">
              <div>
                <dt>유형</dt>
                <dd>{typeLabel[listing.type]}</dd>
              </div>
              <div>
                <dt>가격</dt>
                <dd>{priceFormatter.format(listing.priceKrw)}원</dd>
              </div>
              <div>
                <dt>공개 Slug</dt>
                <dd>{listing.slug}</dd>
              </div>
              <div>
                <dt>생성일</dt>
                <dd>{dateFormatter.format(new Date(listing.createdAt))}</dd>
              </div>
              <div>
                <dt>수정일</dt>
                <dd>{dateFormatter.format(new Date(listing.updatedAt))}</dd>
              </div>
              <div>
                <dt>제출일</dt>
                <dd>
                  {listing.submittedAt
                    ? dateFormatter.format(new Date(listing.submittedAt))
                    : "미제출"}
                </dd>
              </div>
            </dl>
          </section>

          <section className="detail-section">
            <div className="section-heading">
              <ListChecks size={20} />
              <h2>보완 필요 항목</h2>
            </div>
            {listing.missingChecks.length > 0 ? (
              <div className="review-check-grid">
                {listing.missingChecks.map((check) => (
                  <span className="review-check missing" key={check}>
                    {check}
                  </span>
                ))}
              </div>
            ) : (
              <p className="admin-empty">현재 Launch Pack 보완 필요 항목이 없습니다.</p>
            )}
          </section>

          <section className="detail-section">
            <div className="section-heading">
              <CircleDollarSign size={20} />
              <h2>판매 내역 요약</h2>
            </div>
            <dl className="review-meta">
              <div>
                <dt>판매 수</dt>
                <dd>{listing.orderCount}건</dd>
              </div>
              <div>
                <dt>판매 금액</dt>
                <dd>{priceFormatter.format(listing.revenueKrw)}원</dd>
              </div>
              <div>
                <dt>평균 판매가</dt>
                <dd>{priceFormatter.format(getAverageOrderAmount(listing))}원</dd>
              </div>
            </dl>
          </section>

          <section className="detail-section">
            <div className="section-heading">
              <MessageCircle size={20} />
              <h2>최근 구매자 문의</h2>
            </div>
            <p className="payment-note">
              아직 연결된 구매자 문의가 없습니다. MVP에서는 구매자 문의가 이메일
              채널({getSellerContactEmail()})로 접수되며, 판매자는 등록 계정
              이메일에서 답변을 이어갑니다.
            </p>
          </section>
        </div>

        <aside className="policy-panel">
          <section>
            <h2>운영 상태</h2>
            <div className="seller-detail-status">
              <span className={statusClassName(listing.status)}>
                {statusLabel[listing.status]}
              </span>
              <p>
                {listing.status === "ACTIVE"
                  ? "구매자에게 공개되어 결제할 수 있는 상태입니다."
                  : "상태 변경은 검토 또는 수정 흐름을 거쳐 반영됩니다."}
              </p>
            </div>
          </section>

          <section>
            <h2>주요 행동</h2>
            <div className="review-actions">
              <Link className="secondary-action" href="/seller/sales">
                판매 내역 보기
                <ArrowUpRight size={17} />
              </Link>
              {listing.status === "ACTIVE" ? (
                <>
                  <Link className="secondary-action" href={`/listings/${listing.slug}`}>
                    공개 페이지 보기
                    <ArrowUpRight size={17} />
                  </Link>
                  <CreateRevisionButton listingId={listing.id} />
                </>
              ) : canEditListing(listing.status) ? (
                <Link className="secondary-action" href={`/sell?listingId=${listing.id}`}>
                  상품 수정
                  <ArrowUpRight size={17} />
                </Link>
              ) : (
                <p className="payment-note">검토 중에는 운영자 판정을 기다려야 합니다.</p>
              )}
            </div>
          </section>

          <section>
            <h2>개정 이력</h2>
            {listing.revisionSourceTitle ? (
              <p>원본 상품: {listing.revisionSourceTitle}</p>
            ) : null}
            {listing.revisions.length > 0 ? (
              <ul className="seller-revision-list">
                {listing.revisions.map((revision) => (
                  <li key={revision.id}>
                    <div>
                      <strong>{revision.title}</strong>
                      <span>{statusLabel[revision.status]}</span>
                    </div>
                    <small>
                      <Clock3 size={14} />
                      {revision.submittedAt
                        ? dateFormatter.format(new Date(revision.submittedAt))
                        : dateFormatter.format(new Date(revision.updatedAt))}
                    </small>
                  </li>
                ))}
              </ul>
            ) : (
              <p>아직 연결된 개정본이 없습니다.</p>
            )}
          </section>
        </aside>
      </section>
    </main>
  );
}

function getAverageOrderAmount(listing: SellerListing) {
  if (listing.orderCount === 0) {
    return 0;
  }

  return Math.round(listing.revenueKrw / listing.orderCount);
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
