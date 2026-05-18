import {
  ArrowUpRight,
  BookOpenCheck,
  Clock3,
  PackageOpen,
  RotateCcw,
  Search,
  SlidersHorizontal,
} from "lucide-react";
import Link from "next/link";
import { ListStateSummary } from "@/components/ListStateSummary";
import { OrderStatusBadge } from "@/components/OrderStatusBadge";
import { PaginationNav } from "@/components/PaginationNav";
import { requireBuyerAccess } from "@/lib/auth/server";
import {
  getLibraryItems,
  LibrarySortOrder,
  LibraryStatusFilter,
} from "@/lib/library-queries";
import { paginateItems, parsePageNumber } from "@/lib/pagination";
import { buildHref } from "@/lib/url-query";

type LibraryPageProps = {
  searchParams: Promise<{
    page?: string;
    q?: string;
    sort?: string;
    status?: string;
  }>;
};

export const metadata = {
  title: "내 라이브러리 | CodeSwap",
  description: "구매한 CodeSwap 자료를 확인하는 화면",
};

const dateFormatter = new Intl.DateTimeFormat("ko-KR", {
  dateStyle: "medium",
});
const pageSize = 10;

const statusFilters = [
  ["ALL", "전체"],
  ["DELIVERED", "자료 제공"],
  ["REFUND_REQUESTED", "환불 요청"],
  ["REFUNDED", "환불 완료"],
] satisfies [LibraryStatusFilter, string][];

const sortOptions = [
  ["recent", "최근 구매순"],
  ["title", "상품명순"],
  ["status", "상태순"],
] satisfies [LibrarySortOrder, string][];

export default async function LibraryPage({ searchParams }: LibraryPageProps) {
  const { page, q, sort, status } = await searchParams;
  const pageNumber = parsePageNumber(page);
  const statusFilter = parseStatusFilter(status);
  const searchQuery = normalizeSearchQuery(q);
  const sortOrder = parseSortOrder(sort);
  const buyer = await requireBuyerAccess("/library");
  const items = await getLibraryItems(buyer.id, {
    statusFilter,
    searchQuery,
    sortOrder,
  });
  const itemPage = paginateItems(items, pageNumber, pageSize);
  const hasActiveFilters = statusFilter !== "ALL" || searchQuery.length > 0;
  const activeListFilters = [
    statusFilter !== "ALL" ? `상태: ${getStatusLabel(statusFilter)}` : null,
    searchQuery ? `검색: ${searchQuery}` : null,
    sortOrder !== "recent" ? `정렬: ${getSortLabel(sortOrder)}` : null,
  ].filter((label): label is string => Boolean(label));
  const refundableCount = items.filter((item) => item.orderStatus === "DELIVERED").length;
  const lastAccessedAt = items
    .map((item) => item.lastAccessedAt)
    .filter(Boolean)
    .sort()
    .at(-1);

  return (
    <main className="library-shell">
      <header className="detail-nav">
        <Link className="brand compact" href="/">
          <span className="brand-mark">CS</span>
          <span>CodeSwap</span>
        </Link>
        <Link className="secondary-action compact-action" href="/login?next=/library">
          로그인
          <ArrowUpRight size={17} />
        </Link>
      </header>

      <section className="library-heading">
        <p className="eyebrow">BUYER LIBRARY</p>
        <h1>구매한 Launch Pack</h1>
        <p>
          결제 완료 후 생성되는 자료 접근 권한과 실행 체크리스트를 이 화면에서
          관리합니다.
        </p>
      </section>

      <section className="library-grid" aria-label="Library summary">
        <article>
          <BookOpenCheck size={20} />
          <p>구매 자료</p>
          <strong>{items.length}개</strong>
        </article>
        <article>
          <Clock3 size={20} />
          <p>마지막 접근</p>
          <strong>{lastAccessedAt ? dateFormatter.format(new Date(lastAccessedAt)) : "없음"}</strong>
        </article>
        <article>
          <RotateCcw size={20} />
          <p>환불 요청 가능</p>
          <strong>{refundableCount}건</strong>
        </article>
      </section>

      <nav className="status-filter" aria-label="Library status filter">
        {statusFilters.map(([value, label]) => (
          <Link
            className={statusFilter === value ? "chip selected" : "chip"}
            href={getLibraryHref(value, searchQuery, sortOrder)}
            key={value}
          >
            {label}
          </Link>
        ))}
      </nav>

      <form className="list-controls" action="/library">
        {statusFilter !== "ALL" ? <input name="status" type="hidden" value={statusFilter} /> : null}
        <label className="search-box">
          <Search size={18} />
          <input
            defaultValue={searchQuery}
            name="q"
            placeholder="상품, 판매자, 주문 ID 검색"
            type="search"
          />
        </label>
        <label className="sort-box">
          <SlidersHorizontal size={18} />
          <select aria-label="라이브러리 정렬" defaultValue={sortOrder} name="sort">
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
          <Link className="secondary-action compact-action" href={getLibraryHref(statusFilter, "", "recent")}>
            초기화
          </Link>
        ) : null}
      </form>

      <ListStateSummary activeFilters={activeListFilters} page={itemPage} />

      {items.length > 0 ? (
        <section className="library-list" aria-label="Purchased launch packs">
          {itemPage.items.map((item) => (
            <article className="library-card" key={item.id}>
              <div>
                <p className="listing-type">{item.listing.type}</p>
                <h2>{item.listing.title}</h2>
                <p>{item.listing.summary}</p>
              </div>
              <dl>
                <div>
                  <dt>판매자</dt>
                  <dd>{item.listing.seller}</dd>
                </div>
                <div>
                  <dt>구매일</dt>
                  <dd>{dateFormatter.format(new Date(item.purchasedAt))}</dd>
                </div>
                <div>
                  <dt>Launch Pack</dt>
                  <dd>{item.listing.launchScore}</dd>
                </div>
              </dl>
              <div className="review-check-grid">
                <OrderStatusBadge status={item.orderStatus} />
                {item.refundRequestedAt ? (
                  <span className="status-badge warning">
                    환불 요청 {dateFormatter.format(new Date(item.refundRequestedAt))}
                  </span>
                ) : null}
              </div>
              <div className="result-actions">
                <Link className="primary-action" href={`/library/${item.listing.id}`}>
                  구매 자료 열기
                  <ArrowUpRight size={18} />
                </Link>
                <Link className="secondary-action" href={`/listings/${item.listing.id}`}>
                  상품 상세 보기
                  <ArrowUpRight size={17} />
                </Link>
              </div>
            </article>
          ))}
          <PaginationNav
            ariaLabel="라이브러리 페이지"
            getHref={(targetPage) =>
              getLibraryHref(statusFilter, searchQuery, sortOrder, targetPage)}
            page={itemPage}
          />
        </section>
      ) : (
        <section className="library-empty">
          <PackageOpen size={34} />
          <div>
            <h2>{hasActiveFilters ? "조건에 맞는 구매 자료가 없습니다" : "아직 구매한 상품이 없습니다"}</h2>
            <p>
              {hasActiveFilters
                ? "검색어 또는 상태 필터를 조정하면 다른 구매 자료를 확인할 수 있습니다."
                : "결제 성공 후에는 상품명, 구매일, 판매자, Launch Pack 점수, 마지막 접근일, 환불 요청 가능 여부가 이곳에 표시됩니다."}
            </p>
          </div>
          <div className="result-actions">
            <Link className="primary-action" href="/">
              마켓 둘러보기
              <ArrowUpRight size={18} />
            </Link>
            <Link className="secondary-action" href="/login?next=/library">
              GitHub 로그인
              <ArrowUpRight size={17} />
            </Link>
          </div>
        </section>
      )}
    </main>
  );
}

function parseStatusFilter(status?: string): LibraryStatusFilter {
  return status === "DELIVERED" ||
    status === "REFUND_REQUESTED" ||
    status === "REFUNDED" ||
    status === "CANCELLED"
    ? status
    : "ALL";
}

function parseSortOrder(sort?: string): LibrarySortOrder {
  return sort === "title" || sort === "status" ? sort : "recent";
}

function normalizeSearchQuery(query?: string) {
  return query?.trim() ?? "";
}

function getStatusLabel(statusFilter: LibraryStatusFilter) {
  return statusFilters.find(([value]) => value === statusFilter)?.[1] ?? "전체";
}

function getSortLabel(sortOrder: LibrarySortOrder) {
  return sortOptions.find(([value]) => value === sortOrder)?.[1] ?? "최근 구매순";
}

function getLibraryHref(
  statusFilter: LibraryStatusFilter,
  searchQuery: string,
  sortOrder: LibrarySortOrder,
  page = 1,
) {
  return buildHref("/library", {
    status: statusFilter !== "ALL" ? statusFilter : undefined,
    q: searchQuery,
    sort: sortOrder !== "recent" ? sortOrder : undefined,
    page: page > 1 ? page : undefined,
  });
}
