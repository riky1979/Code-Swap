import { readFileSync } from "node:fs";
import { defaultRequiredCheck, supabaseManualCheck } from "./branch-protection-config.mjs";

const files = {
  nodeVersion: ".node-version",
  nvmrc: ".nvmrc",
  npmrc: ".npmrc",
  applyBranchProtection: "scripts/apply-branch-protection.mjs",
  branchProtectionConfig: "scripts/branch-protection-config.mjs",
  ciWorkflow: ".github/workflows/ci.yml",
  codeowners: ".github/CODEOWNERS",
  contributing: "CONTRIBUTING.md",
  dependabot: ".github/dependabot.yml",
  docsCi: "docs/CI.md",
  editorconfig: ".editorconfig",
  gitattributes: ".gitattributes",
  issueBug: ".github/ISSUE_TEMPLATE/bug_report.yml",
  issueConfig: ".github/ISSUE_TEMPLATE/config.yml",
  issueFeature: ".github/ISSUE_TEMPLATE/feature_request.yml",
  pullRequestTemplate: ".github/pull_request_template.md",
  rootReadme: "README.md",
  releaseChecklist: "docs/RELEASE_CHECKLIST.md",
  security: "SECURITY.md",
  packageJson: "package.json",
  secretHygiene: "scripts/verify-secret-hygiene.mjs",
  verifyBranchProtection: "scripts/verify-branch-protection.mjs",
  supabaseWorkflow: ".github/workflows/supabase-smoke.yml",
};

const applyBranchProtection = read(files.applyBranchProtection);
const branchProtectionConfig = read(files.branchProtectionConfig);
const ciWorkflow = read(files.ciWorkflow);
const codeowners = read(files.codeowners);
const contributing = read(files.contributing);
const dependabot = read(files.dependabot);
const editorconfig = read(files.editorconfig);
const gitattributes = read(files.gitattributes);
const issueBug = read(files.issueBug);
const issueConfig = read(files.issueConfig);
const issueFeature = read(files.issueFeature);
const nodeVersion = read(files.nodeVersion).trim();
const nvmrc = read(files.nvmrc).trim();
const npmrc = read(files.npmrc);
const supabaseWorkflow = read(files.supabaseWorkflow);
const docsCi = read(files.docsCi);
const packageJson = JSON.parse(read(files.packageJson));
const pullRequestTemplate = read(files.pullRequestTemplate);
const rootReadme = read(files.rootReadme);
const releaseChecklist = read(files.releaseChecklist);
const security = read(files.security);
const secretHygiene = read(files.secretHygiene);
const verifyBranchProtection = read(files.verifyBranchProtection);

assertIncludes(ciWorkflow, "pull_request:", "default CI should run for pull requests");
assertIncludes(ciWorkflow, "push:", "default CI should run for pushes");
assertIncludes(ciWorkflow, "- main", "default CI should run on main pushes");
assertIncludes(ciWorkflow, "node-version: 22", "default CI should use Node 22");
assertIncludes(ciWorkflow, "concurrency:", "default CI should define concurrency");
assertIncludes(ciWorkflow, "cancel-in-progress: true", "default CI should cancel redundant branch runs");
assertEqual(nvmrc, "22", ".nvmrc should match CI Node major");
assertEqual(nodeVersion, "22", ".node-version should match CI Node major");
assertIncludes(npmrc, "engine-strict=true", ".npmrc should enforce package engines");
assertIncludes(editorconfig, "end_of_line = lf", ".editorconfig should enforce LF endings");
assertIncludes(editorconfig, "indent_size = 2", ".editorconfig should enforce two-space indentation");
assertIncludes(gitattributes, "* text=auto eol=lf", ".gitattributes should normalize text files to LF");
assertIncludes(gitattributes, "*.zip binary", ".gitattributes should keep archives binary");
assertIncludes(
  ciWorkflow,
  `name: ${defaultRequiredCheck}`,
  "default CI job name should match branch protection required check",
);
assertIncludes(
  ciWorkflow,
  "persist-credentials: false",
  "default CI checkout should not persist GitHub credentials",
);
assertIncludes(ciWorkflow, "run: npm run check", "default CI should run npm run check");
assertIncludes(codeowners, "* @riky1979", "CODEOWNERS should route repository-wide reviews");
assertIncludes(
  branchProtectionConfig,
  "require_code_owner_reviews: true",
  "branch protection payload should require code owner reviews",
);
assertIncludes(dependabot, "package-ecosystem: npm", "Dependabot should update npm dependencies");
assertIncludes(
  dependabot,
  "package-ecosystem: github-actions",
  "Dependabot should update GitHub Actions",
);
assertIncludes(dependabot, "interval: weekly", "Dependabot should use a weekly update cadence");
assertIncludes(issueBug, "name: Bug report", "bug issue template should exist");
assertIncludes(issueBug, "SECURITY.md", "bug issue template should redirect security reports");
assertIncludes(issueBug, "npm run check:release", "bug issue template should ask for verification");
assertIncludes(issueFeature, "name: Feature request", "feature issue template should exist");
assertIncludes(issueFeature, "Verification idea", "feature issue template should ask for verification ideas");
assertIncludes(issueConfig, "blank_issues_enabled: false", "issue template config should disable blank issues");
assertIncludes(issueConfig, "/security/advisories/new", "issue template config should link private security reports");

assertIncludes(
  supabaseWorkflow,
  "workflow_dispatch:",
  "Supabase smoke workflow should be manually triggered",
);
assertIncludes(supabaseWorkflow, "node-version: 22", "Supabase smoke CI should use Node 22");
assertIncludes(supabaseWorkflow, "concurrency:", "Supabase smoke CI should define concurrency");
assertIncludes(
  supabaseWorkflow,
  "cancel-in-progress: false",
  "Supabase smoke CI should not cancel in-progress manual runs",
);
assertIncludes(
  supabaseWorkflow,
  `name: ${supabaseManualCheck}`,
  "Supabase smoke job name should match documentation",
);
assertIncludes(
  supabaseWorkflow,
  "persist-credentials: false",
  "Supabase smoke checkout should not persist GitHub credentials",
);
assertIncludes(supabaseWorkflow, "run: supabase start", "Supabase smoke should start local Supabase");
assertIncludes(supabaseWorkflow, "run: supabase db reset", "Supabase smoke should reset seed data");
assertIncludes(
  supabaseWorkflow,
  "run: npm run check:supabase",
  "Supabase smoke should run npm run check:supabase",
);

assertEqual(
  packageJson.scripts?.check,
  "npm run unit && npm run ci:verify && npm run typecheck && npm run build && npm run smoke",
  "npm run check should include CI config verification",
);
assertEqual(
  packageJson.scripts?.["check:release"],
  "npm run check && git diff --check && npm run secrets:verify && npm run ci:branch-protection:apply -- --dry-run",
  "check:release should run default checks, whitespace validation, secret hygiene, and branch protection dry-run",
);
assertEqual(
  packageJson.scripts?.["ci:verify"],
  "node scripts/verify-ci-config.mjs",
  "ci:verify script should run the CI config verifier",
);
assertEqual(
  packageJson.scripts?.["ci:branch-protection"],
  "node scripts/verify-branch-protection.mjs",
  "ci:branch-protection script should run the branch protection verifier",
);
assertEqual(
  packageJson.scripts?.["ci:branch-protection:apply"],
  "node scripts/apply-branch-protection.mjs",
  "ci:branch-protection:apply script should apply branch protection through gh",
);
assertEqual(
  packageJson.scripts?.["secrets:verify"],
  "node scripts/verify-secret-hygiene.mjs",
  "secrets:verify script should run the secret hygiene verifier",
);
assertEqual(packageJson.packageManager, "npm@11.14.1", "packageManager should pin npm");
assertEqual(packageJson.engines?.node, ">=22 <25", "Node engine range should match CI and local support");
assertEqual(packageJson.engines?.npm, ">=10 <12", "npm engine range should match supported installers");
assertNoLatest(packageJson.dependencies, "runtime dependencies should not use latest ranges");
assertNoLatest(packageJson.devDependencies, "dev dependencies should not use latest ranges");
assertEqual(
  packageJson.overrides?.postcss,
  "^8.5.14",
  "postcss override should keep the Next.js transitive dependency on a non-vulnerable range",
);

assertIncludes(
  docsCi,
  `GitHub branch protection에는 \`${defaultRequiredCheck}\` job을 required check로 지정한다.`,
  "CI docs should name the required branch protection check",
);
assertIncludes(
  docsCi,
  `\`${supabaseManualCheck}\` job은 수동 실행 결과를 PR 코멘트나 체크 로그로 확인한다.`,
  "CI docs should keep Supabase smoke out of required checks",
);
assertIncludes(
  docsCi,
  "npm run ci:branch-protection",
  "CI docs should document branch protection verification",
);
assertIncludes(
  docsCi,
  "npm run ci:branch-protection:apply -- --dry-run",
  "CI docs should document dry-run branch protection apply",
);
assertIncludes(
  docsCi,
  "npm run check:release",
  "CI docs should document release verification",
);
assertIncludes(
  docsCi,
  "secret hygiene",
  "CI docs should mention secret hygiene verification",
);
assertIncludes(docsCi, ".nvmrc", "CI docs should mention local Node version files");
assertIncludes(docsCi, ".node-version", "CI docs should mention asdf Node version file");
assertIncludes(docsCi, "engine-strict=true", "CI docs should mention npm engine enforcement");
assertIncludes(docsCi, ".editorconfig", "CI docs should mention editor configuration");
assertIncludes(docsCi, ".gitattributes", "CI docs should mention git attributes");
assertIncludes(docsCi, "concurrency", "CI docs should mention workflow concurrency");
assertIncludes(
  docsCi,
  "persist-credentials: false",
  "CI docs should mention checkout credential hardening",
);
assertIncludes(
  docsCi,
  "./RELEASE_CHECKLIST.md",
  "CI docs should link the release checklist",
);
assertIncludes(
  docsCi,
  ".github/dependabot.yml",
  "CI docs should mention Dependabot configuration",
);
assertIncludes(
  docsCi,
  ".github/CODEOWNERS",
  "CI docs should mention CODEOWNERS configuration",
);
assertIncludes(
  docsCi,
  "Require review from Code Owners",
  "CI docs should document code owner review protection",
);
assertIncludes(
  releaseChecklist,
  "npm run check:release",
  "release checklist should include the release verification command",
);
assertIncludes(
  releaseChecklist,
  "npm run check:supabase",
  "release checklist should include Supabase integration verification",
);
assertIncludes(
  releaseChecklist,
  "npm run ci:branch-protection:apply",
  "release checklist should include branch protection apply command",
);
assertIncludes(
  releaseChecklist,
  defaultRequiredCheck,
  "release checklist should name the required default CI check",
);
assertIncludes(
  releaseChecklist,
  ".github/CODEOWNERS",
  "release checklist should mention code owner review routing",
);
assertIncludes(
  releaseChecklist,
  "code owner review",
  "release checklist should mention code owner review enforcement",
);
assertIncludes(rootReadme, "npm run check:release", "root README should document release verification");
assertIncludes(rootReadme, "./CONTRIBUTING.md", "root README should link to contributing guidance");
assertIncludes(rootReadme, "./SECURITY.md", "root README should link to security guidance");
assertIncludes(rootReadme, ".github/ISSUE_TEMPLATE", "root README should mention issue templates");
assertIncludes(rootReadme, "npm run check:supabase", "root README should document Supabase verification");
assertIncludes(
  rootReadme,
  "./docs/README.md",
  "root README should link to detailed project documentation",
);
assertIncludes(
  rootReadme,
  "./docs/RELEASE_CHECKLIST.md",
  "root README should link to the release checklist",
);
assertIncludes(contributing, "npm run check:release", "contributing guide should document release verification");
assertIncludes(contributing, "npm run check:supabase", "contributing guide should document Supabase verification");
assertIncludes(contributing, "SECURITY.md", "contributing guide should link to security guidance");
assertIncludes(
  contributing,
  "npm audit --audit-level=moderate",
  "contributing guide should document dependency audit verification",
);
assertIncludes(
  contributing,
  "docs/RELEASE_CHECKLIST.md",
  "contributing guide should link to the release checklist",
);
assertIncludes(security, "Reporting Vulnerabilities", "security policy should explain vulnerability reporting");
assertIncludes(security, "Do not commit real", "security policy should forbid committing real secrets");
assertIncludes(security, "npm run check:release", "security policy should include release verification");
assertIncludes(security, "npm run secrets:verify", "security policy should mention secret hygiene verification");
assertIncludes(
  pullRequestTemplate,
  "npm run check:release",
  "PR template should require release verification",
);
assertIncludes(
  pullRequestTemplate,
  "npm run check:supabase",
  "PR template should mention Supabase integration verification",
);
assertIncludes(
  pullRequestTemplate,
  "npm run ci:branch-protection",
  "PR template should mention branch protection verification",
);
assertIncludes(
  pullRequestTemplate,
  defaultRequiredCheck,
  "PR template should name the required default CI check",
);
assertIncludes(
  pullRequestTemplate,
  supabaseManualCheck,
  "PR template should name the manual Supabase smoke check",
);
assertIncludes(
  applyBranchProtection,
  "./branch-protection-config.mjs",
  "branch protection apply script should use shared config",
);
assertIncludes(
  verifyBranchProtection,
  "./branch-protection-config.mjs",
  "branch protection verify script should use shared config",
);
assertIncludes(
  secretHygiene,
  "Secret hygiene verification passed",
  "secret hygiene verifier should print a success message",
);

console.log("CI config verification passed");

function read(path) {
  return readFileSync(path, "utf8");
}

function assertIncludes(content, expected, message) {
  if (!content.includes(expected)) {
    throw new Error(`${message}: missing ${JSON.stringify(expected)}`);
  }
}

function assertEqual(actual, expected, message) {
  if (actual !== expected) {
    throw new Error(`${message}: expected ${JSON.stringify(expected)}, received ${JSON.stringify(actual)}`);
  }
}

function assertNoLatest(dependencies, message) {
  for (const [name, range] of Object.entries(dependencies ?? {})) {
    if (range === "latest") {
      throw new Error(`${message}: ${name} uses latest`);
    }
  }
}
