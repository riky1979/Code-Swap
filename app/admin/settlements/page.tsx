import {
  ArrowLeft,
  Banknote,
  CalendarClock,
  CircleDollarSign,
  Clock3,
  SlidersHorizontal,
} from "lucide-react";
import Link from "next/link";
import { ListStateSummary } from "@/components/ListStateSummary";
import { PaginationNav } from "@/components/PaginationNav";
import {
  AdminSettlementSortOrder,
  AdminSettlementStatusFilter,
  getAdminSettlementItems,
  getAdminSettlementSummary,
} from "@/lib/admin-settlement-queries";
import { requireAdminAccess } from "@/lib/auth/server";
import {
  formatSettlementDateInput,
  getNextManualSettlementDate,
  parseSettlementCutoff,
} from "@/lib/operations-sla";
import { paginateItems, parsePageNumber } from "@/lib/pagination";
import { buildHref } from "@/lib/url-query";

type AdminSettlementsPageProps = {
  searchParams: Promise<{
    cutoff?: string;
    page?: string;
    sort?: string;
    status?: string;
  }>;
};

export const metadata = {
  title: "정산 후보 | CodeSwap",
  description: "CodeSwap 수동 정산 후보 검토 화면",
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
  ["ELIGIBLE", "정산 가능"],
  ["HELD", "보류"],
] satisfies [AdminSettlementStatusFilter, string][];

const sortOptions = [
  ["eligible", "정산 가능일순"],
  ["amount", "지급액 높은순"],
  ["seller", "판매자순"],
] satisfies [AdminSettlementSortOrder, string][];

export default async function AdminSettlementsPage({
  searchParams,
}: AdminSettlementsPageProps) {
  const { cutoff, page, sort, status } = await searchParams;
  const pageNumber = parsePageNumber(page);
  const statusFilter = parseStatusFilter(status);
  const sortOrder = parseSortOrder(sort);
  const cutoffDate = parseSettlementCutoff(cutoff);
  const cutoffInput = formatSettlementDateInput(cutoffDate);
  const nextSettlementDate = getNextManualSettlementDate(cutoffDate);
  await requireAdminAccess("/admin/settlements");

  const settlementItems = await getAdminSettlementItems({
    cutoffDate,
    statusFilter,
    sortOrder,
  });
  const summary = getAdminSettlementSummary(settlementItems);
  const settlementPage = paginateItems(settlementItems, pageNumber, pageSize);
  const activeListFilters = [
    statusFilter !== "ALL" ? `상태: ${getStatusLabel(statusFilter)}` : null,
    sortOrder !== "eligible" ? `정렬: ${getSortLabel(sortOrder)}` : null,
    `컷오프: ${cutoffInput}`,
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
        <p className="eyebrow">SETTLEMENT SUPPORT</p>
        <h1>정산 후보</h1>
        <p>
          월 2회 수동 정산을 위해 D+7 보류가 끝난 DELIVERED 주문과 보류 사유를 확인합니다.
        </p>
      </section>

      <section className="admin-stats" aria-label="Settlement summary">
        <article>
          <CircleDollarSign size={20} />
          <p>정산 가능</p>
          <strong>{summary.eligibleCount}건</strong>
        </article>
        <article>
          <Clock3 size={20} />
          <p>보류</p>
          <strong>{summary.heldCount}건</strong>
        </article>
        <article>
          <Banknote size={20} />
          <p>지급 예정액</p>
          <strong>{priceFormatter.format(summary.totalPayoutAmountKrw)}원</strong>
        </article>
        <article>
          <CalendarClock size={20} />
          <p>다음 정산일</p>
          <strong>{formatSettlementDateInput(nextSettlementDate)}</strong>
        </article>
      </section>

      <section className="admin-panel">
        <div className="section-heading">
          <CalendarClock size={20} />
          <h2>수동 정산 기준</h2>
        </div>
        <p className="admin-empty">
          정산 가능 조건은 `DELIVERED`, 자료 접근 부여 후 D+7 경과, 열린 환불 요청 없음입니다.
          플랫폼 수수료는 유료 베타 첫 3개월 0원으로 계산하며 PG 수수료는 플랫폼 부담 메모로만 남깁니다.
        </p>
      </section>

      <nav className="status-filter" aria-label="정산 상태 필터">
        {statusFilters.map(([value, label]) => (
          <Link
            className={statusFilter === value ? "chip selected" : "chip"}
            href={getSettlementsHref(value, sortOrder, cutoffInput)}
            key={value}
          >
            {label}
          </Link>
        ))}
      </nav>

      <form className="list-controls" action="/admin/settlements">
        {statusFilter !== "ALL" ? <input name="status" type="hidden" value={statusFilter} /> : null}
        <label className="sort-box">
          <CalendarClock size={18} />
          <input aria-label="정산 컷오프" defaultValue={cutoffInput} name="cutoff" type="date" />
        </label>
        <label className="sort-box">
          <SlidersHorizontal size={18} />
          <select aria-label="정산 후보 정렬" defaultValue={sortOrder} name="sort">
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
      </form>

      <ListStateSummary activeFilters={activeListFilters} page={settlementPage} />

      <section className="review-queue">
        {settlementPage.items.map((item) => (
          <article className="review-card" key={item.orderId}>
            <div className="review-card-main">
              <div>
                <p className="listing-type">{item.payoutStatus}</p>
                <h2>{item.listingTitle}</h2>
                <p>{item.sellerName} · {item.sellerEmail}</p>
              </div>
              <dl className="review-meta">
                <div>
                  <dt>주문 ID</dt>
                  <dd>{item.providerOrderId}</dd>
                </div>
                <div>
                  <dt>결제일</dt>
                  <dd>{formatNullableDate(item.paidAt)}</dd>
                </div>
                <div>
                  <dt>자료 제공일</dt>
                  <dd>{formatNullableDate(item.deliveredAt)}</dd>
                </div>
                <div>
                  <dt>정산 가능일</dt>
                  <dd>{formatNullableDate(item.settlementEligibleAt)}</dd>
                </div>
                <div>
                  <dt>환불 상태</dt>
                  <dd>{item.refundStatus}</dd>
                </div>
                <div>
                  <dt>보류 사유</dt>
                  <dd>{item.holdReasonLabel}</dd>
                </div>
              </dl>
              <div className="review-check-grid">
                <span className={item.payoutStatus === "PENDING" ? "review-check ok" : "review-check pending"}>
                  {item.payoutStatus === "PENDING" ? "정산 가능" : "정산 보류"}
                </span>
                <span className="review-check ok">
                  총액 {priceFormatter.format(item.grossAmountKrw)}원
                </span>
                <span className="review-check ok">
                  플랫폼 수수료 {priceFormatter.format(item.platformFeeKrw)}원
                </span>
                <span className="review-check ok">
                  지급 {priceFormatter.format(item.payoutAmountKrw)}원
                </span>
              </div>
            </div>

            <aside className="review-side">
              <div className="review-score">
                <Banknote size={20} />
                <span>지급 예정액</span>
                <strong>{priceFormatter.format(item.payoutAmountKrw)}원</strong>
              </div>
              <div className="review-score">
                <Clock3 size={20} />
                <span>정산 상태</span>
                <strong>{item.holdReasonLabel}</strong>
              </div>
              <div className="review-score">
                <CalendarClock size={20} />
                <span>정산표 메모</span>
                <strong>{item.payoutStatus}</strong>
              </div>
            </aside>
          </article>
        ))}
        <PaginationNav
          ariaLabel="정산 후보 페이지"
          getHref={(targetPage) =>
            getSettlementsHref(statusFilter, sortOrder, cutoffInput, targetPage)}
          page={settlementPage}
        />
        {settlementItems.length === 0 ? (
          <section className="admin-panel">
            <div className="section-heading">
              <Banknote size={20} />
              <h2>정산 후보 주문이 없습니다</h2>
            </div>
            <p className="admin-empty">
              컷오프 날짜나 상태 필터를 조정하면 다른 주문을 확인할 수 있습니다.
            </p>
          </section>
        ) : null}
      </section>
    </main>
  );
}

function parseStatusFilter(status?: string): AdminSettlementStatusFilter {
  return status === "ELIGIBLE" || status === "HELD" ? status : "ALL";
}

function parseSortOrder(sort?: string): AdminSettlementSortOrder {
  return sort === "amount" || sort === "seller" ? sort : "eligible";
}

function getStatusLabel(statusFilter: AdminSettlementStatusFilter) {
  return statusFilters.find(([value]) => value === statusFilter)?.[1] ?? "전체";
}

function getSortLabel(sortOrder: AdminSettlementSortOrder) {
  return sortOptions.find(([value]) => value === sortOrder)?.[1] ?? "정산 가능일순";
}

function getSettlementsHref(
  statusFilter: AdminSettlementStatusFilter,
  sortOrder: AdminSettlementSortOrder,
  cutoff: string,
  page = 1,
) {
  return buildHref("/admin/settlements", {
    status: statusFilter !== "ALL" ? statusFilter : undefined,
    sort: sortOrder !== "eligible" ? sortOrder : undefined,
    cutoff,
    page: page > 1 ? page : undefined,
  });
}

function formatNullableDate(value: string | null) {
  return value ? dateFormatter.format(new Date(value)) : "미기록";
}
