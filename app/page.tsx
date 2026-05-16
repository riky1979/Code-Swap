import {
  ArrowUpRight,
  CheckCircle2,
  Clock3,
  Filter,
  PackageCheck,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { decisionSignals, filters, listings, statCards } from "@/lib/listings";

const priceFormatter = new Intl.NumberFormat("ko-KR");

export default function Home() {
  const featured = listings[0];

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
          <a href="#">판매하기</a>
          <a href="#">내 라이브러리</a>
          <a href="#">검토 대기</a>
        </nav>

        <section className="sidebar-panel" aria-label="Launch Pack 기준">
          <div className="panel-heading">
            <PackageCheck size={18} />
            <span>Launch Pack</span>
          </div>
          <p>
            데모, 실행 명령어, 환경 변수, 배포 가이드가 갖춰진 상품만
            전면에 노출합니다.
          </p>
        </section>
      </aside>

      <section className="workspace">
        <header className="topbar">
          <div>
            <p className="eyebrow">Developer marketplace</p>
            <h1>오늘 실행 가능한 코드 상품</h1>
          </div>
          <button className="primary-action" type="button">
            판매 등록
            <ArrowUpRight size={18} />
          </button>
        </header>

        <section className="market-tools" aria-label="Market controls">
          <label className="search-box">
            <Search size={18} />
            <input placeholder="상품, 기술 스택, 판매자 검색" />
          </label>
          <button className="icon-button" type="button" aria-label="필터">
            <Filter size={19} />
          </button>
          <button className="icon-button" type="button" aria-label="정렬">
            <SlidersHorizontal size={19} />
          </button>
        </section>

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
              {[...filters.types, ...filters.stacks].map((filter) => (
                <button
                  className={filter === "Code Pack" ? "chip selected" : "chip"}
                  key={filter}
                  type="button"
                >
                  {filter}
                </button>
              ))}
            </div>

            <div className="listing-list">
              {listings.map((listing) => (
                <article className="listing-card" key={listing.id}>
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
                </article>
              ))}
            </div>
          </div>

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
        </section>
      </section>
    </main>
  );
}
