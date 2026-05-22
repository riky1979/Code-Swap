import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { policyLinks } from "@/lib/policy-copy";
import type { PolicyDocument } from "@/lib/policies";

type PolicyPageProps = {
  policy: PolicyDocument;
};

export function PolicyPage({ policy }: PolicyPageProps) {
  return (
    <main className="policy-shell">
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

      <section className="policy-hero">
        <p className="eyebrow">{policy.eyebrow}</p>
        <h1>{policy.title}</h1>
        <p>{policy.description}</p>
        <span>최종 수정일: {policy.updatedAt}</span>
      </section>

      <section className="policy-document">
        {policy.sections.map((section) => (
          <article className="policy-section" key={section.title}>
            <h2>{section.title}</h2>
            <ul>
              {section.items.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </article>
        ))}
      </section>

      <nav className="policy-cross-links" aria-label="정책 문서">
        {policyLinks.map((link) => (
          <Link key={link.href} href={link.href}>
            {link.label}
          </Link>
        ))}
      </nav>
    </main>
  );
}
