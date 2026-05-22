import {
  ArrowLeft,
  ArrowUpRight,
  ClipboardCheck,
  FileText,
  Mail,
  PackageCheck,
  ShieldCheck,
} from "lucide-react";
import Link from "next/link";
import { getSellerContactEmail } from "@/lib/seller-contact";

export const metadata = {
  title: "판매자 신청 | CodeSwap",
  description: "CodeSwap 유료 베타 판매자 신청 안내",
};

const applicationFields = [
  "이름 또는 표시 이름",
  "이메일",
  "GitHub 프로필 URL",
  "판매 후보 상품명과 상품 유형",
  "기술 스택",
  "데모 URL 또는 스크린샷",
  "예상 판매 가격",
  "Launch Pack 자료 준비 여부",
  "판매 권리와 외부 자산 사용 여부",
  "구매자 문의 응답 가능 여부",
  "개인/사업자 여부",
];

const scoreItems = [
  ["실행 가능성", "30점"],
  ["Launch Pack 준비도", "25점"],
  ["권리/라이선스 명확성", "20점"],
  ["초기 카테고리 적합성", "15점"],
  ["문의 응답 가능성", "10점"],
];

const processSteps = [
  "신청 폼 제출",
  "운영자 1차 검토",
  "70점 이상 승인, 50~69점 보완 요청, 50점 미만 보류",
  "승인 판매자에게 상품 등록 안내",
  "상품 초안 작성 후 운영자 검토",
];

export default function SellerApplyPage() {
  const supportEmail = getSellerContactEmail();
  const applicationUrl = process.env.CODESWAP_SELLER_APPLICATION_URL?.trim();
  const applicationHref = applicationUrl || buildFallbackMailto(supportEmail);
  const isExternalForm = Boolean(applicationUrl);

  return (
    <main className="admin-shell">
      <header className="detail-nav">
        <Link className="back-link" href="/">
          <ArrowLeft size={18} />
          마켓으로 돌아가기
        </Link>
        <Link className="brand compact" href="/">
          <span className="brand-mark">CS</span>
          <span>CodeSwap</span>
        </Link>
      </header>

      <section className="admin-heading seller-apply-hero">
        <p className="eyebrow">SELLER APPLICATION</p>
        <h1>유료 베타 판매자 신청</h1>
        <p>
          CodeSwap v1은 신청 폼을 열어두고 운영자가 수동으로 승인합니다. 승인된
          판매자는 Launch Pack 기준에 맞춰 상품 초안을 작성한 뒤 검토를 요청할 수
          있습니다.
        </p>
        <div className="seller-apply-actions">
          <a
            className="primary-action"
            href={applicationHref}
            rel={isExternalForm ? "noreferrer" : undefined}
            target={isExternalForm ? "_blank" : undefined}
          >
            {isExternalForm ? "판매자 신청 폼 열기" : "이메일로 신청 문의"}
            {isExternalForm ? <ArrowUpRight size={18} /> : <Mail size={18} />}
          </a>
          <Link className="secondary-action" href="/seller-terms">
            판매자 이용 조건
            <ArrowUpRight size={17} />
          </Link>
        </div>
      </section>

      <section className="admin-stats" aria-label="판매자 신청 기준">
        <article>
          <ClipboardCheck size={20} />
          <p>승인 기준</p>
          <strong>70점 이상</strong>
        </article>
        <article>
          <FileText size={20} />
          <p>보완 구간</p>
          <strong>50~69점</strong>
        </article>
        <article>
          <Mail size={20} />
          <p>응답 기준</p>
          <strong>2영업일</strong>
        </article>
      </section>

      <section className="seller-apply-grid">
        <article className="admin-panel seller-apply-panel">
          <div className="section-heading">
            <PackageCheck size={20} />
            <h2>신청 폼 필수 항목</h2>
          </div>
          <ul className="seller-apply-list">
            {applicationFields.map((field) => (
              <li key={field}>
                <span>{field}</span>
              </li>
            ))}
          </ul>
        </article>

        <article className="admin-panel seller-apply-panel">
          <div className="section-heading">
            <ShieldCheck size={20} />
            <h2>승인 점수표</h2>
          </div>
          <dl className="seller-apply-score">
            {scoreItems.map(([label, score]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{score}</dd>
              </div>
            ))}
          </dl>
        </article>
      </section>

      <section className="admin-panel seller-apply-flow">
        <div className="section-heading">
          <ClipboardCheck size={20} />
          <h2>신청 후 흐름</h2>
        </div>
        <ol>
          {processSteps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <p>
          외부 신청 폼 링크가 열리지 않으면 {supportEmail}로 판매 후보 상품과
          GitHub 프로필을 보내주세요.
        </p>
      </section>
    </main>
  );
}

function buildFallbackMailto(supportEmail: string) {
  const params = new URLSearchParams({
    subject: "[CodeSwap 판매자 신청]",
    body: [
      "안녕하세요. CodeSwap 유료 베타 판매자 신청을 문의합니다.",
      "",
      "이름 또는 표시 이름:",
      "GitHub 프로필 URL:",
      "판매 후보 상품명:",
      "상품 유형:",
      "기술 스택:",
      "데모 URL 또는 스크린샷:",
      "예상 판매 가격:",
      "Launch Pack 자료 준비 여부:",
      "판매 권리와 외부 자산 사용 여부:",
      "구매자 문의 응답 가능 여부:",
      "개인/사업자 여부:",
    ].join("\n"),
  });

  return `mailto:${supportEmail}?${params.toString()}`;
}
