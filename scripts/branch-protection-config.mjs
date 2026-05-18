export const branchProtectionRepo = process.env.CODESWAP_GITHUB_REPO ?? "riky1979/Code-Swap";
export const branchProtectionBranch = process.env.CODESWAP_GITHUB_BRANCH ?? "main";
export const defaultRequiredCheck = "Unit, Typecheck, Build, Smoke";
export const supabaseManualCheck = "Supabase DB, Storage, Auth Smoke";
export const branchProtectionPath = `/repos/${branchProtectionRepo}/branches/${branchProtectionBranch}/protection`;

export const branchProtectionPayload = {
  required_status_checks: {
    strict: true,
    contexts: [defaultRequiredCheck],
  },
  enforce_admins: false,
  required_pull_request_reviews: {
    required_approving_review_count: 1,
    dismiss_stale_reviews: true,
    require_code_owner_reviews: true,
  },
  restrictions: null,
  allow_force_pushes: false,
  allow_deletions: false,
  required_linear_history: false,
  required_conversation_resolution: false,
};
