import { PackageCheck, Search } from "lucide-react";

export default function Loading() {
  return (
    <main className="app-shell">
      <aside className="sidebar" aria-label="Loading navigation">
        <div className="brand">
          <span className="brand-mark">CS</span>
          <span>CodeSwap</span>
        </div>
        <div className="loading-nav">
          <span />
          <span />
          <span />
        </div>
        <section className="sidebar-panel">
          <div className="panel-heading">
            <PackageCheck size={18} />
            <span>Launch Pack</span>
          </div>
          <p>상품 실행 가능성 정보를 불러오는 중입니다.</p>
        </section>
      </aside>

      <section className="workspace">
        <header className="topbar">
          <div>
            <p className="eyebrow">Developer marketplace</p>
            <h1>상품을 불러오는 중</h1>
          </div>
          <div className="skeleton-action" />
        </header>

        <section className="market-tools" aria-label="Loading controls">
          <div className="search-box loading-search">
            <Search size={18} />
            <span />
          </div>
          <div className="icon-button skeleton-icon" />
          <div className="icon-button skeleton-icon" />
        </section>

        <section className="stats-grid" aria-label="Loading stats">
          {Array.from({ length: 4 }).map((_, index) => (
            <article className="stat-card skeleton-card" key={index} />
          ))}
        </section>

        <section className="content-grid">
          <div className="listing-list">
            {Array.from({ length: 3 }).map((_, index) => (
              <article className="listing-card skeleton-listing" key={index}>
                <div className="listing-accent" />
                <div className="listing-main">
                  <span />
                  <strong />
                  <p />
                  <div />
                </div>
              </article>
            ))}
          </div>
          <aside className="detail-panel skeleton-detail" />
        </section>
      </section>
    </main>
  );
}
