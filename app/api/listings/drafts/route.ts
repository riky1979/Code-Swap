import { NextResponse } from "next/server";
import { resolveRequestUserId } from "@/lib/auth/request";
import {
  STANDARD_LICENSE_SUMMARY,
  STANDARD_REFUND_SUMMARY,
} from "@/lib/policy-copy";
import {
  canUseRuntimeMockFallback,
  getProductionConfigError,
} from "@/lib/runtime-guards";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

type DraftPayload = {
  draftId?: string;
  listingType?: "CODE_PACK" | "MVP_PACK";
  fields?: {
    title?: string;
    slug?: string;
    shortDescription?: string;
    description?: string;
    setupMinutes?: string;
    monthlyCostMin?: string;
    monthlyCostMax?: string;
    commands?: string;
    demoUrl?: string;
    envKey?: string;
    envPurpose?: string;
    envService?: string;
    priceKrw?: string;
  };
  selectedTags?: string[];
  launchChecks?: boolean[];
};

const editableStatuses = new Set(["DRAFT", "NEEDS_CHANGES"]);

export async function POST(request: Request) {
  const payload = (await request.json()) as DraftPayload;
  const validationError = validatePayload(payload);

  if (validationError) {
    return NextResponse.json({ error: validationError }, { status: 400 });
  }

  const supabase = createSupabaseAdminClient();
  const sellerId = supabase ? await resolveSellerId(request, supabase) : null;

  if (!supabase || !sellerId) {
    if (!canUseRuntimeMockFallback()) {
      return NextResponse.json(
        !supabase
          ? getProductionConfigError("listing_draft_save", [
              "NEXT_PUBLIC_SUPABASE_URL",
              "SUPABASE_SERVICE_ROLE_KEY",
            ])
          : { error: "SELLER_REQUIRED" },
        { status: !supabase ? 500 : 401 },
      );
    }

    return NextResponse.json({
      draftId: payload.draftId ?? crypto.randomUUID(),
      mode: "mock",
      savedAt: new Date().toISOString(),
    message:
        "Supabase write config or seller session is missing. Draft was validated but not persisted.",
    });
  }

  const fields = payload.fields ?? {};
  const draftId = payload.draftId;

  if (draftId) {
    const editableError = await validateEditableListing(supabase, draftId, sellerId);

    if (editableError) {
      return NextResponse.json(
        { error: editableError.error, status: editableError.status },
        { status: editableError.httpStatus },
      );
    }
  }

  const listingRow = {
    seller_id: sellerId,
    type: payload.listingType,
    status: "DRAFT",
    title: valueOrDraft(fields.title, "Untitled Launch Pack"),
    slug: valueOrDraft(fields.slug, `draft-${crypto.randomUUID().slice(0, 8)}`),
    short_description: valueOrDraft(
      fields.shortDescription,
      "Draft listing description",
    ),
    description_md: valueOrDraft(fields.description, "Draft listing description"),
    price_krw: toInteger(fields.priceKrw, 0),
    demo_url: emptyToNull(fields.demoUrl),
    estimated_setup_minutes: toIntegerOrNull(fields.setupMinutes),
    estimated_monthly_cost_min_krw: toIntegerOrNull(fields.monthlyCostMin),
    estimated_monthly_cost_max_krw: toIntegerOrNull(fields.monthlyCostMax),
    launch_pack_score: (payload.launchChecks ?? []).filter(Boolean).length,
    license_summary: STANDARD_LICENSE_SUMMARY,
    refund_summary: STANDARD_REFUND_SUMMARY,
  };

  const listingResult = draftId
    ? await supabase
        .from("listings")
        .update(listingRow)
        .eq("id", draftId)
        .eq("seller_id", sellerId)
        .select("id")
        .single()
    : await supabase.from("listings").insert(listingRow).select("id").single();

  if (listingResult.error || !listingResult.data) {
    return NextResponse.json(
      { error: listingResult.error?.message ?? "Failed to save draft." },
      { status: 500 },
    );
  }

  const listingId = listingResult.data.id as string;
  const tagError = await replaceTags(supabase, listingId, payload.selectedTags ?? []);
  const envError = await replaceEnvVar(supabase, listingId, fields);
  const checkError = await upsertLaunchChecks(
    supabase,
    listingId,
    payload.launchChecks ?? [],
    fields,
  );

  const persistenceError = tagError ?? envError ?? checkError;

  if (persistenceError) {
    return NextResponse.json({ error: persistenceError }, { status: 500 });
  }

  return NextResponse.json({
    draftId: listingId,
    mode: "supabase",
    savedAt: new Date().toISOString(),
  });
}

async function validateEditableListing(
  supabase: NonNullable<ReturnType<typeof createSupabaseAdminClient>>,
  listingId: string,
  sellerId: string,
) {
  const { data: listing, error } = await supabase
    .from("listings")
    .select("seller_id, status")
    .eq("id", listingId)
    .maybeSingle();

  if (error) {
    return {
      error: error.message,
      httpStatus: 500,
      status: null,
    };
  }

  if (!listing) {
    return {
      error: "LISTING_NOT_FOUND",
      httpStatus: 404,
      status: null,
    };
  }

  if (listing.seller_id !== sellerId) {
    return {
      error: "SELLER_MISMATCH",
      httpStatus: 403,
      status: listing.status as string,
    };
  }

  const status = listing.status as string;

  if (!editableStatuses.has(status)) {
    return {
      error: "LISTING_NOT_EDITABLE",
      httpStatus: 409,
      status,
    };
  }

  return null;
}

async function resolveSellerId(
  request: Request,
  supabase: NonNullable<ReturnType<typeof createSupabaseAdminClient>>,
) {
  return (await resolveRequestUserId(request, supabase)) ??
    (canUseRuntimeMockFallback() ? process.env.CODESWAP_DEV_SELLER_ID : null) ??
    null;
}

function validatePayload(payload: DraftPayload) {
  if (!payload.listingType) {
    return "상품 유형이 필요합니다.";
  }

  if (!["CODE_PACK", "MVP_PACK"].includes(payload.listingType)) {
    return "지원하지 않는 상품 유형입니다.";
  }

  const envKey = payload.fields?.envKey?.trim();

  if (envKey && !/^[A-Z][A-Z0-9_]*$/.test(envKey)) {
    return "환경 변수명은 영문 대문자, 숫자, 밑줄만 사용할 수 있습니다.";
  }

  return null;
}

async function replaceTags(
  supabase: NonNullable<ReturnType<typeof createSupabaseAdminClient>>,
  listingId: string,
  tags: string[],
) {
  const deleteResult = await supabase
    .from("listing_tech_tags")
    .delete()
    .eq("listing_id", listingId);

  if (deleteResult.error) {
    return deleteResult.error.message;
  }

  const rows = tags.map((tag) => ({
    listing_id: listingId,
    tag,
  }));

  if (rows.length === 0) {
    return null;
  }

  const insertResult = await supabase.from("listing_tech_tags").insert(rows);
  return insertResult.error?.message ?? null;
}

async function replaceEnvVar(
  supabase: NonNullable<ReturnType<typeof createSupabaseAdminClient>>,
  listingId: string,
  fields: NonNullable<DraftPayload["fields"]>,
) {
  const deleteResult = await supabase
    .from("listing_env_vars")
    .delete()
    .eq("listing_id", listingId);

  if (deleteResult.error) {
    return deleteResult.error.message;
  }

  if (!fields.envKey?.trim()) {
    return null;
  }

  const insertResult = await supabase.from("listing_env_vars").insert({
    listing_id: listingId,
    key: fields.envKey.trim(),
    description: emptyToNull(fields.envPurpose),
    service_name: emptyToNull(fields.envService),
    sort_order: 0,
  });

  return insertResult.error?.message ?? null;
}

async function upsertLaunchChecks(
  supabase: NonNullable<ReturnType<typeof createSupabaseAdminClient>>,
  listingId: string,
  checks: boolean[],
  fields: NonNullable<DraftPayload["fields"]>,
) {
  const result = await supabase.from("listing_launch_checks").upsert({
    listing_id: listingId,
    has_readme: Boolean(checks[0]),
    has_env_example: Boolean(checks[1]),
    has_run_command: Boolean(checks[2] || fields.commands?.trim()),
    has_setup_guide: Boolean(checks[3]),
    has_demo: Boolean(checks[4] || fields.demoUrl?.trim()),
    has_screenshot: Boolean(checks[5]),
    has_api_list: Boolean(checks[6] || fields.envKey?.trim()),
    has_estimated_cost: Boolean(
      checks[7] || fields.monthlyCostMin?.trim() || fields.monthlyCostMax?.trim(),
    ),
    last_checked_at: new Date().toISOString(),
  });

  return result.error?.message ?? null;
}

function valueOrDraft(value: string | undefined, draftValue: string) {
  return value?.trim() || draftValue;
}

function emptyToNull(value: string | undefined) {
  return value?.trim() || null;
}

function toInteger(value: string | undefined, fallback: number) {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function toIntegerOrNull(value: string | undefined) {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) ? parsed : null;
}
