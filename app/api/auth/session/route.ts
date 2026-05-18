import { NextResponse } from "next/server";
import { accessTokenCookieName } from "@/lib/auth/request";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const accessTokenMaxAgeSeconds = 60 * 60;

export async function POST(request: Request) {
  const supabase = createSupabaseAdminClient();
  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");

  if (!supabase || !token) {
    return NextResponse.json({ error: "AUTH_SESSION_UNAVAILABLE" }, { status: 401 });
  }

  const { data, error } = await supabase.auth.getUser(token);

  if (error || !data.user) {
    return NextResponse.json({ error: "INVALID_AUTH_SESSION" }, { status: 401 });
  }

  const response = NextResponse.json({ userId: data.user.id });
  response.cookies.set(accessTokenCookieName, token, {
    httpOnly: true,
    maxAge: accessTokenMaxAgeSeconds,
    path: "/",
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });

  return response;
}

export async function DELETE() {
  const response = NextResponse.json({ cleared: true });
  response.cookies.set(accessTokenCookieName, "", {
    httpOnly: true,
    maxAge: 0,
    path: "/",
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });

  return response;
}
