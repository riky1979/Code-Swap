import type { Metadata } from "next";
import { PolicyPage } from "@/components/PolicyPage";
import { policies } from "@/lib/policies";

export const metadata: Metadata = {
  title: "판매자 이용 조건 | CodeSwap",
};

export default function SellerTermsPage() {
  return <PolicyPage policy={policies.sellerTerms} />;
}
