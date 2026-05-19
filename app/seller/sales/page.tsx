import {
  ArrowLeft,
  ArrowUpRight,
  Banknote,
  Clock3,
  PackageOpen,
  ReceiptText,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import Link from "next/link";
import { ListStateSummary } from "@/components/ListStateSummary";
import { OrderStatusBadge } from "@/components/OrderStatusBadge";
import { PaginationNav } from "@/components/PaginationNav";
import { requireSellerAccess } from "@/lib/auth/server";
import { paginateItems, parsePageNumber } from "@/lib/pagination";
import {
  getSellerSales,
  getSellerSalesSummary,
  SellerSaleSortOrder,
  SellerSaleStatusFilter,
} from "@/lib/seller-listing-queries";
import { buildHref } from "@/lib/url-query";

export const metadata = {
  title: "판매 내역 | CodeSwap",
  description: "CodeSwap 판매자 주문 및 매출 내역 화면",
};

type SellerSalesPageProps = {
  searchParams: Promise<{
    page?: string;
    q?: string;
    sort?: string;
    status?: string;
  }>;
};

const priceFormatter = new Intl.NumberFormat("ko-KR");
const dateFormatter = new Intl.DateTimeFormat("ko-KR", {
  dateStyle: "medium",
  timeStyle: "short",
});
const pageSize = 10;

const statusFilters = [
  ["ALL", "전체"],
  ["DELIVERED", "자료 제공"],
  ["REFUND_REQUESTED", "환불 요청"],
  ["REFUNDED", "환불 완료"],
  ["CANCELLED", "결제 취소"],
] satisfies [SellerSaleStatusFilter, string][];

const sortOptions = [
  ["recent", "최근 판매순"],
  ["amount", "금액 높은순"],
  ["status", "상태순"],
] satisfies [SellerSaleSortOrder, string][];

export default async function SellerSalesPage({ searchParams }: SellerSalesPageProps) {
  const { page, q, sort, status } = await searchParams;
  const pageNumber = parsePageNumber(page);
  const statusFilter = parseStatusFilter(status);
  const searchQuery = normalizeSearchQuery(q);
  const sortOrder = parseSortOrder(sort);
  const seller = await requireSellerAccess("/seller/sales");
  const sales = await getSellerSales(seller.id, {
    statusFilter,
    searchQuery,
    sortOrder,
  });
  const summary = getSellerSalesSummary(sales);
  const salePage = paginateItems(sales, pageNumber, pageSize);
  const hasActiveFilters = statusFilter !== "ALL" || searchQuery.length > 0;
  const activeListFilters = [
    statusFilter !== "ALL" ? `상태: ${getStatusLabel(statusFilter)}` : null,
    searchQuery ? `검색: ${searchQuery}` : null,
    sortOrder !== "recent" ? `정렬: ${getSortLabel(sortOrder)}` : null,
  ].filter((label): label is string => Boolean(label));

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
        <p className="eyebrow">SELLER SALES</p>
        <h1>판매 내역</h1>
        <p>상품별 주문, 구매자, 결제 상태, 환불 요청 여부를 확인합니다.</p>
      </section>

      <section className="admin-stats" aria-label="Seller sales summary">
        <article>
          <ReceiptText size={20} />
          <p>판매 내역</p>
          <strong>{summary.totalCount}건</strong>
        </article>
        <article>
          <Banknote size={20} />
          <p>반영 매출</p>
          <strong>{priceFormatter.format(summary.totalRevenueKrw)}원</strong>
        </article>
        <article>
          <RotateCcw size={20} />
          <p>환불 관련</p>
          <strong>{summary.refundCount}건</strong>
        </article>
      </section>

      <nav className="status-filter" aria-label="Seller sale status filter">
        {statusFilters.map(([value, label]) => (
          <Link
            className={statusFilter === value ? "chip selected" : "chip"}
            href={getSalesHref(value, searchQuery, sortOrder)}
            key={value}
          >
            {label}
          </Link>
        ))}
      </nav>

      <form className="list-controls" action="/seller/sales">
        {statusFilter !== "ALL" ? <input name="status" type="hidden" value={statusFilter} /> : null}
        <label className="search-box">
          <Search size={18} />
          <input
            defaultValue={searchQuery}
            name="q"
            placeholder="상품, 구매자, 주문 ID 검색"
            type="search"
          />
        </label>
        <label className="sort-box">
          <SlidersHorizontal size={18} />
          <select aria-label="판매 내역 정렬" defaultValue={sortOrder} name="sort">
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
        {hasActiveFilters || sortOrder !== "recent" ? (
          <Link
            className="secondary-action compact-action"
            href={getSalesHref(statusFilter, "", "recent")}
          >
            초기화
          </Link>
        ) : null}
      </form>

      <ListStateSummary activeFilters={activeListFilters} page={salePage} />

      {sales.length > 0 ? (
        <section className="review-queue" aria-label="Seller sales list">
          {salePage.items.map((sale) => (
            <article className="review-card" key={sale.id}>
              <div className="review-card-main">
                <div>
                  <p className="listing-type">{sale.paymentStatus}</p>
                  <h2>{sale.listingTitle}</h2>
                  <p>주문 {sale.providerOrderId}</p>
                </div>
                <dl className="review-meta">
                  <div>
                    <dt>구매자</dt>
                    <dd>{sale.buyerName}</dd>
                  </div>
                  <div>
                    <dt>판매일</dt>
                    <dd>{dateFormatter.format(new Date(sale.createdAt))}</dd>
                  </div>
                  <div>
                    <dt>금액</dt>
                    <dd>{priceFormatter.format(sale.amountKrw)}원</dd>
                  </div>
                </dl>
                <div className="review-check-grid">
                  <OrderStatusBadge status={sale.paymentStatus} />
                  {sale.deliveredAt ? (
                    <span className="review-check ok">
                      제공 {dateFormatter.format(new Date(sale.deliveredAt))}
                    </span>
                  ) : null}
                  {sale.refundRequestedAt ? (
                    <span className="review-check pending">
                      환불 요청 {dateFormatter.format(new Date(sale.refundRequestedAt))}
                    </span>
                  ) : null}
                  {sale.refundedAt ? (
                    <span className="review-check missing">
                      환불 완료 {dateFormatter.format(new Date(sale.refundedAt))}
                    </span>
                  ) : null}
                </div>
              </div>

              <aside className="review-side">
                <div className="review-score">
                  <Clock3 size={20} />
                  <span>결제 상태</span>
                  <strong>{sale.paymentStatus}</strong>
                </div>
                <Link className="secondary-action" href={`/seller/listings/${sale.listingId}`}>
                  내 상품 상세
                  <ArrowUpRight size={17} />
                </Link>
                {sale.listingSlug ? (
                  <Link className="secondary-action" href={`/listings/${sale.listingSlug}`}>
                    공개 페이지 보기
                    <ArrowUpRight size={17} />
                  </Link>
                ) : null}
              </aside>
            </article>
          ))}
          <PaginationNav
            ariaLabel="판매 내역 페이지"
            getHref={(targetPage) =>
              getSalesHref(statusFilter, searchQuery, sortOrder, targetPage)}
            page={salePage}
          />
        </section>
      ) : (
        <section className="admin-panel">
          <div className="section-heading">
            <PackageOpen size={20} />
            <h2>{hasActiveFilters ? "조건에 맞는 판매 내역이 없습니다" : "판매 내역이 없습니다"}</h2>
          </div>
          <p className="admin-empty">
            {hasActiveFilters
              ? "검색어 또는 상태 필터를 조정하면 다른 판매 내역을 확인할 수 있습니다."
              : "구매자가 결제를 완료하면 주문, 구매자, 금액, 결제 상태가 이 화면에 표시됩니다."}
          </p>
        </section>
      )}
    </main>
  );
}

function parseStatusFilter(status?: string): SellerSaleStatusFilter {
  return status === "PENDING" ||
    status === "PAID" ||
    status === "DELIVERED" ||
    status === "REFUND_REQUESTED" ||
    status === "REFUNDED" ||
    status === "CANCELLED"
    ? status
    : "ALL";
}

function parseSortOrder(sort?: string): SellerSaleSortOrder {
  return sort === "amount" || sort === "status" ? sort : "recent";
}

function normalizeSearchQuery(query?: string) {
  return query?.trim() ?? "";
}

function getStatusLabel(statusFilter: SellerSaleStatusFilter) {
  return statusFilters.find(([value]) => value === statusFilter)?.[1] ?? "전체";
}

function getSortLabel(sortOrder: SellerSaleSortOrder) {
  return sortOptions.find(([value]) => value === sortOrder)?.[1] ?? "최근 판매순";
}

function getSalesHref(
  statusFilter: SellerSaleStatusFilter,
  searchQuery: string,
  sortOrder: SellerSaleSortOrder,
  page = 1,
) {
  return buildHref("/seller/sales", {
    status: statusFilter !== "ALL" ? statusFilter : undefined,
    q: searchQuery,
    sort: sortOrder !== "recent" ? sortOrder : undefined,
    page: page > 1 ? page : undefined,
  });
}
