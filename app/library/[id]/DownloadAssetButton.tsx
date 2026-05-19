"use client";

import { Download } from "lucide-react";
import { useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

type DownloadAssetButtonProps = {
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

export function DownloadAssetButton({ assetId }: DownloadAssetButtonProps) {
  const [errorMessage, setErrorMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  async function downloadAsset() {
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
        throw new Error(result.error ?? "다운로드 URL을 만들 수 없습니다.");
      }

      window.open(result.signedUrl, "_blank", "noopener,noreferrer");
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : "다운로드를 시작할 수 없습니다.");
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="download-action">
      <button
        className="primary-action"
        disabled={isLoading}
        type="button"
        onClick={downloadAsset}
      >
        {isLoading ? "URL 생성 중" : "다운로드"}
        <Download size={18} />
      </button>
      {errorMessage ? <p className="payment-note error">{errorMessage}</p> : null}
    </div>
  );
}
