import type { Metadata } from "next";
import { PolicyPage } from "@/components/PolicyPage";
import { policies } from "@/lib/policies";

export const metadata: Metadata = {
  title: "라이선스 | CodeSwap",
};

export default function LicensePage() {
  return <PolicyPage policy={policies.license} />;
}
