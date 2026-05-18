import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const accessTokenCookieName = "codeswap_access_token";

export function getAuthTokenFromRequest(request: Request) {
  const bearerToken = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");

  if (bearerToken) {
    return bearerToken;
  }

  return getCookieValue(request.headers.get("cookie"), accessTokenCookieName);
}

export async function resolveRequestUserId(
  request: Request,
  supabase: NonNullable<ReturnType<typeof createSupabaseAdminClient>>,
) {
  const token = getAuthTokenFromRequest(request);

  if (!token) {
    return null;
  }

  const { data, error } = await supabase.auth.getUser(token);

  if (error || !data.user) {
    return null;
  }

  const { data: profile } = await supabase
    .from("user_profiles")
    .select("id")
    .eq("id", data.user.id)
    .maybeSingle();

  return profile?.id ? (profile.id as string) : null;
}

export async function resolveRequestAdminId(
  request: Request,
  supabase: NonNullable<ReturnType<typeof createSupabaseAdminClient>>,
) {
  const token = getAuthTokenFromRequest(request);

  if (!token) {
    return null;
  }

  const { data, error } = await supabase.auth.getUser(token);

  if (error || !data.user) {
    return null;
  }

  const { data: profile } = await supabase
    .from("user_profiles")
    .select("id, role")
    .eq("id", data.user.id)
    .maybeSingle();

  return profile?.id && profile.role === "ADMIN" ? (profile.id as string) : null;
}

function getCookieValue(cookieHeader: string | null, name: string) {
  if (!cookieHeader) {
    return null;
  }

  const cookie = cookieHeader
    .split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(`${name}=`));

  return cookie ? decodeURIComponent(cookie.slice(name.length + 1)) : null;
}
