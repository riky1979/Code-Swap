import { NextResponse } from "next/server";
import {
  canUseRuntimeMockFallback,
  getProductionConfigError,
} from "@/lib/runtime-guards";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

type UserProfileUpdate = {
  email: string;
  display_name: string;
  github_username: string | null;
  avatar_url: string | null;
};

export async function POST(request: Request) {
  const supabase = createSupabaseAdminClient();

  if (!supabase) {
    if (!canUseRuntimeMockFallback()) {
      return NextResponse.json(
        getProductionConfigError("profile_sync", [
          "NEXT_PUBLIC_SUPABASE_URL",
          "SUPABASE_SERVICE_ROLE_KEY",
        ]),
        { status: 500 },
      );
    }

    return NextResponse.json({
      mode: "mock",
      profileSynced: false,
      message: "Supabase service role config is missing.",
    });
  }

  const token = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");

  if (!token) {
    return NextResponse.json({ error: "AUTH_REQUIRED" }, { status: 401 });
  }

  const { data, error } = await supabase.auth.getUser(token);

  if (error || !data.user) {
    return NextResponse.json({ error: error?.message ?? "USER_NOT_FOUND" }, { status: 401 });
  }

  const profile = mapUserProfile(data.user);
  const { data: existingProfile, error: selectError } = await supabase
    .from("user_profiles")
    .select("id")
    .eq("id", data.user.id)
    .maybeSingle();

  if (selectError) {
    return NextResponse.json({ error: selectError.message }, { status: 500 });
  }

  const result = existingProfile
    ? await supabase
        .from("user_profiles")
        .update(profile)
        .eq("id", data.user.id)
        .select("id")
        .single()
    : await supabase
        .from("user_profiles")
        .insert({
          id: data.user.id,
          ...profile,
        })
        .select("id")
        .single();

  if (result.error || !result.data) {
    return NextResponse.json(
      { error: result.error?.message ?? "PROFILE_SYNC_FAILED" },
      { status: 500 },
    );
  }

  return NextResponse.json({
    mode: "supabase",
    profileSynced: true,
    profileId: result.data.id,
  });
}

function mapUserProfile(user: {
  id: string;
  email?: string;
  user_metadata?: Record<string, unknown>;
}): UserProfileUpdate {
  const metadata = user.user_metadata ?? {};
  const githubUsername = getString(metadata.user_name) ?? getString(metadata.preferred_username);
  const displayName =
    getString(metadata.name) ??
    getString(metadata.full_name) ??
    githubUsername ??
    user.email ??
    `user-${user.id.slice(0, 8)}`;

  return {
    email: user.email ?? `${user.id}@users.codeswap.local`,
    display_name: displayName,
    github_username: githubUsername,
    avatar_url: getString(metadata.avatar_url),
  };
}

function getString(value: unknown) {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}
