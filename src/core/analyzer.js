/**
 * ShipSafe Context — Deterministic Pre-Ship Readiness & Context Scoring Engine.
 * Produces a 0–100 Ship Confidence score across 5 transparent pillars:
 *   1. Secret Hygiene (25 pts) — HARD BLOCKER if critical credentials exist
 *   2. Acceptance Criteria & Scope Clarity (25 pts)
 *   3. Context & Documentation Coverage (20 pts)
 *   4. Blocker & Dependency Health (15 pts)
 *   5. AI Agent Verification Trail (15 pts)
 */
import { adfToText } from "./adf.js";
import { scanAndRedactText } from "./redactor.js";

const DONE_STATUS_CATEGORIES = new Set(["done", "complete", "completed", "closed", "resolved"]);

function isDoneStatus(statusObj) {
  const cat = String(statusObj?.statusCategory?.key || statusObj?.statusCategory?.name || "").toLowerCase();
  const name = String(statusObj?.name || "").toLowerCase();
  return DONE_STATUS_CATEGORIES.has(cat) || DONE_STATUS_CATEGORIES.has(name);
}

function detectAcceptanceCriteria(text) {
  const hasExplicitHeading = /(acceptance criteria|definition of done|expected behavior|requirements|test plan|done when|verification steps)/i.test(text);
  const checklistMatches = text.match(/^\s*[-*]\s*\[[ xX]\]/gm) || [];
  const bulletMatches = text.match(/^\s*(?:[-*]|\d+\.)\s+\S+/gm) || [];
  const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;

  let points = 0;
  const notes = [];
  if (wordCount >= 25) {
    points += 10;
  } else {
    notes.push("Issue description is very brief (<25 words); AI agents lack implementation context.");
  }
  if (hasExplicitHeading) {
    points += 10;
  } else {
    notes.push("Add an explicit 'Acceptance Criteria' or 'Verification Steps' section.");
  }
  if (checklistMatches.length >= 2 || bulletMatches.length >= 3) {
    points += 5;
  } else {
    notes.push("Add concrete checklist/bullet items so agents and reviewers can verify edge cases.");
  }
  return {
    score: Math.min(25, points),
    max: 25,
    wordCount,
    hasExplicitHeading,
    checklistCount: checklistMatches.length,
    notes,
  };
}

export function analyzeIssueShipReadiness({
  issue,
  remoteLinks = [],
  confluencePages = [],
  verifications = [],
}) {
  const fields = issue?.fields || {};
  const issueKey = issue?.key || "UNKNOWN";
  const summary = fields.summary || "";
  const statusName = fields.status?.name || "Unknown";
  const priorityName = fields.priority?.name || "Medium";
  const issueType = fields.issuetype?.name || "Task";

  // 1. Flatten & Redact Description + Comments
  const rawDescription = adfToText(fields.description);
  const descScan = scanAndRedactText(rawDescription, "description");
  const allFindings = [...descScan.findings];

  const rawComments = fields.comment?.comments || [];
  const safeComments = rawComments.slice(-15).map((c, idx) => {
    const author = c?.author?.displayName || "Unknown";
    const created = c?.created || "";
    const text = adfToText(c?.body);
    const scan = scanAndRedactText(text, `comment#${idx + 1} (${author})`);
    allFindings.push(...scan.findings);
    return {
      id: c?.id || String(idx + 1),
      author,
      created,
      body: scan.redactedText,
      redactions: scan.findings.length,
    };
  });

  const safeConfluence = (confluencePages || []).map((p) => {
    const scan = scanAndRedactText(p.excerpt || "", `confluence:${p.id}`);
    allFindings.push(...scan.findings);
    return {
      id: p.id,
      title: p.title || `Page ${p.id}`,
      url: p.url || "",
      excerpt: scan.redactedText.slice(0, 1800),
      redactions: scan.findings.length,
    };
  });

  // Pillar 1: Secret Hygiene (25 pts)
  const criticalSecrets = allFindings.filter((f) => f.severity === "CRITICAL");
  const highSecrets = allFindings.filter((f) => f.severity === "HIGH");
  let secretScore = 25;
  if (criticalSecrets.length > 0) secretScore = 0;
  else if (highSecrets.length > 0) secretScore = 10;

  // Pillar 2: Acceptance Criteria & Clarity (25 pts)
  const criteria = detectAcceptanceCriteria(descScan.redactedText);

  // Pillar 3: Context & Documentation Links (20 pts)
  const hasConfluence = safeConfluence.length > 0;
  const hasRemoteLinks = (remoteLinks || []).length > 0;
  const hasParentOrEpic = Boolean(fields.parent?.key);
  let contextScore = 0;
  const contextNotes = [];
  if (hasConfluence) contextScore += 12;
  else if (hasRemoteLinks) contextScore += 8;
  else contextNotes.push("No linked Confluence spec/ADR/runbook or PR/design link found.");

  if (hasParentOrEpic) contextScore += 4;
  if (safeComments.length > 0) contextScore += 4;
  else contextNotes.push("No design/review discussion comments yet.");
  contextScore = Math.min(20, contextScore);

  // Pillar 4: Blockers & Subtasks Health (15 pts)
  const blockingIssues = [];
  for (const link of fields.issuelinks || []) {
    const inwardType = String(link?.type?.inward || "").toLowerCase();
    if (link?.inwardIssue && inwardType.includes("block")) {
      const done = isDoneStatus(link.inwardIssue.fields?.status);
      if (!done) {
        blockingIssues.push({
          key: link.inwardIssue.key,
          summary: link.inwardIssue.fields?.summary || "",
          status: link.inwardIssue.fields?.status?.name || "Open",
        });
      }
    }
  }
  const openSubtasks = (fields.subtasks || [])
    .filter((st) => !isDoneStatus(st?.fields?.status))
    .map((st) => ({
      key: st.key,
      summary: st.fields?.summary || "",
      status: st.fields?.status?.name || "Open",
    }));

  let blockerScore = 15;
  const blockerNotes = [];
  if (blockingIssues.length > 0) {
    blockerScore = 0;
    blockerNotes.push(`${blockingIssues.length} unresolved blocking issue(s): ${blockingIssues.map((b) => b.key).join(", ")}`);
  } else if (openSubtasks.length > 0) {
    blockerScore = 8;
    blockerNotes.push(`${openSubtasks.length} subtask(s) still open: ${openSubtasks.map((s) => s.key).join(", ")}`);
  }

  // Pillar 5: AI Agent Verification Trail (15 pts)
  const sortedVerifications = [...(verifications || [])].sort((a, b) =>
    String(b.recordedAt || "").localeCompare(String(a.recordedAt || ""))
  );
  const latestVerification = sortedVerifications[0] || null;
  let verificationScore = 0;
  const verificationNotes = [];
  if (latestVerification) {
    if (latestVerification.status === "PASSED" && latestVerification.testsPassed) {
      verificationScore = 15;
    } else if (latestVerification.status === "PASSED") {
      verificationScore = 10;
      verificationNotes.push("Latest agent verification passed but did not report automated tests passing.");
    } else {
      verificationScore = 0;
      verificationNotes.push(`Latest agent verification status is ${latestVerification.status}.`);
    }
  } else {
    verificationNotes.push("No Claude Code / Cursor / Rovo verification receipt recorded yet.");
  }

  const totalScore = secretScore + criteria.score + contextScore + blockerScore + verificationScore;

  // Determine Final Ship Verdict
  let verdict = "READY";
  const blockingReasons = [];
  if (criticalSecrets.length > 0) {
    verdict = "BLOCKED";
    blockingReasons.push(`${criticalSecrets.length} CRITICAL plaintext secret(s) detected in ticket context.`);
  }
  if (blockingIssues.length > 0) {
    verdict = "BLOCKED";
    blockingReasons.push(`${blockingIssues.length} unresolved upstream blocker(s).`);
  }
  if (latestVerification && latestVerification.status === "FAILED") {
    verdict = "BLOCKED";
    blockingReasons.push("Latest pre-ship agent verification FAILED.");
  }
  if (verdict !== "BLOCKED" && totalScore < 75) {
    verdict = "NEEDS_CONTEXT";
  }

  const actionItems = [
    ...(allFindings.length > 0
      ? [`Rotate & remove ${allFindings.length} detected credential(s) from ticket/comments.`]
      : []),
    ...blockerNotes,
    ...criteria.notes,
    ...contextNotes,
    ...verificationNotes,
  ];

  return {
    issueKey,
    summary,
    issueType,
    status: statusName,
    priority: priorityName,
    score: totalScore,
    verdict,
    blockingReasons,
    pillars: {
      secretHygiene: { score: secretScore, max: 25, findingsCount: allFindings.length },
      acceptanceCriteria: { score: criteria.score, max: 25, wordCount: criteria.wordCount, checklistCount: criteria.checklistCount },
      contextCoverage: { score: contextScore, max: 20, confluencePages: safeConfluence.length, remoteLinks: remoteLinks.length },
      dependencyHealth: { score: blockerScore, max: 15, blockingIssues: blockingIssues.length, openSubtasks: openSubtasks.length },
      agentVerification: { score: verificationScore, max: 15, verificationCount: sortedVerifications.length, latestStatus: latestVerification?.status || "NONE" },
    },
    secretFindings: allFindings,
    blockingIssues,
    openSubtasks,
    verifications: sortedVerifications.slice(0, 5),
    actionItems,
    safeContextBrief: {
      issueKey,
      summary,
      status: statusName,
      priority: priorityName,
      parentKey: fields.parent?.key || null,
      labels: fields.labels || [],
      description: descScan.redactedText,
      recentComments: safeComments,
      linkedConfluencePages: safeConfluence,
      remoteLinks: (remoteLinks || []).slice(0, 10).map((rl) => ({
        title: rl?.object?.title || rl?.title || "Link",
        url: rl?.object?.url || "",
      })),
      totalSecretsRedacted: allFindings.length,
    },
  };
}
