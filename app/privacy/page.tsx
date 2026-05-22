import type { Metadata } from "next";
import { PolicyPage } from "@/components/PolicyPage";
import { policies } from "@/lib/policies";

export const metadata: Metadata = {
  title: "개인정보 처리방침 | CodeSwap",
};

export default function PrivacyPage() {
  return <PolicyPage policy={policies.privacy} />;
}
