import type { Metadata } from "next";
import { PolicyPage } from "@/components/PolicyPage";
import { policies } from "@/lib/policies";

export const metadata: Metadata = {
  title: "고객지원 | CodeSwap",
};

export default function SupportPage() {
  return <PolicyPage policy={policies.support} />;
}
