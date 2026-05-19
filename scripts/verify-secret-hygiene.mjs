import { spawnSync } from "node:child_process";
import { readFileSync, statSync } from "node:fs";

const candidateFiles = listGitCandidateFiles();
const findings = [];

for (const file of candidateFiles) {
  if (!shouldScan(file)) {
    continue;
  }

  const content = readFileSync(file, "utf8");
  const lines = content.split(/\r?\n/);

  lines.forEach((line, index) => {
    const lineNumber = index + 1;
    checkHighConfidenceTokens(file, lineNumber, line);
    checkSensitiveAssignments(file, lineNumber, line);
  });
}

if (findings.length > 0) {
  console.error("Secret hygiene verification failed:");
  for (const finding of findings) {
    console.error(`- ${finding.file}:${finding.line}: ${finding.message}`);
  }
  process.exit(1);
}

console.log("Secret hygiene verification passed");

function listGitCandidateFiles() {
  const result = spawnSync(
    "git",
    ["ls-files", "--cached", "--modified", "--others", "--exclude-standard", "-z"],
    {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    },
  );

  if (result.status !== 0) {
    throw new Error(`Could not list git candidate files: ${result.stderr.trim()}`);
  }

  return [...new Set(result.stdout.split("\0").filter(Boolean))];
}

function shouldScan(file) {
  if (file.endsWith(".png") || file.endsWith(".jpg") || file.endsWith(".jpeg") || file.endsWith(".gif")) {
    return false;
  }

  try {
    return statSync(file).size <= 1024 * 1024;
  } catch {
    return false;
  }
}

function checkHighConfidenceTokens(file, line, value) {
  const tokenPatterns = [
    [/ghp_[A-Za-z0-9_]{30,}/, "possible GitHub personal access token"],
    [/github_pat_[A-Za-z0-9_]{40,}/, "possible GitHub fine-grained token"],
    [/sk_(live|test)_[A-Za-z0-9]{20,}/, "possible payment provider secret key"],
    [/re_[A-Za-z0-9]{24,}/, "possible Resend API key"],
    [/xox[baprs]-[A-Za-z0-9-]{20,}/, "possible Slack token"],
  ];

  for (const [pattern, message] of tokenPatterns) {
    if (pattern.test(value)) {
      findings.push({ file, line, message });
    }
  }
}

function checkSensitiveAssignments(file, line, value) {
  const assignmentPattern =
    /\b([A-Z0-9_]*(?:SECRET|TOKEN|PASSWORD|PRIVATE_KEY|API_KEY|SERVICE_ROLE_KEY)[A-Z0-9_]*)\s*[:=]\s*["']?([^"',`\s#}]*)/g;
  let match;

  while ((match = assignmentPattern.exec(value)) !== null) {
    const [, key, rawAssignedValue] = match;
    const assignedValue = rawAssignedValue.trim();

    if (isAllowedPlaceholder(key, assignedValue)) {
      continue;
    }

    findings.push({
      file,
      line,
      message: `non-placeholder value assigned to sensitive key ${key}`,
    });
  }
}

function isAllowedPlaceholder(key, value) {
  if (value === "") {
    return true;
  }

  if (value.startsWith("<") || value.includes("example") || value.includes("local")) {
    return true;
  }

  if (value.startsWith("$")) {
    return true;
  }

  if (key.startsWith("CODESWAP_SMOKE_") && value === "password123") {
    return true;
  }

  return ["true", "false", "0", "1"].includes(value);
}
