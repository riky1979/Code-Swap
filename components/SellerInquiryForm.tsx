"use client";

import { Send } from "lucide-react";
import { useState } from "react";
import { ResultToast } from "@/components/ResultToast";

type SellerInquiryFormProps = {
  listingId?: string;
  listingTitle: string;
  orderId?: string;
  sellerName: string;
};

export function SellerInquiryForm({
  listingId,
  listingTitle,
  orderId,
  sellerName,
}: SellerInquiryFormProps) {
  const [contactEmail, setContactEmail] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<"idle" | "pending" | "success" | "error">("idle");
  const [notice, setNotice] = useState("문의 내용을 남기면 CodeSwap 이메일 채널로 접수됩니다.");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function submitInquiry() {
    setIsSubmitting(true);
    setStatus("pending");
    setNotice("판매자 문의를 접수하는 중입니다.");

    try {
      const response = await fetch("/api/inquiries/seller", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          listingId,
          listingTitle,
          sellerName,
          orderId,
          contactEmail,
          message,
        }),
      });
      const result = (await response.json()) as {
        error?: string;
        inquiryId?: string;
      };

      if (!response.ok || result.error) {
        setStatus("error");
        setNotice(result.error ?? "판매자 문의 접수에 실패했습니다.");
        return;
      }

      setStatus("success");
      setNotice(`판매자 문의가 접수되었습니다. 접수 ID: ${result.inquiryId}`);
      setMessage("");
    } catch {
      setStatus("error");
      setNotice("판매자 문의 접수에 실패했습니다.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="seller-inquiry-form">
      <label className="field">
        <span>회신 이메일</span>
        <input
          inputMode="email"
          placeholder="you@example.com"
          type="email"
          value={contactEmail}
          onChange={(event) => setContactEmail(event.target.value)}
        />
      </label>
      <label className="field">
        <span>문의 내용</span>
        <textarea
          maxLength={1000}
          rows={5}
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          placeholder="구매 전 확인할 점이나 실행 중 막힌 부분을 구체적으로 적어주세요."
        />
      </label>
      <button
        className="secondary-action"
        disabled={isSubmitting || message.trim().length < 10}
        type="button"
        onClick={submitInquiry}
      >
        문의 접수
        <Send size={17} />
      </button>
      <ResultToast status={status} title={getToastTitle(status)}>
        {notice}
      </ResultToast>
    </div>
  );
}

function getToastTitle(status: "idle" | "pending" | "success" | "error") {
  if (status === "success") {
    return "문의 접수 완료";
  }

  if (status === "error") {
    return "문의 접수 실패";
  }

  if (status === "pending") {
    return "문의 접수 중";
  }

  return "판매자 문의 안내";
}
