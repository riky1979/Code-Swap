import {
  AlertTriangle,
  ArrowLeft,
  Clock3,
  Inbox,
  Mail,
  MessageSquareText,
  PackageSearch,
} from "lucide-react";
import Link from "next/link";
import { ListStateSummary } from "@/components/ListStateSummary";
import { PaginationNav } from "@/components/PaginationNav";
import { requireSellerAccess } from "@/lib/auth/server";
import { paginateItems, parsePageNumber } from "@/lib/pagination";
import {
  getSellerInquiries,
  getSellerInquirySummary,
  SellerInquiry,
} from "@/lib/seller-listing-queries";
import {
  getSellerInquiryOperationalSla,
  type OperationalSlaStatus,
} from "@/lib/operations-sla";
import { buildHref } from "@/lib/url-query";
import { SellerInquiryNoteForm } from "./SellerInquiryNoteForm";
import { SellerInquiryStatusButton } from "./SellerInquiryStatusButton";

export const metadata = {
  title: "판매자 문의 내역 | CodeSwap",
  description: "CodeSwap 판매자 문의 접수 내역",
};

type SellerInquiriesPageProps = {
  searchParams: Promise<{
    page?: string;
    status?: string;
  }>;
};

const dateFormatter = new Intl.DateTimeFormat("ko-KR", {
  dateStyle: "medium",
  timeStyle: "short",
});
const pageSize = 5;

const statusLabel: Record<SellerInquiry["notificationStatus"], string> = {
  PENDING: "접수됨",
  SENT: "전달 완료",
  FAILED: "전달 실패",
  DEAD: "전달 중단",
};

type SellerInquiryStatusFilter = "ALL" | SellerInquiry["inquiryStatus"];

const inquiryStatusFilters = [
  ["ALL", "전체"],
  ["OPEN", "미처리"],
  ["RESOLVED", "처리 완료"],
] satisfies [SellerInquiryStatusFilter, string][];

export default async function SellerInquiriesPage({
  searchParams,
}: SellerInquiriesPageProps) {
  const { page, status } = await searchParams;
  const pageNumber = parsePageNumber(page);
  const statusFilter = parseInquiryStatusFilter(status);
  const seller = await requireSellerAccess("/seller/inquiries");
  const inquiries = await getSellerInquiries(seller.id);
  const now = new Date();
  const summary = getSellerInquirySummary(inquiries, now);
  const filteredInquiries = filterSellerInquiries(inquiries, statusFilter);
  const inquiryPage = paginateItems(filteredInquiries, pageNumber, pageSize);
  const activeListFilters = [
    statusFilter !== "ALL" ? `처리 상태: ${getInquiryStatusFilterLabel(statusFilter)}` : null,
  ].filter((label): label is string => Boolean(label));

  return (
    <main className="admin-shell">
      <header className="detail-nav">
        <Link className="back-link" href="/seller">
          <ArrowLeft size={18} />
          내 상품 관리
        </Link>
        <Link className="brand compact" href="/">
          <span className="brand-mark">CS</span>
          <span>CodeSwap</span>
        </Link>
      </header>

      <section className="admin-heading">
        <p className="eyebrow">SELLER INQUIRIES</p>
        <h1>판매자 문의 내역</h1>
        <p>
          상품 상세와 구매 자료 상세에서 접수된 판매자 문의를 확인합니다.
          미처리 문의는 영업일 기준 2일 이내 응답을 권장합니다.
        </p>
      </section>

      <section className="admin-stats" aria-label="Seller inquiry summary">
        <article>
          <Inbox size={20} />
          <p>전체 문의</p>
          <strong>{summary.totalCount}건</strong>
        </article>
        <article>
          <Mail size={20} />
          <p>미처리</p>
          <strong>{summary.openCount}건</strong>
        </article>
        <article>
          <MessageSquareText size={20} />
          <p>처리 완료</p>
          <strong>{summary.resolvedCount}건</strong>
        </article>
        <article>
          <Clock3 size={20} />
          <p>응답 권장</p>
          <strong>2영업일</strong>
        </article>
        <article>
          <AlertTriangle size={20} />
          <p>SLA 초과</p>
          <strong>{summary.slaOverdueCount}건</strong>
        </article>
      </section>

      <section className="admin-panel">
        <div className="section-heading">
          <Clock3 size={20} />
          <h2>응답 기준</h2>
        </div>
        <p className="admin-empty">
          미처리 문의는 영업일 기준 2일 이내에 답변하거나, 확인 중인 경우 내부 메모를
          남겨 운영자가 진행 상황을 볼 수 있게 합니다. 환불 요청과 연결된 문의는
          운영자 검토 전에 우선 확인해주세요.
        </p>
      </section>

      <nav className="status-filter" aria-label="판매자 문의 상태 필터">
        {inquiryStatusFilters.map(([value, label]) => (
          <Link
            className={statusFilter === value ? "chip selected" : "chip"}
            href={getSellerInquiriesHref(1, value)}
            key={value}
          >
            {label}
          </Link>
        ))}
      </nav>

      <ListStateSummary activeFilters={activeListFilters} page={inquiryPage} />

      <section className="review-queue">
        {inquiryPage.items.map((inquiry) => {
          const sla = getSellerInquiryOperationalSla(
            inquiry.inquiryStatus,
            inquiry.createdAt,
            now,
          );

          return (
            <article className="review-card" key={inquiry.id}>
              <div className="review-card-main">
                <div>
                  <p className="listing-type">{statusLabel[inquiry.notificationStatus]}</p>
                  <h2>{inquiry.listingTitle}</h2>
                  <p>{inquiry.message}</p>
                </div>
                <dl className="review-meta">
                  <div>
                    <dt>문의자 이메일</dt>
                    <dd>{inquiry.contactEmail ?? "미기재"}</dd>
                  </div>
                  <div>
                    <dt>주문 ID</dt>
                    <dd>{inquiry.orderId ?? "구매 전 문의"}</dd>
                  </div>
                  <div>
                    <dt>상품 ID</dt>
                    <dd>{inquiry.listingId ?? "title fallback"}</dd>
                  </div>
                  <div>
                    <dt>접수일</dt>
                    <dd>{dateFormatter.format(new Date(inquiry.createdAt))}</dd>
                  </div>
                  <div>
                    <dt>상태 변경 이력</dt>
                    <dd>접수 → {inquiryStatusLabel[inquiry.inquiryStatus]}</dd>
                  </div>
                  <div>
                    <dt>SLA 기준</dt>
                    <dd>
                      {sla.label} {sla.elapsedBusinessDays}/{sla.targetBusinessDays}영업일
                    </dd>
                  </div>
                  <div>
                    <dt>판매자 메모</dt>
                    <dd>{inquiry.sellerNote ?? "미작성"}</dd>
                  </div>
                </dl>
                <div className="review-check-grid">
                  <span className={inquiryStatusClassName(inquiry.inquiryStatus)}>
                    {inquiryStatusLabel[inquiry.inquiryStatus]}
                  </span>
                  <span className={statusClassName(inquiry.notificationStatus)}>
                    {inquiry.notificationStatus}
                  </span>
                  <span className="review-check ok">{inquiry.sellerName}</span>
                  <span className={slaClassName(sla)}>
                    {sla.isOverdue ? "SLA 초과" : sla.isDueSoon ? "SLA 임박" : "SLA 정상"}
                  </span>
                  {inquiry.providerError ? (
                    <span className="review-check missing">provider 오류</span>
                  ) : null}
                </div>
                {inquiry.providerError ? (
                  <p className="payment-note error">{inquiry.providerError}</p>
                ) : null}
              </div>

              <aside className="review-side">
                <div className="review-score">
                  <Inbox size={20} />
                  <span>전달 상태</span>
                  <strong>{statusLabel[inquiry.notificationStatus]}</strong>
                </div>
                <div className="review-score">
                  <Clock3 size={20} />
                  <span>{sla.label}</span>
                  <strong>{sla.elapsedBusinessDays}/{sla.targetBusinessDays}영업일</strong>
                </div>
                {inquiry.resolvedAt ? (
                  <div className="review-score">
                    <MessageSquareText size={20} />
                    <span>처리일</span>
                    <strong>{dateFormatter.format(new Date(inquiry.resolvedAt))}</strong>
                  </div>
                ) : null}
                {inquiry.sellerNoteUpdatedAt ? (
                  <div className="review-score">
                    <MessageSquareText size={20} />
                    <span>메모 수정일</span>
                    <strong>{dateFormatter.format(new Date(inquiry.sellerNoteUpdatedAt))}</strong>
                  </div>
                ) : null}
                <SellerInquiryNoteForm
                  inquiryId={inquiry.id}
                  initialNote={inquiry.sellerNote ?? ""}
                />
                <SellerInquiryStatusButton
                  inquiryId={inquiry.id}
                  status={inquiry.inquiryStatus}
                />
                <Link className="secondary-action" href="/seller">
                  상품 관리로 이동
                  <PackageSearch size={17} />
                </Link>
              </aside>
            </article>
          );
        })}
        <PaginationNav
          ariaLabel="판매자 문의 페이지"
          getHref={(targetPage) => getSellerInquiriesHref(targetPage, statusFilter)}
          page={inquiryPage}
        />
        {filteredInquiries.length === 0 ? (
          <section className="admin-panel">
            <div className="section-heading">
              <Inbox size={20} />
              <h2>
                {inquiries.length === 0
                  ? "접수된 판매자 문의가 없습니다"
                  : "조건에 맞는 판매자 문의가 없습니다"}
              </h2>
            </div>
            <p className="admin-empty">
              {inquiries.length === 0
                ? "상품 상세에서 문의가 접수되면 이 화면에 표시됩니다."
                : "문의 처리 상태 필터를 조정하세요."}
            </p>
          </section>
        ) : null}
      </section>
    </main>
  );
}

const inquiryStatusLabel: Record<SellerInquiry["inquiryStatus"], string> = {
  OPEN: "미처리",
  RESOLVED: "처리 완료",
};

function inquiryStatusClassName(status: SellerInquiry["inquiryStatus"]) {
  return status === "RESOLVED" ? "review-check ok" : "review-check pending";
}

function statusClassName(status: SellerInquiry["notificationStatus"]) {
  if (status === "SENT") {
    return "review-check ok";
  }

  if (status === "FAILED" || status === "DEAD") {
    return "review-check missing";
  }

  return "review-check pending";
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

function parseInquiryStatusFilter(status?: string): SellerInquiryStatusFilter {
  return status === "OPEN" || status === "RESOLVED" ? status : "ALL";
}

function filterSellerInquiries(
  inquiries: SellerInquiry[],
  statusFilter: SellerInquiryStatusFilter,
) {
  return statusFilter === "ALL"
    ? inquiries
    : inquiries.filter((inquiry) => inquiry.inquiryStatus === statusFilter);
}

function getInquiryStatusFilterLabel(statusFilter: SellerInquiryStatusFilter) {
  return inquiryStatusFilters.find(([value]) => value === statusFilter)?.[1] ?? "전체";
}

function getSellerInquiriesHref(page: number, statusFilter: SellerInquiryStatusFilter) {
  return buildHref("/seller/inquiries", {
    status: statusFilter !== "ALL" ? statusFilter : undefined,
    page: page > 1 ? page : undefined,
  });
}
