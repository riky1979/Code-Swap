"use client";

import { Download } from "lucide-react";
import { useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

type EvidenceDownloadButtonProps = {
  assetId: string;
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

export function EvidenceDownloadButton({ assetId }: EvidenceDownloadButtonProps) {
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  async function downloadEvidence() {
    setErrorMessage("");
    setIsLoading(true);

    try {
      const authorization = await getAuthorizationHeader();
      const response = await fetch(`/api/assets/${assetId}/signed-url`, {
        headers: {
          ...(authorization ? { Authorization: authorization } : {}),
        },
      });
      const result = (await response.json()) as { signedUrl?: string; error?: string };

      if (!response.ok || !result.signedUrl) {
        throw new Error(result.error ?? "증빙 다운로드 URL을 만들 수 없습니다.");
      }

      window.open(result.signedUrl, "_blank", "noopener,noreferrer");
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "증빙을 열 수 없습니다.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="download-action">
      <button
        className="secondary-action compact-action"
        disabled={isLoading}
        type="button"
        onClick={downloadEvidence}
      >
        {isLoading ? "URL 생성 중" : "증빙 열기"}
        <Download size={17} />
      </button>
      {errorMessage ? <p className="payment-note error">{errorMessage}</p> : null}
    </div>
  );
}
