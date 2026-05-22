"use client";

import { FileText } from "lucide-react";
import { useEffect, useState } from "react";
import { MarkdownContent } from "@/components/MarkdownContent";
import { LibraryAsset } from "@/lib/library-queries";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

type AssetContentPreviewProps = {
  assets: LibraryAsset[];
};

type ContentState = {
  status: "idle" | "loading" | "success" | "error";
  content: string;
  message: string;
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

export function AssetContentPreview({ assets }: AssetContentPreviewProps) {
  const [selectedAssetId, setSelectedAssetId] = useState(assets[0]?.id ?? "");
  const selectedAsset = assets.find((asset) => asset.id === selectedAssetId);
  const [contentState, setContentState] = useState<ContentState>({
    status: assets.length > 0 ? "loading" : "idle",
    content: "",
    message: assets.length > 0 ? "문서 본문을 불러오는 중입니다." : "표시할 문서가 없습니다.",
  });

  useEffect(() => {
    if (!selectedAssetId) {
      return;
    }

    let isActive = true;

    async function loadContent() {
      setContentState({
        status: "loading",
        content: "",
        message: "문서 본문을 불러오는 중입니다.",
      });

      try {
        const authorization = await getAuthorizationHeader();
        const response = await fetch(`/api/assets/${selectedAssetId}/content`, {
          headers: {
            ...(authorization ? { Authorization: authorization } : {}),
          },
        });
        const result = (await response.json()) as { content?: string; error?: string };
        const redactedSecrets =
          "redactedSecrets" in result && result.redactedSecrets === true;

        if (!isActive) {
          return;
        }

        if (!response.ok || !result.content) {
          setContentState({
            status: "error",
            content: "",
            message: result.error ?? "문서 본문을 불러올 수 없습니다.",
          });
          return;
        }

        setContentState({
          status: "success",
          content: result.content,
          message: redactedSecrets
            ? "문서 본문을 불러왔습니다. secret-like 값은 숨김 처리했습니다."
            : "문서 본문을 불러왔습니다.",
        });
      } catch (error) {
        if (!isActive) {
          return;
        }

        setContentState({
          status: "error",
          content: "",
          message: error instanceof Error ? error.message : "문서 본문을 불러올 수 없습니다.",
        });
      }
    }

    void loadContent();

    return () => {
      isActive = false;
    };
  }, [selectedAssetId]);

  if (assets.length === 0) {
    return (
      <div className="content-preview-empty">
        <FileText size={20} />
        <p>README, Setup Guide, .env.example 파일이 업로드되면 이 영역에 표시됩니다.</p>
      </div>
    );
  }

  return (
    <div className="content-preview">
      <div className="content-tabs" aria-label="문서 선택">
        {assets.map((asset) => (
          <button
            className={asset.id === selectedAssetId ? "active" : ""}
            key={asset.id}
            type="button"
            onClick={() => setSelectedAssetId(asset.id)}
          >
            {asset.fileName}
          </button>
        ))}
      </div>
      <p className={`content-status ${contentState.status}`}>{contentState.message}</p>
      {contentState.content && selectedAsset ? (
        isMarkdownAsset(selectedAsset) ? (
          <MarkdownContent className="content-preview-markdown" markdown={contentState.content} />
        ) : (
          <pre>{contentState.content}</pre>
        )
      ) : null}
    </div>
  );
}

function isMarkdownAsset(asset: LibraryAsset) {
  return (
    asset.contentType === "text/markdown" ||
    asset.fileName.toLowerCase().endsWith(".md")
  );
}
