import {
  ArrowUpRight,
  BellRing,
  ClipboardCheck,
  LifeBuoy,
  PackageSearch,
  RotateCcw,
} from "lucide-react";
import Link from "next/link";
import {
  getAdminNotificationEvents,
  getAdminNotificationSummary,
} from "@/lib/admin-notification-queries";
import { getAdminRefundRequests, getAdminRefundSummary } from "@/lib/admin-refund-queries";
import { getAdminReviewListings, getAdminReviewSummary } from "@/lib/admin-review-queries";
import { requireAdminAccess } from "@/lib/auth/server";

export const metadata = {
  title: "관리자 대시보드 | CodeSwap",
  description: "CodeSwap 운영자 검토 대시보드",
};

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  await requireAdminAccess("/admin");
  const listings = await getAdminReviewListings();
  const refunds = await getAdminRefundRequests();
  const notifications = await getAdminNotificationEvents();
  const summary = getAdminReviewSummary(listings);
  const refundSummary = getAdminRefundSummary(refunds);
  const notificationSummary = getAdminNotificationSummary(notifications);

  return (
    <main className="admin-shell">
      <header className="detail-nav">
        <Link className="brand compact" href="/">
          <span className="brand-mark">CS</span>
          <span>CodeSwap</span>
        </Link>
        <Link className="secondary-action compact-action" href="/admin/notifications">
          알림 Outbox
          <ArrowUpRight size={17} />
        </Link>
      </header>

      <section className="admin-heading">
        <p className="eyebrow">ADMIN DASHBOARD</p>
        <h1>운영 검토 큐</h1>
        <p>검토 대기 상품과 보완 요청 상태를 빠르게 확인합니다.</p>
      </section>

      <section className="admin-stats" aria-label="Admin summary">
        <article>
          <ClipboardCheck size={20} />
          <p>검토 대기</p>
          <strong>{summary.pendingCount}건</strong>
        </article>
        <article>
          <RotateCcw size={20} />
          <p>보완 요청</p>
          <strong>{summary.needsChangesCount}건</strong>
        </article>
        <article>
          <LifeBuoy size={20} />
          <p>환불 요청</p>
          <strong>{refundSummary.requestedCount + refundSummary.reviewingCount}건</strong>
        </article>
        <article>
          <BellRing size={20} />
          <p>알림 재시도</p>
          <strong>{notificationSummary.dueCount}건</strong>
        </article>
      </section>

      <section className="admin-panel">
        <div className="section-heading">
          <PackageSearch size={20} />
          <h2>최근 검토 대상</h2>
        </div>
        <div className="admin-queue-list">
          {listings.slice(0, 3).map((listing) => (
            <article key={listing.id}>
              <div>
                <p className="listing-type">{listing.status}</p>
                <h3>{listing.title}</h3>
                <span>{listing.sellerName}</span>
              </div>
              <Link className="secondary-action compact-action" href="/admin/reviews">
                검토
                <ArrowUpRight size={17} />
              </Link>
            </article>
          ))}
          {listings.length === 0 ? <p className="admin-empty">검토 대기 상품이 없습니다.</p> : null}
        </div>
      </section>

      <section className="admin-panel">
        <div className="section-heading">
          <LifeBuoy size={20} />
          <h2>최근 환불 요청</h2>
        </div>
        <div className="admin-queue-list">
          {refunds.slice(0, 3).map((refund) => (
            <article key={refund.id}>
              <div>
                <p className="listing-type">{refund.status}</p>
                <h3>{refund.listingTitle}</h3>
                <span>{refund.reasonCode}</span>
              </div>
              <Link className="secondary-action compact-action" href="/admin/refunds">
                검토
                <ArrowUpRight size={17} />
              </Link>
            </article>
          ))}
          {refunds.length === 0 ? <p className="admin-empty">환불 요청이 없습니다.</p> : null}
        </div>
      </section>

      <section className="admin-panel">
        <div className="section-heading">
          <BellRing size={20} />
          <h2>최근 알림 실패</h2>
        </div>
        <div className="admin-queue-list">
          {notifications.slice(0, 3).map((notification) => (
            <article key={notification.id}>
              <div>
                <p className="listing-type">{notification.status}</p>
                <h3>{notification.subject}</h3>
                <span>{notification.recipient}</span>
              </div>
              <Link className="secondary-action compact-action" href="/admin/notifications">
                확인
                <ArrowUpRight size={17} />
              </Link>
            </article>
          ))}
          {notifications.length === 0 ? (
            <p className="admin-empty">재시도할 알림 이벤트가 없습니다.</p>
          ) : null}
        </div>
      </section>
    </main>
  );
}
