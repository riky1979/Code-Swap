import type { Metadata } from "next";
import { PolicyPage } from "@/components/PolicyPage";
import { policies } from "@/lib/policies";

export const metadata: Metadata = {
  title: "환불 정책 | CodeSwap",
};

export default function RefundPolicyPage() {
  return <PolicyPage policy={policies.refund} />;
}
