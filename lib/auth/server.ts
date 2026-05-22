import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { accessTokenCookieName } from "@/lib/auth/request";
import { canUseRuntimeMockFallback } from "@/lib/runtime-guards";
import { createSupabasePublicClient, createSupabaseUserClient } from "@/lib/supabase/client";

export type ServerAuthProfile = {
  id: string;
  role: "USER" | "ADMIN";
};

export async function requireSellerAccess(nextPath: string): Promise<ServerAuthProfile> {
  const profile = await getServerAuthProfile(nextPath);

  if (profile) {
    return profile;
  }

  if (!canUseRuntimeMockFallback()) {
    redirectToLogin(nextPath, "config");
  }

  return {
    id: process.env.CODESWAP_DEV_SELLER_ID ?? "mock-seller",
    role: "USER",
  };
}

export async function requireBuyerAccess(nextPath: string): Promise<ServerAuthProfile> {
  const profile = await getServerAuthProfile(nextPath);

  if (profile) {
    return profile;
  }

  if (!canUseRuntimeMockFallback()) {
    redirectToLogin(nextPath, "config");
  }

  return {
    id: process.env.CODESWAP_DEV_BUYER_ID ?? "mock-buyer",
    role: "USER",
  };
}

export async function requireAdminAccess(nextPath: string): Promise<ServerAuthProfile> {
  const profile = await getServerAuthProfile(nextPath);

  if (!profile) {
    if (!canUseRuntimeMockFallback()) {
      redirectToLogin(nextPath, "config");
    }

    return {
      id: process.env.CODESWAP_DEV_ADMIN_ID ?? "mock-admin",
      role: "ADMIN",
    };
  }

  if (profile.role !== "ADMIN") {
    redirectToForbidden("admin", nextPath);
  }

  return profile;
}

export function redirectToForbidden(reason: "admin" | "purchase", nextPath: string): never {
  const searchParams = new URLSearchParams({
    reason,
    next: nextPath,
  });

  redirect(`/forbidden?${searchParams.toString()}`);
}

async function getServerAuthProfile(nextPath: string): Promise<ServerAuthProfile | null> {
  const supabase = createSupabasePublicClient();

  if (!supabase) {
    return null;
  }

  const cookieStore = await cookies();
  const token = cookieStore.get(accessTokenCookieName)?.value;

  if (!token) {
    redirectToLogin(nextPath);
  }

  const { data, error } = await supabase.auth.getUser(token);

  if (error || !data.user) {
    redirectToLogin(nextPath, "expired");
  }

  const userSupabase = createSupabaseUserClient(token);

  if (!userSupabase) {
    return null;
  }

  const { data: profile } = await userSupabase
    .from("user_profiles")
    .select("id, role")
    .eq("id", data.user.id)
    .maybeSingle();

  if (!profile?.id) {
    redirectToLogin(nextPath, "expired");
  }

  return {
    id: profile.id as string,
    role: profile.role === "ADMIN" ? "ADMIN" : "USER",
  };
}

function redirectToLogin(nextPath: string, reason?: "expired" | "config"): never {
  const searchParams = new URLSearchParams({ next: nextPath });

  if (reason) {
    searchParams.set("reason", reason);
  }

  redirect(`/login?${searchParams.toString()}`);
}
