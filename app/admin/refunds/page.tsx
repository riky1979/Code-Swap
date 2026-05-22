import {
  AlertTriangle,
  ArrowLeft,
  Banknote,
  Clock3,
  History,
  LifeBuoy,
  ReceiptText,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import Link from "next/link";
import { ListStateSummary } from "@/components/ListStateSummary";
import { PaginationNav } from "@/components/PaginationNav";
import { AdminRefundActions } from "./AdminRefundActions";
import { EvidenceDownloadButton } from "./EvidenceDownloadButton";
import { requireAdminAccess } from "@/lib/auth/server";
import {
  AdminRefundRequest,
  AdminRefundSortOrder,
  AdminRefundStatusFilter,
  getAdminRefundRequests,
  getAdminRefundSummary,
} from "@/lib/admin-refund-queries";
import { getRefundOperationalSla, type OperationalSlaStatus } from "@/lib/operations-sla";
import { paginateItems, parsePageNumber } from "@/lib/pagination";
import { buildHref } from "@/lib/url-query";

type AdminRefundsPageProps = {
  searchParams: Promise<{
    page?: string;
    q?: string;
    sort?: string;
    status?: string;
  }>;
};

export const metadata = {
  title: "환불 요청 검토 | CodeSwap",
  description: "CodeSwap 환불 요청 운영자 검토 화면",
};

export const dynamic = "force-dynamic";

const priceFormatter = new Intl.NumberFormat("ko-KR");
const dateFormatter = new Intl.DateTimeFormat("ko-KR", {
  dateStyle: "medium",
  timeStyle: "short",
});
const pageSize = 10;

const statusFilters = [
  ["ALL", "전체"],
  ["REQUESTED", "요청"],
  ["REVIEWING", "검토 중"],
] satisfies [AdminRefundStatusFilter, string][];

const sortOptions = [
  ["oldest", "오래된 요청순"],
  ["newest", "최신 요청순"],
  ["amount", "금액 높은순"],
] satisfies [AdminRefundSortOrder, string][];

const refundStatusLabel: Record<AdminRefundRequest["status"], string> = {
  REQUESTED: "요청",
  REVIEWING: "검토 중",
  APPROVED: "승인",
  REJECTED: "반려",
  REFUNDED: "환불 완료",
};

export default async function AdminRefundsPage({ searchParams }: AdminRefundsPageProps) {
  const { page, q, sort, status } = await searchParams;
  const pageNumber = parsePageNumber(page);
  const statusFilter = parseStatusFilter(status);
  const searchQuery = normalizeSearchQuery(q);
  const sortOrder = parseSortOrder(sort);
  await requireAdminAccess("/admin/refunds");
  const refunds = await getAdminRefundRequests({
    statusFilter,
    searchQuery,
    sortOrder,
  });
  const now = new Date();
  const summary = getAdminRefundSummary(refunds, now);
  const refundPage = paginateItems(refunds, pageNumber, pageSize);
  const hasActiveFilters = statusFilter !== "ALL" || searchQuery.length > 0;
  const activeListFilters = [
    statusFilter !== "ALL" ? `상태: ${getStatusLabel(statusFilter)}` : null,
    searchQuery ? `검색: ${searchQuery}` : null,
    sortOrder !== "oldest" ? `정렬: ${getSortLabel(sortOrder)}` : null,
  ].filter((label): label is string => Boolean(label));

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
        <p className="eyebrow">REFUND REVIEW</p>
        <h1>환불 요청 검토</h1>
        <p>구매자가 제출한 실행 불가, 설명 불일치, 파일 누락 요청을 확인합니다.</p>
      </section>

      <section className="admin-stats" aria-label="Refund summary">
        <article>
          <LifeBuoy size={20} />
          <p>요청</p>
          <strong>{summary.requestedCount}건</strong>
        </article>
        <article>
          <Clock3 size={20} />
          <p>검토 중</p>
          <strong>{summary.reviewingCount}건</strong>
        </article>
        <article>
          <Banknote size={20} />
          <p>대상 금액</p>
          <strong>{priceFormatter.format(summary.totalAmountKrw)}원</strong>
        </article>
        <article>
          <AlertTriangle size={20} />
          <p>SLA 초과</p>
          <strong>{summary.slaOverdueCount}건</strong>
        </article>
      </section>

      <nav className="status-filter" aria-label="Refund status filter">
        {statusFilters.map(([value, label]) => (
          <Link
            className={statusFilter === value ? "chip selected" : "chip"}
            href={getRefundsHref(value, searchQuery, sortOrder)}
            key={value}
          >
            {label}
          </Link>
        ))}
      </nav>

      <form className="list-controls" action="/admin/refunds">
        {statusFilter !== "ALL" ? <input name="status" type="hidden" value={statusFilter} /> : null}
        <label className="search-box">
          <Search size={18} />
          <input
            defaultValue={searchQuery}
            name="q"
            placeholder="상품, 구매자, 판매자, 주문 ID 검색"
            type="search"
          />
        </label>
        <label className="sort-box">
          <SlidersHorizontal size={18} />
          <select aria-label="환불 요청 정렬" defaultValue={sortOrder} name="sort">
            {sortOptions.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <button className="secondary-action compact-action" type="submit">
          적용
        </button>
        {hasActiveFilters || sortOrder !== "oldest" ? (
          <Link
            className="secondary-action compact-action"
            href={getRefundsHref(statusFilter, "", "oldest")}
          >
            초기화
          </Link>
        ) : null}
      </form>

      <ListStateSummary activeFilters={activeListFilters} page={refundPage} />

      <section className="review-queue">
        {refundPage.items.map((refund) => {
          const sla = getRefundOperationalSla(refund.status, refund.requestedAt, now);

          return (
            <article className="review-card" key={refund.id}>
              <div className="review-card-main">
                <div>
                  <p className="listing-type">{refund.status}</p>
                  <h2>{refund.listingTitle}</h2>
                  <p>{refund.description}</p>
                </div>
                <dl className="review-meta">
                  <div>
                    <dt>구매자</dt>
                    <dd>{refund.buyerName}</dd>
                  </div>
                  <div>
                    <dt>판매자</dt>
                    <dd>{refund.sellerName}</dd>
                  </div>
                  <div>
                    <dt>요청일</dt>
                    <dd>{dateFormatter.format(new Date(refund.requestedAt))}</dd>
                  </div>
                  <div>
                    <dt>상태 변경 이력</dt>
                    <dd>접수 → {refundStatusLabel[refund.status]}</dd>
                  </div>
                  <div>
                    <dt>SLA 기준</dt>
                    <dd>
                      {sla.label} {sla.elapsedBusinessDays}/{sla.targetBusinessDays}영업일
                    </dd>
                  </div>
                  <div>
                    <dt>운영자 메모</dt>
                    <dd>{refund.adminNote ?? "미작성"}</dd>
                  </div>
                </dl>
                <div className="review-check-grid">
                  <span className="review-check missing">{refund.reasonCode}</span>
                  <span className="review-check ok">
                    {priceFormatter.format(refund.amountKrw)}원
                  </span>
                  <span className="review-check ok">주문 {refund.orderId}</span>
                  <span
                    className={refund.evidenceAsset ? "review-check ok" : "review-check missing"}
                  >
                    증빙 {refund.evidenceAsset ? "첨부" : "없음"}
                  </span>
                  <span className={slaClassName(sla)}>
                    {sla.isOverdue ? "SLA 초과" : sla.isDueSoon ? "SLA 임박" : "SLA 정상"}
                  </span>
                </div>
              </div>

              <aside className="review-side">
                <div className="review-score">
                  <ReceiptText size={20} />
                  <span>환불 요청</span>
                  <strong>{refundStatusLabel[refund.status]}</strong>
                </div>
                <div className="review-score">
                  <History size={20} />
                  <span>{sla.label}</span>
                  <strong>{sla.elapsedBusinessDays}/{sla.targetBusinessDays}영업일</strong>
                </div>
                {refund.listingSlug ? (
                  <Link className="secondary-action" href={`/listings/${refund.listingSlug}`}>
                    상품 상세 보기
                  </Link>
                ) : null}
                {refund.evidenceAsset ? (
                  <div className="review-score">
                    <ReceiptText size={20} />
                    <span>증빙 파일</span>
                    <strong>{refund.evidenceAsset.fileName}</strong>
                    <EvidenceDownloadButton assetId={refund.evidenceAsset.id} />
                  </div>
                ) : null}
                <AdminRefundActions
                  currentStatus={refund.status}
                  initialAdminNote={refund.adminNote ?? ""}
                  refundRequestId={refund.id}
                />
              </aside>
            </article>
          );
        })}
        <PaginationNav
          ariaLabel="환불 요청 페이지"
          getHref={(targetPage) =>
            getRefundsHref(statusFilter, searchQuery, sortOrder, targetPage)}
          page={refundPage}
        />
        {refunds.length === 0 ? (
          <section className="admin-panel">
            <div className="section-heading">
              <LifeBuoy size={20} />
              <h2>{hasActiveFilters ? "조건에 맞는 환불 요청이 없습니다" : "환불 요청이 없습니다"}</h2>
            </div>
            <p className="admin-empty">
              {hasActiveFilters
                ? "검색어 또는 상태 필터를 조정하면 다른 요청을 확인할 수 있습니다."
                : "새 환불 요청이 들어오면 이 화면에 표시됩니다."}
            </p>
          </section>
        ) : null}
      </section>
    </main>
  );
}

function parseStatusFilter(status?: string): AdminRefundStatusFilter {
  return status === "REQUESTED" || status === "REVIEWING" ? status : "ALL";
}

function parseSortOrder(sort?: string): AdminRefundSortOrder {
  return sort === "newest" || sort === "amount" ? sort : "oldest";
}

function normalizeSearchQuery(query?: string) {
  return query?.trim() ?? "";
}

function getStatusLabel(statusFilter: AdminRefundStatusFilter) {
  return statusFilters.find(([value]) => value === statusFilter)?.[1] ?? "전체";
}

function getSortLabel(sortOrder: AdminRefundSortOrder) {
  return sortOptions.find(([value]) => value === sortOrder)?.[1] ?? "오래된 요청순";
}

function getRefundsHref(
  statusFilter: AdminRefundStatusFilter,
  searchQuery: string,
  sortOrder: AdminRefundSortOrder,
  page = 1,
) {
  return buildHref("/admin/refunds", {
    status: statusFilter !== "ALL" ? statusFilter : undefined,
    q: searchQuery,
    sort: sortOrder !== "oldest" ? sortOrder : undefined,
    page: page > 1 ? page : undefined,
  });
}

function slaClassName(sla: OperationalSlaStatus) {
  if (sla.isOverdue) {
    return "review-check missing";
  }

  if (sla.isDueSoon) {
    return "review-check pending";
  }

  return "review-check ok";
}
