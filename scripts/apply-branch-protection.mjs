import { spawnSync } from "node:child_process";
import {
  branchProtectionBranch,
  branchProtectionPath,
  branchProtectionPayload,
  branchProtectionRepo,
} from "./branch-protection-config.mjs";

const dryRun = process.argv.includes("--dry-run");
if (dryRun) {
  console.log(
    JSON.stringify(
      {
        repo: branchProtectionRepo,
        branch: branchProtectionBranch,
        path: branchProtectionPath,
        payload: branchProtectionPayload,
      },
      null,
      2,
    ),
  );
  process.exit(0);
}

ensureGhAvailable();

const response = spawnSync("gh", ["api", "--method", "PUT", branchProtectionPath, "--input", "-"], {
  encoding: "utf8",
  input: JSON.stringify(branchProtectionPayload),
  stdio: ["pipe", "pipe", "pipe"],
});

if (response.status !== 0) {
  fail(
    [
      `Could not apply GitHub branch protection for ${branchProtectionRepo}:${branchProtectionBranch}.`,
      "Install/authenticate gh with repo permission, ensure the required check exists, then run again.",
      "GitHub Free private repositories may not support all branch protection settings; keep the dry-run payload as the release record and apply the rule after moving to a supported plan or public repository.",
      response.stderr.trim(),
    ]
      .filter(Boolean)
      .join("\n"),
  );
}

console.log(`Branch protection applied for ${branchProtectionRepo}:${branchProtectionBranch}`);
console.log("Run `npm run ci:branch-protection` to verify the remote settings.");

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

function fail(message) {
  console.error(message);
  process.exit(1);
}
