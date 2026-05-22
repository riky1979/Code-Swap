const sensitiveKeyPattern =
  /(?:SECRET|TOKEN|PASSWORD|PRIVATE_KEY|SERVICE_ROLE_KEY|ACCESS_KEY|API_KEY|CLIENT_SECRET)/i;
const publicKeyPattern = /^(?:NEXT_PUBLIC_|PUBLIC_)/i;
const envAssignmentPattern =
  /^([ \t]*(?:export[ \t]+)?([A-Za-z_][A-Za-z0-9_]*)[ \t]*=[ \t]*)(.*)$/gm;

export type SecretRedactionResult = {
  content: string;
  redactedCount: number;
};

export function redactSecretValues(content: string): SecretRedactionResult {
  let redactedCount = 0;
  const redactedContent = content.replace(
    envAssignmentPattern,
    (line, prefix: string, key: string, rawValue: string) => {
      if (!shouldRedactKey(key) || !looksLikeRealSecretValue(rawValue)) {
        return line;
      }

      redactedCount += 1;
      return `${prefix}[REDACTED]`;
    },
  );

  return {
    content: redactedContent,
    redactedCount,
  };
}

function shouldRedactKey(key: string) {
  return sensitiveKeyPattern.test(key) && !publicKeyPattern.test(key);
}

function looksLikeRealSecretValue(rawValue: string) {
  const value = stripInlineComment(rawValue).trim().replace(/^["']|["']$/g, "");

  if (!value) {
    return false;
  }

  const normalized = value.toLowerCase();

  if (
    normalized.includes("your_") ||
    normalized.includes("example") ||
    normalized.includes("placeholder") ||
    normalized === "changeme" ||
    normalized === "todo" ||
    normalized === "xxx" ||
    normalized === "[redacted]"
  ) {
    return false;
  }

  return value.length >= 8;
}

function stripInlineComment(value: string) {
  const commentIndex = value.search(/\s#/);

  return commentIndex >= 0 ? value.slice(0, commentIndex) : value;
}
