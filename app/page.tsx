import {
  ArrowUpRight,
  CheckCircle2,
  Clock3,
  Inbox,
  PackageCheck,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { ListStateSummary } from "@/components/ListStateSummary";
import { LogoutButton } from "@/components/LogoutButton";
import { PaginationNav } from "@/components/PaginationNav";
import {
  getListingPage,
  ListingSortOrder,
  ListingTypeFilter,
} from "@/lib/listing-queries";
import { decisionSignals, filters, statCards } from "@/lib/listings";
import { parsePageNumber } from "@/lib/pagination";
import { buildHref } from "@/lib/url-query";

const priceFormatter = new Intl.NumberFormat("ko-KR");

export const revalidate = 60;

type HomeProps = {
  searchParams: Promise<{
    page?: string;
    q?: string;
    sort?: string;
    stack?: string;
    type?: string;
  }>;
};

const sortOptions = [
  ["recent", "최신순"],
  ["launch", "Launch Pack 높은순"],
  ["price-low", "낮은 가격순"],
  ["price-high", "높은 가격순"],
  ["setup", "빠른 실행순"],
] satisfies [ListingSortOrder, string][];

export default async function Home({ searchParams }: HomeProps) {
  const { page, q, sort, stack, type } = await searchParams;
  const pageNumber = parsePageNumber(page);
  const searchQuery = normalizeSearchQuery(q);
  const sortOrder = parseSortOrder(sort);
  const stackFilter = parseStackFilter(stack);
  const typeFilter = parseTypeFilter(type);
  const listingPage = await getListingPage({
    page: pageNumber,
    searchQuery,
    sortOrder,
    stackFilter,
    typeFilter,
  });
  const listings = listingPage.items;
  const featured = listings[0];
  const hasActiveFilters =
    searchQuery.length > 0 || stackFilter.length > 0 || typeFilter !== "ALL";
  const activeListFilters = [
    searchQuery ? `검색: ${searchQuery}` : null,
    typeFilter !== "ALL" ? `유형: ${getTypeFilterLabel(typeFilter)}` : null,
    stackFilter ? `스택: ${stackFilter}` : null,
    sortOrder !== "recent" ? `정렬: ${getSortLabel(sortOrder)}` : null,
  ].filter((label): label is string => Boolean(label));

  return (
    <main className="app-shell">
      <aside className="sidebar" aria-label="CodeSwap navigation">
        <a className="brand" href="#">
          <span className="brand-mark">CS</span>
          <span>CodeSwap</span>
        </a>

        <nav className="nav-list" aria-label="Primary">
          <a className="active" href="#">
            마켓
          </a>
          <Link href="/seller/apply">판매자 신청</Link>
          <Link href="/seller">내 상품</Link>
          <Link href="/library">내 라이브러리</Link>
          <Link href="/admin/reviews">검토 대기</Link>
          <LogoutButton />
        </nav>

        <section className="sidebar-panel" aria-label="Launch Pack 기준">
          <div className="panel-heading">
            <PackageCheck size={18} />
            <span>Launch Pack</span>
          </div>
          <p>
            데모, 실행 명령어, 환경 변수, 배포 가이드가 갖춰진 상품만 전면에
            노출합니다.
          </p>
        </section>
      </aside>

      <section className="workspace">
        <header className="topbar">
          <div>
            <p className="eyebrow">Developer marketplace</p>
            <h1>오늘 실행 가능한 코드 상품</h1>
          </div>
          <Link className="primary-action" href="/seller/apply">
            판매자 신청
            <ArrowUpRight size={18} />
          </Link>
        </header>

        <form className="market-tools" action="/" aria-label="Market controls">
          {typeFilter !== "ALL" ? <input name="type" type="hidden" value={typeFilter} /> : null}
          {stackFilter ? <input name="stack" type="hidden" value={stackFilter} /> : null}
          <label className="search-box">
            <Search size={18} />
            <input
              defaultValue={searchQuery}
              name="q"
              placeholder="상품, 기술 스택, 판매자 검색"
              type="search"
            />
          </label>
          <label className="sort-box">
            <SlidersHorizontal size={19} />
            <select aria-label="마켓 정렬" defaultValue={sortOrder} name="sort">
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
            <Link className="secondary-action compact-action" href="/">
              초기화
            </Link>
          ) : null}
        </form>

        <section className="stats-grid" aria-label="Market stats">
          {statCards.map((stat) => {
            const Icon = stat.icon;
            return (
              <article className="stat-card" key={stat.label}>
                <Icon size={18} />
                <div>
                  <p>{stat.label}</p>
                  <strong>{stat.value}</strong>
                </div>
              </article>
            );
          })}
        </section>

        <section className="content-grid">
          <div className="feed">
            <div className="filter-row" aria-label="Listing filters">
              <Link
                className={typeFilter === "ALL" && !stackFilter ? "chip selected" : "chip"}
                href={getMarketHref({
                  searchQuery,
                  sortOrder,
                })}
              >
                전체
              </Link>
              {filters.types.map((filter) => {
                const value = filter === "MVP Pack" ? "MVP_PACK" : "CODE_PACK";

                return (
                  <Link
                    className={typeFilter === value ? "chip selected" : "chip"}
                    href={getMarketHref({
                      searchQuery,
                      sortOrder,
                      typeFilter: value,
                    })}
                    key={filter}
                  >
                    {filter}
                  </Link>
                );
              })}
              {filters.stacks.map((filter) => (
                <Link
                  className={stackFilter === filter ? "chip selected" : "chip"}
                  href={getMarketHref({
                    searchQuery,
                    sortOrder,
                    stackFilter: filter,
                    typeFilter,
                  })}
                  key={filter}
                >
                  {filter}
                </Link>
              ))}
            </div>

            <ListStateSummary activeFilters={activeListFilters} page={listingPage} />

            <div className="listing-list">
              {listings.length > 0 ? (
                listings.map((listing) => (
                  <Link
                    className="listing-card"
                    href={`/listings/${listing.id}`}
                    key={listing.id}
                  >
                    <div
                      className="listing-accent"
                      style={{ backgroundColor: listing.accent }}
                    />
                    <div className="listing-main">
                      <div className="listing-head">
                        <div>
                          <p className="listing-type">{listing.type}</p>
                          <h2>{listing.title}</h2>
                        </div>
                        <strong className="price">
                          {priceFormatter.format(listing.priceKrw)}원
                        </strong>
                      </div>
                      <p className="summary">{listing.summary}</p>
                      <div className="tag-row">
                        {listing.tags.map((tag) => (
                          <span key={tag}>{tag}</span>
                        ))}
                      </div>
                      <dl className="metric-row">
                        <div>
                          <dt>Launch Pack</dt>
                          <dd>{listing.launchScore}</dd>
                        </div>
                        <div>
                          <dt>실행 시간</dt>
                          <dd>{listing.setupMinutes}분</dd>
                        </div>
                        <div>
                          <dt>월 유지비</dt>
                          <dd>{listing.monthlyCost}</dd>
                        </div>
                        <div>
                          <dt>Demo</dt>
                          <dd>{listing.hasDemo ? "있음" : "스크린샷"}</dd>
                        </div>
                      </dl>
                    </div>
                  </Link>
                ))
              ) : (
                <section className="empty-state">
                  <Inbox size={28} />
                  <div>
                    <h2>{hasActiveFilters ? "조건에 맞는 상품이 없습니다" : "판매 중인 상품이 없습니다"}</h2>
                    <p>
                      {hasActiveFilters
                        ? "검색어, 유형, 기술 스택 필터를 조정하면 다른 상품을 확인할 수 있습니다."
                        : "Supabase에 `ACTIVE` 상태의 상품이 없으면 이 상태가 표시됩니다. 첫 Launch Pack을 등록해 마켓 피드를 채워보세요."}
                    </p>
                  </div>
                  <Link className="primary-action" href="/seller/apply">
                    판매자 신청
                    <ArrowUpRight size={18} />
                  </Link>
                </section>
              )}
            </div>

            <PaginationNav
              ariaLabel="마켓 페이지"
              getHref={(targetPage) =>
                getMarketHref({
                  page: targetPage,
                  searchQuery,
                  sortOrder,
                  stackFilter,
                  typeFilter,
                })}
              page={listingPage}
            />
          </div>

          {featured ? (
            <aside className="detail-panel" aria-label="Selected listing detail">
              <div className="detail-header">
                <p className="eyebrow">Selected</p>
                <h2>{featured.title}</h2>
                <p>{featured.summary}</p>
              </div>

              <div className="launch-score">
                <Sparkles size={20} />
                <div>
                  <p>Launch Pack 점수</p>
                  <strong>{featured.launchScore}</strong>
                </div>
              </div>

              <div className="detail-metrics">
                <div>
                  <Clock3 size={18} />
                  <span>{featured.setupMinutes}분 실행</span>
                </div>
                <div>
                  <ShieldCheck size={18} />
                  <span>{featured.difficulty}</span>
                </div>
                <div>
                  <CheckCircle2 size={18} />
                  <span>API 키 {featured.apiKeys}개</span>
                </div>
              </div>

              <section>
                <h3>포함 자료</h3>
                <ul className="include-list">
                  {featured.includes.map((item) => (
                    <li key={item}>
                      <CheckCircle2 size={16} />
                      {item}
                    </li>
                  ))}
                </ul>
              </section>

              <section className="decision-list">
                {decisionSignals.map((signal) => {
                  const Icon = signal.icon;
                  return (
                    <div className="decision-item" key={signal.label}>
                      <Icon size={18} />
                      <div>
                        <strong>{signal.label}</strong>
                        <p>{signal.value}</p>
                      </div>
                    </div>
                  );
                })}
              </section>
            </aside>
          ) : (
            <aside className="detail-panel empty-detail" aria-label="Empty detail">
              <div className="detail-header">
                <p className="eyebrow">Ready</p>
                <h2>등록된 Launch Pack을 기다리는 중</h2>
                <p>
                  상품이 등록되면 이 영역에서 실행 시간, API 키, 포함 자료를
                  빠르게 비교할 수 있습니다.
                </p>
              </div>
              <div className="launch-score">
                <PackageCheck size={20} />
                <div>
                  <p>Launch Pack</p>
                  <strong>0/8</strong>
                </div>
              </div>
              <section className="decision-list">
                {decisionSignals.map((signal) => {
                  const Icon = signal.icon;
                  return (
                    <div className="decision-item" key={signal.label}>
                      <Icon size={18} />
                      <div>
                        <strong>{signal.label}</strong>
                        <p>{signal.value}</p>
                      </div>
                    </div>
                  );
                })}
              </section>
            </aside>
          )}
        </section>
      </section>
    </main>
  );
}

function parseSortOrder(sort?: string): ListingSortOrder {
  return sort === "launch" ||
    sort === "price-low" ||
    sort === "price-high" ||
    sort === "setup"
    ? sort
    : "recent";
}

function parseTypeFilter(type?: string): ListingTypeFilter {
  return type === "CODE_PACK" || type === "MVP_PACK" ? type : "ALL";
}

function parseStackFilter(stack?: string) {
  return filters.stacks.includes(stack ?? "") ? stack ?? "" : "";
}

function normalizeSearchQuery(query?: string) {
  return query?.trim() ?? "";
}

function getTypeFilterLabel(typeFilter: ListingTypeFilter) {
  if (typeFilter === "CODE_PACK") {
    return "Code Pack";
  }

  if (typeFilter === "MVP_PACK") {
    return "MVP Pack";
  }

  return "전체";
}

function getSortLabel(sortOrder: ListingSortOrder) {
  return sortOptions.find(([value]) => value === sortOrder)?.[1] ?? "최신순";
}

function getMarketHref({
  page = 1,
  searchQuery = "",
  sortOrder = "recent",
  stackFilter = "",
  typeFilter = "ALL",
}: {
  page?: number;
  searchQuery?: string;
  sortOrder?: ListingSortOrder;
  stackFilter?: string;
  typeFilter?: ListingTypeFilter;
}) {
  return buildHref("/", {
    q: searchQuery,
    page: page > 1 ? page : undefined,
    type: typeFilter !== "ALL" ? typeFilter : undefined,
    stack: stackFilter,
    sort: sortOrder !== "recent" ? sortOrder : undefined,
  });
}
