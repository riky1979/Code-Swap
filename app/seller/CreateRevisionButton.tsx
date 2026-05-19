"use client";

import { GitBranchPlus } from "lucide-react";
import { useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

type CreateRevisionButtonProps = {
  listingId: string;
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

export function CreateRevisionButton({ listingId }: CreateRevisionButtonProps) {
  const [message, setMessage] = useState("");
  const [isCreating, setIsCreating] = useState(false);

  async function createRevision() {
    setIsCreating(true);
    setMessage("개정 초안을 만드는 중입니다.");

    try {
      const authorization = await getAuthorizationHeader();
      const response = await fetch(`/api/listings/${listingId}/revision`, {
        method: "POST",
        headers: {
          ...(authorization ? { Authorization: authorization } : {}),
        },
      });
      const result = (await response.json()) as {
        draftId?: string;
        error?: string;
      };

      if (!response.ok || !result.draftId) {
        setMessage(result.error ?? "개정 초안을 만들 수 없습니다.");
        return;
      }

      window.location.href = `/sell?listingId=${result.draftId}`;
    } catch {
      setMessage("개정 초안을 만들 수 없습니다.");
    } finally {
      setIsCreating(false);
    }
  }

  return (
    <div className="revision-action">
      <button
        className="secondary-action"
        disabled={isCreating}
        type="button"
        onClick={createRevision}
      >
        {isCreating ? "생성 중" : "개정 초안 만들기"}
        <GitBranchPlus size={17} />
      </button>
      {message ? <p className="payment-note">{message}</p> : null}
    </div>
  );
}
