"use client";

import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  CircleDollarSign,
  Eye,
  FileUp,
  Info,
  KeyRound,
  Save,
  TerminalSquare,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import {
  launchPackChecks,
  listingFormSteps,
  listingTypeOptions,
  recommendedTags,
  requiredAssets,
} from "@/lib/listing-form";
import {
  STANDARD_LICENSE_SUMMARY,
  STANDARD_REFUND_SUMMARY,
} from "@/lib/policy-copy";
import type { SellerListingDraft } from "@/lib/seller-listing-queries";
import { createSupabaseBrowserClient } from "@/lib/supabase/browser";

type ListingTypeValue = (typeof listingTypeOptions)[number]["value"];

type DraftFields = {
  title: string;
  slug: string;
  shortDescription: string;
  description: string;
  setupMinutes: string;
  monthlyCostMin: string;
  monthlyCostMax: string;
  commands: string;
  demoUrl: string;
  envKey: string;
  envPurpose: string;
  envService: string;
  priceKrw: string;
};

type AssetUploadResult = {
  assetId?: string;
  mode?: "mock" | "supabase";
  error?: string;
};

type SubmitResult = {
  mode?: "mock" | "supabase";
  status?: "PENDING";
  error?: string;
  details?: string[];
};

const initialFields: DraftFields = {
  title: "",
  slug: "",
  shortDescription: "",
  description: "",
  setupMinutes: "",
  monthlyCostMin: "",
  monthlyCostMax: "",
  commands: "",
  demoUrl: "",
  envKey: "",
  envPurpose: "",
  envService: "",
  priceKrw: "",
};

type SellFormProps = {
  initialDraft?: SellerListingDraft | null;
};

export function SellForm({ initialDraft }: SellFormProps) {
  const [currentStep, setCurrentStep] = useState(initialDraft ? 1 : 0);
  const [listingType, setListingType] = useState<ListingTypeValue>(
    initialDraft?.listingType ?? "CODE_PACK",
  );
  const [fields, setFields] = useState<DraftFields>(
    initialDraft?.fields ?? initialFields,
  );
  const [selectedTags, setSelectedTags] = useState<string[]>(
    initialDraft ? initialDraft.selectedTags : recommendedTags.slice(0, 3),
  );
  const [assetChecks, setAssetChecks] = useState<boolean[]>(
    requiredAssets.map((asset) =>
      Boolean(initialDraft?.assetTypes.includes(asset.assetType)),
    ),
  );
  const [assetFiles, setAssetFiles] = useState<(File | null)[]>(
    requiredAssets.map(() => null),
  );
  const [assetMessages, setAssetMessages] = useState<string[]>(
    requiredAssets.map((asset) =>
      initialDraft?.assetTypes.includes(asset.assetType)
        ? "기존 업로드 확인됨"
        : "파일 미선택",
    ),
  );
  const [launchChecks, setLaunchChecks] = useState<boolean[]>(
    launchPackChecks.map(
      (_, index) => initialDraft?.launchChecks[index] ?? index < 6,
    ),
  );
  const [draftMessage, setDraftMessage] = useState(
    initialDraft ? `EDITING · ${initialDraft.status}` : "DRAFT",
  );
  const [draftId, setDraftId] = useState<string | undefined>(initialDraft?.draftId);
  const [isSaving, setIsSaving] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const launchScore = launchChecks.filter(Boolean).length;
  const completedSteps = listingFormSteps.filter((_, index) =>
    isStepValid(index),
  ).length;
  const currentStepIsValid = isStepValid(currentStep);

  function updateField(field: keyof DraftFields, value: string) {
    setFields((current) => {
      if (field !== "title") {
        return { ...current, [field]: value };
      }

      return {
        ...current,
        title: value,
        slug: current.slug || slugify(value),
      };
    });
  }

  function toggleTag(tag: string) {
    setSelectedTags((current) =>
      current.includes(tag)
        ? current.filter((selectedTag) => selectedTag !== tag)
        : [...current, tag],
    );
  }

  function toggleAsset(index: number) {
    setAssetChecks((current) =>
      current.map((checked, checkedIndex) =>
        checkedIndex === index ? !checked : checked,
      ),
    );
  }

  function toggleLaunchCheck(index: number) {
    setLaunchChecks((current) =>
      current.map((checked, checkedIndex) =>
        checkedIndex === index ? !checked : checked,
      ),
    );
  }

  function goNext() {
    if (currentStep < listingFormSteps.length - 1 && currentStepIsValid) {
      setCurrentStep((step) => step + 1);
    }
  }

  function goBack() {
    if (currentStep > 0) {
      setCurrentStep((step) => step - 1);
    }
  }

  async function saveDraft() {
    setIsSaving(true);
    setDraftMessage("SAVING...");

    try {
      const supabase = createSupabaseBrowserClient();
      const { data } = supabase
        ? await supabase.auth.getSession()
        : { data: { session: null } };
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };

      if (data.session?.access_token) {
        headers.Authorization = `Bearer ${data.session.access_token}`;
      }

      const response = await fetch("/api/listings/drafts", {
        method: "POST",
        headers,
        body: JSON.stringify({
          draftId,
          listingType,
          fields,
          selectedTags,
          launchChecks,
        }),
      });
      const result = (await response.json()) as {
        draftId?: string;
        mode?: "mock" | "supabase";
        error?: string;
      };

      if (!response.ok || result.error) {
        setDraftMessage(result.error ?? "SAVE FAILED");
        return undefined;
      }

      setDraftId(result.draftId);
      setDraftMessage(
        `${result.mode === "supabase" ? "SAVED" : "MOCK SAVED"} · ${completedSteps}/${listingFormSteps.length}`,
      );
      return result.draftId;
    } catch {
      setDraftMessage("SAVE FAILED");
      return undefined;
    } finally {
      setIsSaving(false);
    }
  }

  function selectAssetFile(index: number, file: File | null) {
    setAssetFiles((current) =>
      current.map((currentFile, currentIndex) =>
        currentIndex === index ? file : currentFile,
      ),
    );
    setAssetMessages((current) =>
      current.map((message, currentIndex) =>
        currentIndex === index ? file?.name ?? "파일 미선택" : message,
      ),
    );
  }

  async function uploadAsset(index: number) {
    const file = assetFiles[index];
    const asset = requiredAssets[index];

    if (!file) {
      setAssetMessages((current) =>
        current.map((message, currentIndex) =>
          currentIndex === index ? "업로드할 파일을 선택하세요." : message,
        ),
      );
      return;
    }

    let targetDraftId = draftId;

    if (!targetDraftId) {
      setAssetMessages((current) =>
        current.map((message, currentIndex) =>
          currentIndex === index ? "임시 저장 후 업로드를 시작합니다..." : message,
        ),
      );
      targetDraftId = await saveDraft();

      if (!targetDraftId) {
        setAssetMessages((current) =>
          current.map((message, currentIndex) =>
            currentIndex === index ? "임시 저장에 실패해 업로드할 수 없습니다." : message,
          ),
        );
        return;
      }
    }

    setAssetMessages((current) =>
      current.map((message, currentIndex) =>
        currentIndex === index ? "업로드 중..." : message,
      ),
    );

    try {
      const supabase = createSupabaseBrowserClient();
      const { data } = supabase
        ? await supabase.auth.getSession()
        : { data: { session: null } };
      const formData = new FormData();
      formData.append("file", file);
      formData.append("assetType", asset.assetType);
      formData.append("visibility", "PURCHASED_ONLY");

      const response = await fetch(`/api/listings/${targetDraftId}/assets`, {
        method: "POST",
        headers: data.session?.access_token
          ? { Authorization: `Bearer ${data.session.access_token}` }
          : undefined,
        body: formData,
      });
      const result = (await response.json()) as AssetUploadResult;

      if (!response.ok || result.error) {
        setAssetMessages((current) =>
          current.map((message, currentIndex) =>
            currentIndex === index ? result.error ?? "업로드 실패" : message,
          ),
        );
        return;
      }

      setAssetChecks((current) =>
        current.map((checked, currentIndex) =>
          currentIndex === index ? true : checked,
        ),
      );
      setAssetMessages((current) =>
        current.map((message, currentIndex) =>
          currentIndex === index
            ? `${result.mode === "supabase" ? "업로드 완료" : "목업 업로드"} · ${file.name}`
            : message,
        ),
      );
    } catch {
      setAssetMessages((current) =>
        current.map((message, currentIndex) =>
          currentIndex === index ? "업로드 실패" : message,
        ),
      );
    }
  }

  async function submitForReview() {
    setIsSubmitting(true);
    setDraftMessage("SUBMITTING...");

    try {
      const targetDraftId = await saveDraft();

      if (!targetDraftId) {
        setDraftMessage("SUBMIT FAILED · SAVE REQUIRED");
        return;
      }

      const supabase = createSupabaseBrowserClient();
      const { data } = supabase
        ? await supabase.auth.getSession()
        : { data: { session: null } };
      const response = await fetch(`/api/listings/${targetDraftId}/submit`, {
        method: "POST",
        headers: data.session?.access_token
          ? { Authorization: `Bearer ${data.session.access_token}` }
          : undefined,
      });
      const result = (await response.json()) as SubmitResult;

      if (!response.ok || result.error) {
        setDraftMessage(
          result.details?.join(" / ") ?? result.error ?? "SUBMIT FAILED",
        );
        return;
      }

      setDraftMessage(result.mode === "supabase" ? "SUBMITTED" : "MOCK SUBMITTED");
    } catch {
      setDraftMessage("SUBMIT FAILED");
    } finally {
      setIsSubmitting(false);
    }
  }

  function isStepValid(step: number) {
    if (step === 0) {
      return Boolean(listingType);
    }

    if (step === 1) {
      return (
        fields.title.trim().length >= 4 &&
        /^[a-z0-9-]+$/.test(fields.slug) &&
        fields.shortDescription.trim().length >= 20 &&
        fields.description.trim().length >= 20
      );
    }

    if (step === 2) {
      return selectedTags.length > 0;
    }

    if (step === 3) {
      return Number(fields.setupMinutes) >= 1 && fields.commands.trim().length > 0;
    }

    if (step === 4) {
      return Boolean(fields.demoUrl.trim()) || launchChecks[5];
    }

    if (step === 5) {
      return !fields.envKey || /^[A-Z][A-Z0-9_]*$/.test(fields.envKey);
    }

    if (step === 6) {
      return assetChecks.every(Boolean);
    }

    if (step === 7) {
      return launchScore > 0;
    }

    if (step === 8) {
      return Number(fields.priceKrw) >= 0 && fields.priceKrw.trim().length > 0;
    }

    return true;
  }

  return (
    <main className="seller-shell">
      <aside className="seller-rail" aria-label="상품 등록 단계">
        <Link className="brand" href="/">
          <span className="brand-mark">CS</span>
          <span>CodeSwap</span>
        </Link>
        <ol className="step-list">
          {listingFormSteps.map((step, index) => (
            <li
              className={stepClassName(index, currentStep, isStepValid(index))}
              key={step}
            >
              <button onClick={() => setCurrentStep(index)} type="button">
                <span>{index + 1}</span>
                {step}
              </button>
            </li>
          ))}
        </ol>
      </aside>

      <section className="seller-workspace">
        <header className="seller-topbar">
          <Link className="back-link" href="/">
            <ArrowLeft size={18} />
            마켓으로 돌아가기
          </Link>
          <div className="seller-actions">
            <span className="form-status">{draftMessage}</span>
            <button
              className="secondary-action compact-action"
              disabled={isSaving || isSubmitting}
              onClick={saveDraft}
              type="button"
            >
              {isSaving ? "저장 중" : "임시 저장"}
              <Save size={17} />
            </button>
            <button
              className="primary-action compact-action"
              onClick={() => setCurrentStep(9)}
              type="button"
            >
              미리보기
              <Eye size={17} />
            </button>
          </div>
        </header>

        <section className="seller-heading">
          <p className="eyebrow">
            {initialDraft ? "EDIT LISTING" : "DRAFT LISTING"}
          </p>
          <h1>{initialDraft ? "Launch Pack 수정" : "Launch Pack 등록 초안"}</h1>
          <p>
            구매자가 실행 가능성을 빠르게 판단할 수 있도록 공개 정보와 구매 후
            제공 자료를 분리해 입력합니다.
          </p>
        </section>

        <section className="seller-application-reminder">
          <Info size={19} />
          <p>
            유료 베타 상품 공개는 운영자 승인 판매자만 진행합니다. 아직 승인 전이면
            신청 기준을 먼저 확인해주세요.
          </p>
          <Link className="secondary-action compact-action" href="/seller/apply">
            신청 기준 보기
            <ArrowRight size={17} />
          </Link>
        </section>

        <form className="listing-form" onSubmit={(event) => event.preventDefault()}>
          {currentStep === 0 ? renderTypeStep() : null}
          {currentStep === 1 ? renderBasicStep() : null}
          {currentStep === 2 ? renderTagsStep() : null}
          {currentStep === 3 ? renderExecutionStep() : null}
          {currentStep === 4 ? renderDemoStep() : null}
          {currentStep === 5 ? renderEnvStep() : null}
          {currentStep === 6 ? renderAssetsStep() : null}
          {currentStep === 7 ? renderLaunchStep() : null}
          {currentStep === 8 ? renderPriceStep() : null}
          {currentStep === 9 ? renderPreviewStep() : null}

          {!currentStepIsValid ? (
            <p className="validation-note">{validationMessage(currentStep)}</p>
          ) : null}

          <footer className="form-footer">
            <button
              className="secondary-action compact-action"
              disabled={currentStep === 0}
              onClick={goBack}
              type="button"
            >
              이전
              <ArrowLeft size={17} />
            </button>
            {currentStep < listingFormSteps.length - 1 ? (
              <button
                className="primary-action compact-action"
                disabled={!currentStepIsValid}
                onClick={goNext}
                type="button"
              >
                다음
                <ArrowRight size={17} />
              </button>
            ) : (
              <button
                className="primary-action compact-action"
                disabled={!currentStepIsValid || isSaving || isSubmitting}
                onClick={submitForReview}
                type="button"
              >
                {isSubmitting ? "제출 중" : "검토 제출"}
                <CheckCircle2 size={17} />
              </button>
            )}
          </footer>
        </form>
      </section>
    </main>
  );

  function renderTypeStep() {
    return (
      <section className="form-section">
        <div className="form-section-head">
          <div>
            <p className="eyebrow">01</p>
            <h2>상품 유형</h2>
          </div>
          <span className="required-pill">필수</span>
        </div>
        <div className="type-grid">
          {listingTypeOptions.map((option) => {
            const Icon = option.icon;
            return (
              <label className="type-option" key={option.value}>
                <input
                  checked={listingType === option.value}
                  name="listing-type"
                  onChange={() => setListingType(option.value)}
                  type="radio"
                  value={option.value}
                />
                <span>
                  <Icon size={22} />
                </span>
                <strong>{option.label}</strong>
                <p>{option.description}</p>
                <small>{option.examples}</small>
              </label>
            );
          })}
        </div>
      </section>
    );
  }

  function renderBasicStep() {
    return (
      <section className="form-section">
        <div className="form-section-head">
          <div>
            <p className="eyebrow">02</p>
            <h2>기본 정보</h2>
          </div>
          <span className="required-pill">구매 전 공개</span>
        </div>
        <div className="field-grid">
          <label className="field">
            <span>상품명</span>
            <input
              onChange={(event) => updateField("title", event.target.value)}
              placeholder="예: TossPayments 멤버십 스타터"
              value={fields.title}
            />
          </label>
          <label className="field">
            <span>URL slug</span>
            <input
              onChange={(event) => updateField("slug", slugify(event.target.value))}
              placeholder="toss-membership-starter"
              value={fields.slug}
            />
          </label>
          <label className="field wide">
            <span>짧은 설명</span>
            <input
              onChange={(event) =>
                updateField("shortDescription", event.target.value)
              }
              placeholder="20~160자로 상품 카드에 표시될 설명을 입력하세요."
              value={fields.shortDescription}
            />
          </label>
          <label className="field wide">
            <span>상세 설명</span>
            <textarea
              onChange={(event) => updateField("description", event.target.value)}
              placeholder={`## 무엇을 만들 수 있나요?\n\n## 포함된 기능\n\n## 실행 전 준비해야 할 것\n\n## 구매 후 진행 순서`}
              rows={8}
              value={fields.description}
            />
          </label>
        </div>
      </section>
    );
  }

  function renderTagsStep() {
    return (
      <section className="form-section">
        <div className="form-section-head">
          <div>
            <p className="eyebrow">03</p>
            <h2>기술 스택</h2>
          </div>
          <span className="required-pill">{selectedTags.length}개 선택</span>
        </div>
        <div className="tag-picker" aria-label="추천 기술 태그">
          {recommendedTags.map((tag) => (
            <label className="tag-check" key={tag}>
              <input
                checked={selectedTags.includes(tag)}
                onChange={() => toggleTag(tag)}
                type="checkbox"
              />
              <span>{tag}</span>
            </label>
          ))}
        </div>
      </section>
    );
  }

  function renderExecutionStep() {
    return (
      <section className="form-section">
        <div className="form-section-head">
          <div>
            <p className="eyebrow">04</p>
            <h2>실행 정보</h2>
          </div>
          <TerminalSquare size={20} />
        </div>
        <div className="field-grid three">
          <label className="field">
            <span>예상 실행 시간</span>
            <input
              min="1"
              onChange={(event) => updateField("setupMinutes", event.target.value)}
              placeholder="20"
              type="number"
              value={fields.setupMinutes}
            />
          </label>
          <label className="field">
            <span>월 유지비 최소</span>
            <input
              min="0"
              onChange={(event) =>
                updateField("monthlyCostMin", event.target.value)
              }
              placeholder="0"
              type="number"
              value={fields.monthlyCostMin}
            />
          </label>
          <label className="field">
            <span>월 유지비 최대</span>
            <input
              min="0"
              onChange={(event) =>
                updateField("monthlyCostMax", event.target.value)
              }
              placeholder="15000"
              type="number"
              value={fields.monthlyCostMax}
            />
          </label>
          <label className="field wide">
            <span>실행 명령어</span>
            <textarea
              onChange={(event) => updateField("commands", event.target.value)}
              placeholder={`npm install\nnpm run dev`}
              rows={4}
              value={fields.commands}
            />
          </label>
        </div>
      </section>
    );
  }

  function renderDemoStep() {
    return (
      <section className="form-section">
        <div className="form-section-head">
          <div>
            <p className="eyebrow">05</p>
            <h2>데모와 스크린샷</h2>
          </div>
          <FileUp size={20} />
        </div>
        <div className="field-stack">
          <label className="field">
            <span>Live Demo URL</span>
            <input
              onChange={(event) => updateField("demoUrl", event.target.value)}
              placeholder="https://..."
              type="url"
              value={fields.demoUrl}
            />
          </label>
          <label className="upload-drop selectable-drop">
            <input
              checked={launchChecks[5]}
              onChange={() => toggleLaunchCheck(5)}
              type="checkbox"
            />
            <FileUp size={22} />
            <strong>스크린샷 있음</strong>
            <p>Demo URL이 없다면 최소 1장의 스크린샷이 필요합니다.</p>
          </label>
        </div>
      </section>
    );
  }

  function renderEnvStep() {
    return (
      <section className="form-section">
        <div className="form-section-head">
          <div>
            <p className="eyebrow">06</p>
            <h2>환경 변수</h2>
          </div>
          <KeyRound size={20} />
        </div>
        <div className="env-form-grid">
          <input
            onChange={(event) => updateField("envKey", event.target.value)}
            placeholder="TOSS_SECRET_KEY"
            value={fields.envKey}
          />
          <input
            onChange={(event) => updateField("envPurpose", event.target.value)}
            placeholder="결제 승인"
            value={fields.envPurpose}
          />
          <input
            onChange={(event) => updateField("envService", event.target.value)}
            placeholder="TossPayments"
            value={fields.envService}
          />
        </div>
        <p className="field-help">
          실제 API 키나 secret 값은 저장하지 않고 변수명과 용도만 입력합니다.
        </p>
      </section>
    );
  }

  function renderAssetsStep() {
    return (
      <section className="form-section">
        <div className="form-section-head">
          <div>
            <p className="eyebrow">07</p>
            <h2>구매 후 제공 자료</h2>
          </div>
          <span className="required-pill">ZIP 기준</span>
        </div>
        <div className="asset-grid">
          {requiredAssets.map((asset, index) => {
            const Icon = asset.icon;
            return (
              <article className="asset-tile selectable-asset" key={asset.label}>
                <input
                  checked={assetChecks[index]}
                  onChange={() => toggleAsset(index)}
                  type="checkbox"
                />
                <Icon size={20} />
                <strong>{asset.label}</strong>
                <span>{asset.visibility}</span>
                <input
                  accept={asset.accept}
                  className="asset-file-input"
                  onChange={(event) =>
                    selectAssetFile(index, event.target.files?.[0] ?? null)
                  }
                  type="file"
                />
                <button
                  className="secondary-action compact-action"
                  disabled={!assetFiles[index] || isSaving}
                  onClick={() => uploadAsset(index)}
                  type="button"
                >
                  업로드
                  <FileUp size={16} />
                </button>
                <small>{assetMessages[index]}</small>
              </article>
            );
          })}
        </div>
        <p className="field-help">
          파일을 선택하고 업로드하면 draft가 없을 때 자동으로 임시 저장한 뒤
          업로드합니다. Supabase 설정이 없으면 파일 검증 후 목업 업로드로
          처리됩니다.
        </p>
      </section>
    );
  }

  function renderLaunchStep() {
    return (
      <section className="form-section">
        <div className="form-section-head">
          <div>
            <p className="eyebrow">08</p>
            <h2>Launch Pack 체크</h2>
          </div>
          <strong className="score-preview">{launchScore}/8</strong>
        </div>
        <div className="launch-check-grid">
          {launchPackChecks.map((check, index) => {
            const Icon = check.icon;
            return (
              <label className="launch-check" key={check.label}>
                <input
                  checked={launchChecks[index]}
                  onChange={() => toggleLaunchCheck(index)}
                  type="checkbox"
                />
                <Icon size={18} />
                <span>
                  <strong>{check.label}</strong>
                  <small>{check.hint}</small>
                </span>
              </label>
            );
          })}
        </div>
      </section>
    );
  }

  function renderPriceStep() {
    return (
      <section className="form-section two-column-section">
        <div>
          <div className="form-section-head">
            <div>
              <p className="eyebrow">09</p>
              <h2>가격</h2>
            </div>
            <CircleDollarSign size={20} />
          </div>
          <label className="field">
            <span>가격</span>
            <input
              min="0"
              onChange={(event) => updateField("priceKrw", event.target.value)}
              placeholder="29000"
              type="number"
              value={fields.priceKrw}
            />
          </label>
        </div>
        <div className="policy-note">
          <Info size={20} />
          <strong>기본 구매 조건</strong>
          <p>{STANDARD_LICENSE_SUMMARY}</p>
          <p>{STANDARD_REFUND_SUMMARY}</p>
        </div>
      </section>
    );
  }

  function renderPreviewStep() {
    return (
      <section className="form-section">
        <div className="form-section-head">
          <div>
            <p className="eyebrow">10</p>
            <h2>제출 전 미리보기</h2>
          </div>
          <span className="required-pill">{completedSteps}/10 완료</span>
        </div>
        <div className="preview-grid">
          <article className="preview-card">
            <p className="listing-type">
              {listingType === "MVP_PACK" ? "MVP Pack" : "Code Pack"}
            </p>
            <h3>{fields.title || "상품명 미입력"}</h3>
            <p>{fields.shortDescription || "짧은 설명 미입력"}</p>
            <div className="tag-row">
              {selectedTags.map((tag) => (
                <span key={tag}>{tag}</span>
              ))}
            </div>
          </article>
          <dl className="preview-list">
            <div>
              <dt>Slug</dt>
              <dd>{fields.slug || "미입력"}</dd>
            </div>
            <div>
              <dt>실행 시간</dt>
              <dd>{fields.setupMinutes || "미입력"}분</dd>
            </div>
            <div>
              <dt>가격</dt>
              <dd>{fields.priceKrw || "미입력"}원</dd>
            </div>
            <div>
              <dt>Launch Pack</dt>
              <dd>{launchScore}/8</dd>
            </div>
          </dl>
        </div>
      </section>
    );
  }
}

function slugify(value: string) {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9가-힣\s-]/g, "")
    .replace(/[가-힣]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function stepClassName(index: number, currentStep: number, isComplete: boolean) {
  const classNames = [];

  if (index === currentStep) {
    classNames.push("current");
  }

  if (isComplete) {
    classNames.push("complete");
  }

  return classNames.join(" ") || undefined;
}

function validationMessage(step: number) {
  const messages = [
    "상품 유형을 선택해주세요.",
    "상품명, slug, 짧은 설명, 상세 설명을 기준에 맞게 입력해주세요.",
    "기술 스택 태그를 1개 이상 선택해주세요.",
    "예상 실행 시간과 실행 명령어가 필요합니다.",
    "Live Demo URL 또는 스크린샷 중 하나는 필요합니다.",
    "환경 변수명은 영문 대문자, 숫자, 밑줄 형식을 권장합니다.",
    "소스코드 ZIP, README, Setup Guide, .env.example 확인이 필요합니다.",
    "Launch Pack 체크를 1개 이상 선택해주세요.",
    "가격을 0원 이상 정수로 입력해주세요.",
    "제출 전 최소 요건을 확인해주세요.",
  ];

  return messages[step] ?? messages[9];
}
