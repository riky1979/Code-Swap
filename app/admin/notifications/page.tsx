import { ArrowLeft, BellRing, Clock3, MailWarning, Skull, TimerReset } from "lucide-react";
import Link from "next/link";
import { ListStateSummary } from "@/components/ListStateSummary";
import { PaginationNav } from "@/components/PaginationNav";
import { AdminNotificationRetryButton } from "./AdminNotificationRetryButton";
import {
  AdminNotificationEvent,
  AdminNotificationStatusFilter,
  AdminNotificationTypeFilter,
  getAdminNotificationEvents,
  getAdminNotificationSummary,
} from "@/lib/admin-notification-queries";
import { requireAdminAccess } from "@/lib/auth/server";
import { paginateItems, parsePageNumber } from "@/lib/pagination";
import { buildHref } from "@/lib/url-query";

type AdminNotificationsPageProps = {
  searchParams: Promise<{
    page?: string;
    status?: string;
    type?: string;
  }>;
};

export const metadata = {
  title: "알림 Outbox | CodeSwap",
  description: "CodeSwap 이메일 알림 outbox 운영자 화면",
};

export const dynamic = "force-dynamic";

const dateFormatter = new Intl.DateTimeFormat("ko-KR", {
  dateStyle: "medium",
  timeStyle: "short",
});
const pageSize = 10;

const statusLabel: Record<AdminNotificationEvent["status"], string> = {
  PENDING: "대기",
  SENT: "발송 완료",
  FAILED: "재시도 대기",
  DEAD: "중단",
};

const statusFilters = [
  ["ALL", "전체"],
  ["PENDING", "대기"],
  ["FAILED", "실패"],
  ["SENT", "발송 완료"],
  ["DEAD", "중단"],
] satisfies [AdminNotificationStatusFilter, string][];

const typeFilters = [
  ["ALL", "전체 유형"],
  ["ORDER_DELIVERED", "구매 자료"],
  ["REFUND_REQUESTED", "환불 요청"],
  ["REFUND_RESOLVED", "환불 처리"],
  ["SELLER_INQUIRY", "판매자 문의"],
] satisfies [AdminNotificationTypeFilter, string][];

export default async function AdminNotificationsPage({
  searchParams,
}: AdminNotificationsPageProps) {
  const { page, status, type } = await searchParams;
  const pageNumber = parsePageNumber(page);
  const statusFilter = parseStatusFilter(status);
  const typeFilter = parseTypeFilter(type);
  await requireAdminAccess("/admin/notifications");
  const events = await getAdminNotificationEvents(statusFilter, typeFilter);
  const summary = getAdminNotificationSummary(events);
  const eventPage = paginateItems(events, pageNumber, pageSize);
  const activeListFilters = [
    statusFilter !== "ALL" ? `상태: ${getStatusFilterLabel(statusFilter)}` : null,
    typeFilter !== "ALL" ? `유형: ${getTypeFilterLabel(typeFilter)}` : null,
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
        <p className="eyebrow">NOTIFICATION OUTBOX</p>
        <h1>알림 Outbox</h1>
        <p>이메일 provider 실패 이벤트를 확인하고 due 상태의 알림을 다시 전송합니다.</p>
      </section>

      <section className="admin-stats" aria-label="Notification summary">
        <article>
          <Clock3 size={20} />
          <p>대기</p>
          <strong>{summary.pendingCount}건</strong>
        </article>
        <article>
          <TimerReset size={20} />
          <p>지금 재시도</p>
          <strong>{summary.dueCount}건</strong>
        </article>
        <article>
          <MailWarning size={20} />
          <p>실패</p>
          <strong>{summary.failedCount}건</strong>
        </article>
        <article>
          <Skull size={20} />
          <p>중단</p>
          <strong>{summary.deadCount}건</strong>
        </article>
      </section>

      <nav className="status-filter" aria-label="Notification status filter">
        {statusFilters.map(([value, label]) => (
          <Link
            className={statusFilter === value ? "chip selected" : "chip"}
            href={getNotificationsHref(value, typeFilter, 1)}
            key={value}
          >
            {label}
          </Link>
        ))}
      </nav>

      <nav className="status-filter" aria-label="Notification type filter">
        {typeFilters.map(([value, label]) => (
          <Link
            className={typeFilter === value ? "chip selected" : "chip"}
            href={getNotificationsHref(statusFilter, value, 1)}
            key={value}
          >
            {label}
          </Link>
        ))}
      </nav>

      <ListStateSummary activeFilters={activeListFilters} page={eventPage} />

      <section className="admin-panel">
        <div className="section-heading">
          <BellRing size={20} />
          <h2>재시도 실행</h2>
        </div>
        <p className="admin-empty">
          `PENDING` 또는 `FAILED` 중 `next_attempt_at`이 지난 이벤트만 최대 10건 재시도합니다.
        </p>
        <AdminNotificationRetryButton limit={10} />
      </section>

      <section className="review-queue">
        {eventPage.items.map((event) => (
          <article className="review-card" key={event.id}>
            <div className="review-card-main">
              <div>
                <p className="listing-type">{event.type}</p>
                <h2>{event.subject}</h2>
                <p>{event.recipient}</p>
              </div>
              <dl className="review-meta">
                <div>
                  <dt>상태</dt>
                  <dd>{statusLabel[event.status]}</dd>
                </div>
                <div>
                  <dt>시도</dt>
                  <dd>{event.attempts}회</dd>
                </div>
                <div>
                  <dt>다음 재시도</dt>
                  <dd>{dateFormatter.format(new Date(event.nextAttemptAt))}</dd>
                </div>
              </dl>
              <div className="review-check-grid">
                <span className={statusClassName(event.status)}>{event.status}</span>
                <span className="review-check ok">{event.provider}</span>
                <span className="review-check ok">{event.channel}</span>
                {event.providerMessageId ? (
                  <span className="review-check ok">provider {event.providerMessageId}</span>
                ) : null}
              </div>
              {event.providerError ? (
                <p className="payment-note error">{event.providerError}</p>
              ) : null}
              <NotificationPayload payload={event.payload} />
            </div>

            <aside className="review-side">
              <div className="review-score">
                <BellRing size={20} />
                <span>생성일</span>
                <strong>{dateFormatter.format(new Date(event.createdAt))}</strong>
              </div>
              <div className="review-score">
                <TimerReset size={20} />
                <span>갱신일</span>
                <strong>{dateFormatter.format(new Date(event.updatedAt))}</strong>
              </div>
              {event.sentAt ? (
                <div className="review-score">
                  <Clock3 size={20} />
                  <span>발송일</span>
                  <strong>{dateFormatter.format(new Date(event.sentAt))}</strong>
                </div>
              ) : null}
            </aside>
          </article>
        ))}
        <PaginationNav
          ariaLabel="알림 이벤트 페이지"
          getHref={(targetPage) => getNotificationsHref(statusFilter, typeFilter, targetPage)}
          page={eventPage}
        />
        {events.length === 0 ? (
          <section className="admin-panel">
            <div className="section-heading">
              <BellRing size={20} />
              <h2>알림 이벤트가 없습니다</h2>
            </div>
            <p className="admin-empty">provider 실패가 발생하면 이 화면에 표시됩니다.</p>
          </section>
        ) : null}
      </section>
    </main>
  );
}

function NotificationPayload({ payload }: { payload: AdminNotificationEvent["payload"] }) {
  const entries = Object.entries(payload);

  if (entries.length === 0) {
    return (
      <div className="notification-payload">
        <strong>Payload</strong>
        <p className="admin-empty">저장된 메타데이터가 없습니다.</p>
      </div>
    );
  }

  return (
    <div className="notification-payload">
      <strong>Payload</strong>
      <dl className="review-meta">
        {entries.map(([key, value]) => (
          <div key={key}>
            <dt>{key}</dt>
            <dd>{formatPayloadValue(key, value)}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function formatPayloadValue(key: string, value: unknown) {
  if (value === null || value === undefined || value === "") {
    return "-";
  }

  if (isSensitivePayloadKey(key)) {
    return "••••••";
  }

  if (isEmailPayloadKey(key) && typeof value === "string") {
    return maskEmail(value);
  }

  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return limitPayloadValue(String(value));
  }

  return limitPayloadValue(JSON.stringify(value));
}

function isSensitivePayloadKey(key: string) {
  return /(^|_)(password|secret|token|access_token|refresh_token|api_key)$/i.test(key) ||
    /paymentKey|secretKey|accessToken|refreshToken|apiKey/i.test(key);
}

function isEmailPayloadKey(key: string) {
  return /email/i.test(key);
}

function maskEmail(value: string) {
  const [localPart, domain] = value.split("@");

  if (!localPart || !domain) {
    return limitPayloadValue(value);
  }

  const visible = localPart.slice(0, Math.min(2, localPart.length));

  return `${visible}***@${domain}`;
}

function limitPayloadValue(value: string) {
  return value.length > 180 ? `${value.slice(0, 177)}...` : value;
}

function statusClassName(status: AdminNotificationEvent["status"]) {
  if (status === "SENT") {
    return "review-check ok";
  }

  if (status === "DEAD") {
    return "review-check missing";
  }

  return "review-check pending";
}

function parseStatusFilter(status?: string): AdminNotificationStatusFilter {
  return status === "PENDING" ||
    status === "FAILED" ||
    status === "SENT" ||
    status === "DEAD"
    ? status
    : "ALL";
}

function getStatusFilterLabel(statusFilter: AdminNotificationStatusFilter) {
  return statusFilters.find(([value]) => value === statusFilter)?.[1] ?? "전체";
}

function parseTypeFilter(type?: string): AdminNotificationTypeFilter {
  return type === "ORDER_DELIVERED" ||
    type === "REFUND_REQUESTED" ||
    type === "REFUND_RESOLVED" ||
    type === "SELLER_INQUIRY"
    ? type
    : "ALL";
}

function getTypeFilterLabel(typeFilter: AdminNotificationTypeFilter) {
  return typeFilters.find(([value]) => value === typeFilter)?.[1] ?? "전체 유형";
}

function getNotificationsHref(
  statusFilter: AdminNotificationStatusFilter,
  typeFilter: AdminNotificationTypeFilter,
  page: number,
) {
  return buildHref("/admin/notifications", {
    status: statusFilter !== "ALL" ? statusFilter : undefined,
    type: typeFilter !== "ALL" ? typeFilter : undefined,
    page: page > 1 ? page : undefined,
  });
}
