import type { Metadata } from "next";
import { PolicyPage } from "@/components/PolicyPage";
import { policies } from "@/lib/policies";

export const metadata: Metadata = {
  title: "서비스 이용약관 | CodeSwap",
};

export default function TermsPage() {
  return <PolicyPage policy={policies.terms} />;
}
