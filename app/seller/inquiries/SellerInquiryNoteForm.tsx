"use client";

import { Save } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

type SellerInquiryNoteFormProps = {
  inquiryId: string;
  initialNote: string;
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

export function SellerInquiryNoteForm({
  inquiryId,
  initialNote,
}: SellerInquiryNoteFormProps) {
  const router = useRouter();
  const [note, setNote] = useState(initialNote);
  const [message, setMessage] = useState("메모 저장 대기");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function saveNote() {
    setIsSubmitting(true);
    setMessage("메모 저장 중...");

    try {
      const authorization = await getAuthorizationHeader();
      const response = await fetch(`/api/seller/inquiries/${inquiryId}/note`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          ...(authorization ? { Authorization: authorization } : {}),
        },
        body: JSON.stringify({ note }),
      });
      const result = (await response.json()) as {
        error?: string;
        sellerNote?: string | null;
      };

      if (!response.ok || result.error) {
        setMessage(result.error ?? "메모 저장 실패");
        return;
      }

      setMessage(result.sellerNote ? "메모 저장 완료" : "메모 삭제 완료");
      router.refresh();
    } catch {
      setMessage("메모 저장 실패");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="review-actions">
      <label className="field">
        <span>판매자 메모</span>
        <textarea
          maxLength={1000}
          rows={4}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder="회신 내용, 확인할 항목, 후속 조치 메모를 남깁니다."
        />
      </label>
      <button
        className="secondary-action compact-action"
        disabled={isSubmitting}
        type="button"
        onClick={saveNote}
      >
        메모 저장
        <Save size={17} />
      </button>
      <p>{message}</p>
    </div>
  );
}
