import { ArrowLeft, PackageCheck } from "lucide-react";
import Link from "next/link";

export default function ListingLoading() {
  return (
    <main className="listing-detail-shell">
      <header className="detail-nav">
        <Link className="back-link" href="/">
          <ArrowLeft size={18} />
          마켓으로 돌아가기
        </Link>
        <div className="brand compact">
          <span className="brand-mark">CS</span>
          <span>CodeSwap</span>
        </div>
      </header>

      <section className="listing-hero">
        <div className="hero-copy loading-copy">
          <p className="listing-type">Listing</p>
          <h1>상품 상세를 불러오는 중</h1>
          <span />
          <span />
          <span />
        </div>

        <aside className="purchase-panel">
          <div className="skeleton-line short" />
          <div className="skeleton-line large" />
          <div className="skeleton-block" />
          <div className="skeleton-action full-width" />
        </aside>
      </section>

      <section className="detail-signal-grid" aria-label="Loading detail signals">
        {Array.from({ length: 4 }).map((_, index) => (
          <article className="skeleton-card" key={index}>
            <PackageCheck size={20} />
          </article>
        ))}
      </section>
    </main>
  );
}
