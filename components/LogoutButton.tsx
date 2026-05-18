"use client";

import { LogOut } from "lucide-react";
import { useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

export function LogoutButton() {
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function logout() {
    setIsSubmitting(true);

    const supabase = createSupabaseBrowserClient();
    await Promise.allSettled([
      fetch("/api/auth/session", { method: "DELETE" }),
      supabase ? supabase.auth.signOut() : Promise.resolve(),
    ]);

    window.location.assign("/login");
  }

  return (
    <button
      className="nav-button"
      disabled={isSubmitting}
      type="button"
      onClick={logout}
    >
      로그아웃
      <LogOut size={16} />
    </button>
  );
}
