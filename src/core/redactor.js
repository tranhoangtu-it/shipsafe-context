/**
 * Secret detector and lossless redactor for Jira issues, comments, and Confluence pages.
 * Ensures plaintext credentials never leak out of Jira into external LLM / MCP context windows.
 */

const SECRET_RULES = [
  {
    id: "PRIVATE_KEY_BLOCK",
    severity: "CRITICAL",
    label: "Private Key Block",
    regex: /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z0-9 ]*PRIVATE KEY-----/g,
  },
  {
    id: "AWS_ACCESS_KEY",
    severity: "CRITICAL",
    label: "AWS Access Key ID",
    regex: /\b(?:AKIA|ASIA|AIDA|AROA)[0-9A-Z]{16}\b/g,
  },
  {
    id: "ANTHROPIC_API_KEY",
    severity: "CRITICAL",
    label: "Anthropic API Key",
    regex: /\bsk-ant-[A-Za-z0-9_-]{20,}\b/g,
  },
  {
    id: "OPENAI_API_KEY",
    severity: "CRITICAL",
    label: "OpenAI API Key",
    regex: /\bsk-(?:proj-|svcacct-)?[A-Za-z0-9_-]{24,}\b/g,
  },
  {
    id: "GITHUB_TOKEN",
    severity: "CRITICAL",
    label: "GitHub Personal/App Token",
    regex: /\b(?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{20,}\b/g,
  },
  {
    id: "ATLASSIAN_API_TOKEN",
    severity: "CRITICAL",
    label: "Atlassian API Token",
    regex: /\bATATT3x[A-Za-z0-9_=-]{20,}\b/g,
  },
  {
    id: "STRIPE_LIVE_KEY",
    severity: "CRITICAL",
    label: "Stripe Live Secret Key",
    regex: /\b(?:sk|rk)_live_[0-9A-Za-z]{16,}\b/g,
  },
  {
    id: "SLACK_TOKEN",
    severity: "HIGH",
    label: "Slack Token",
    regex: /\bxox[baprs]-[0-9A-Za-z-]{10,}\b/g,
  },
  {
    id: "DB_CONNECTION_URI",
    severity: "CRITICAL",
    label: "Database Connection URI with Credentials",
    regex: /\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis|amqp):\/\/[^:\s"']+:[^@\s"']+@[^\s"']+/gi,
  },
  {
    id: "JWT_TOKEN",
    severity: "HIGH",
    label: "JSON Web Token (JWT)",
    regex: /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g,
  },
  {
    id: "BEARER_TOKEN",
    severity: "HIGH",
    label: "Authorization Bearer Token",
    regex: /\bBearer\s+[A-Za-z0-9._~+/=-]{20,}\b/g,
  },
  {
    id: "ENV_SECRET_ASSIGNMENT",
    severity: "HIGH",
    label: "Hardcoded Secret Assignment",
    regex: /\b(?:API_KEY|SECRET_KEY|CLIENT_SECRET|DB_PASSWORD|PRIVATE_KEY|ACCESS_TOKEN)\s*[:=]\s*["']?[A-Za-z0-9._~+/=-]{12,}["']?/gi,
  },
];

function maskPreview(raw) {
  const clean = String(raw).replace(/\s+/g, " ").trim();
  if (clean.length <= 10) return "***";
  return `${clean.slice(0, 4)}…${clean.slice(-3)} (${clean.length} chars)`;
}

/**
 * Scan and redact a single text block.
 * Returns redacted text plus metadata-only findings (never raw secret values).
 */
export function scanAndRedactText(text, location = "description") {
  if (typeof text !== "string" || !text) {
    return { redactedText: "", findings: [] };
  }

  let redactedText = text;
  const findings = [];

  for (const rule of SECRET_RULES) {
    // Reset stateful global regex
    rule.regex.lastIndex = 0;
    redactedText = redactedText.replace(rule.regex, (match) => {
      findings.push({
        ruleId: rule.id,
        severity: rule.severity,
        label: rule.label,
        location,
        maskedPreview: maskPreview(match),
      });
      return `[REDACTED:${rule.id}]`;
    });
  }

  return { redactedText, findings };
}
