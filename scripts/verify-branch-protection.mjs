import { spawnSync } from "node:child_process";
import {
  branchProtectionBranch,
  branchProtectionPath,
  branchProtectionPayload,
  branchProtectionRepo,
  defaultRequiredCheck,
  supabaseManualCheck,
} from "./branch-protection-config.mjs";

ensureGhAvailable();

const response = spawnSync("gh", ["api", branchProtectionPath], {
  encoding: "utf8",
  stdio: ["ignore", "pipe", "pipe"],
});

if (response.status !== 0) {
  fail(
    [
      `Could not read GitHub branch protection for ${branchProtectionRepo}:${branchProtectionBranch}.`,
      "Install/authenticate gh with repo permission, then run this script again.",
      "GitHub Free private repositories may not expose branch protection settings; treat verification as N/A until the repository is public or on a supported plan.",
      response.stderr.trim(),
    ]
      .filter(Boolean)
      .join("\n"),
  );
}

let protection;
try {
  protection = JSON.parse(response.stdout);
} catch (error) {
  fail(`GitHub branch protection response was not valid JSON: ${error.message}`);
}

const statusChecks = protection.required_status_checks;
const contexts = statusChecks?.contexts ?? [];
const prReviews = protection.required_pull_request_reviews;
const expectedReviews = branchProtectionPayload.required_pull_request_reviews;

assert(statusChecks, "required status checks should be enabled");
assert(
  statusChecks.strict === branchProtectionPayload.required_status_checks.strict,
  "required status checks should require branches to be up to date",
);
assert(
  contexts.includes(defaultRequiredCheck),
  `required status checks should include ${JSON.stringify(defaultRequiredCheck)}`,
);
assert(
  !contexts.includes(supabaseManualCheck),
  "Supabase manual smoke should not be a required status check",
);
assert(prReviews, "pull request reviews should be required");
assert(
  Number(prReviews.required_approving_review_count) >= expectedReviews.required_approving_review_count,
  "pull request reviews should require at least one approval",
);
assert(
  prReviews.dismiss_stale_reviews === expectedReviews.dismiss_stale_reviews,
  "stale pull request approvals should be dismissed after new commits",
);
assert(
  prReviews.require_code_owner_reviews === expectedReviews.require_code_owner_reviews,
  "code owner reviews should be required",
);
assert(
  protection.allow_force_pushes?.enabled === branchProtectionPayload.allow_force_pushes,
  "force pushes should be disabled",
);
assert(
  protection.allow_deletions?.enabled === branchProtectionPayload.allow_deletions,
  "branch deletion should be disabled",
);

console.log(`Branch protection verification passed for ${branchProtectionRepo}:${branchProtectionBranch}`);

function ensureGhAvailable() {
  const version = spawnSync("gh", ["--version"], {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe"],
  });

  if (version.error?.code === "ENOENT") {
    fail("GitHub CLI is not installed. Install gh and authenticate with repo permission.");
  }

  if (version.status !== 0) {
    fail(`GitHub CLI is not usable:\n${version.stderr.trim()}`);
  }
}

function assert(condition, message) {
  if (!condition) {
    fail(message);
  }
}

function fail(message) {
  console.error(message);
  process.exit(1);
}
