"use client";

import { CheckCircle2, RotateCcw } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";
import type { SellerInquiry } from "@/lib/seller-listing-queries";

type SellerInquiryStatusButtonProps = {
  inquiryId: string;
  status: SellerInquiry["inquiryStatus"];
};

async function getAuthorizationHeader() {
  const supabase = createSupabaseBrowserClient();

  if (!supabase) {
    return null;
  }

  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;

  return token ? `Bearer ${token}` : null;
}

export function SellerInquiryStatusButton({
  inquiryId,
  status,
}: SellerInquiryStatusButtonProps) {
  const router = useRouter();
  const nextStatus = status === "RESOLVED" ? "OPEN" : "RESOLVED";
  const [message, setMessage] = useState("상태 변경 대기");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function updateStatus() {
    setIsSubmitting(true);
    setMessage("상태 변경 중...");

    try {
      const authorization = await getAuthorizationHeader();
      const response = await fetch(`/api/seller/inquiries/${inquiryId}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...(authorization ? { Authorization: authorization } : {}),
        },
        body: JSON.stringify({ status: nextStatus }),
      });
      const result = (await response.json()) as {
        error?: string;
        inquiryStatus?: SellerInquiry["inquiryStatus"];
      };

      if (!response.ok || result.error) {
        setMessage(result.error ?? "상태 변경 실패");
        return;
      }

      setMessage(`상태 변경 완료 · ${result.inquiryStatus}`);
      router.refresh();
    } catch {
      setMessage("상태 변경 실패");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="review-actions">
      <button
        className={nextStatus === "RESOLVED" ? "primary-action compact-action" : "secondary-action compact-action"}
        disabled={isSubmitting}
        type="button"
        onClick={updateStatus}
      >
        {nextStatus === "RESOLVED" ? "처리 완료" : "다시 열기"}
        {nextStatus === "RESOLVED" ? <CheckCircle2 size={17} /> : <RotateCcw size={17} />}
      </button>
      <p>{message}</p>
    </div>
  );
}
