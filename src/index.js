/**
 * ShipSafe Context — Forge Backend Entrypoint
 * Exposes:
 *  - UI Kit Resolver (`handler`) for Jira Issue Panel & Project Release Radar
 *  - 4 Atlassian MCP (`rovo:mcp`) & Rovo Agent (`rovo:agent`) action handlers
 */
import Resolver from "@forge/resolver";
import {
  analyzeJiraIssue,
  analyzeProjectIssues,
  saveIssueVerification,
} from "./services/atlassian.js";

const resolver = new Resolver();

resolver.define("getIssueReadiness", async ({ payload, context }) => {
  const issueKey = payload?.issueKey || context?.extension?.issue?.key;
  if (!issueKey) {
    throw new Error("Could not determine Jira issue key from panel context.");
  }
  return analyzeJiraIssue(issueKey, { includeConfluence: true });
});

resolver.define("recordQuickVerification", async ({ payload, context }) => {
  const issueKey = payload?.issueKey || context?.extension?.issue?.key;
  if (!issueKey) {
    throw new Error("Could not determine Jira issue key.");
  }
  const saved = await saveIssueVerification(
    issueKey,
    {
      agentName: payload?.agentName || "ShipSafe Manual / Reviewer Check",
      status: payload?.status || "PASSED",
      testsPassed: payload?.testsPassed !== false,
      branchOrCommit: payload?.branchOrCommit || "",
      summary: payload?.summary || "Pre-ship readiness verified.",
    },
    { postComment: Boolean(payload?.postComment) }
  );
  const updatedReport = await analyzeJiraIssue(issueKey, { includeConfluence: true });
  return { saved, report: updatedReport };
});

resolver.define("getProjectReleaseRadar", async ({ payload, context }) => {
  const projectKey = payload?.projectKey || context?.extension?.project?.key;
  if (!projectKey) {
    throw new Error("Could not determine Jira project key from page context.");
  }
  return analyzeProjectIssues(projectKey, payload?.maxResults || 15);
});

export const handler = resolver.getDefinitions();

// ============================================================================
// Atlassian MCP (rovo:mcp) & Rovo Agent (rovo:agent) Action Handlers
// ============================================================================

export async function getSafeShipContextHandler(payload) {
  const issueKey = payload?.issueKey;
  const report = await analyzeJiraIssue(issueKey, { includeConfluence: true });
  return {
    issueKey: report.issueKey,
    verdict: report.verdict,
    shipConfidenceScore: report.score,
    blockingReasons: report.blockingReasons,
    actionItems: report.actionItems,
    safeContextBrief: report.safeContextBrief,
    blockingIssues: report.blockingIssues,
    openSubtasks: report.openSubtasks,
    recentAgentVerifications: report.verifications,
  };
}

export async function auditIssueSecretsHandler(payload) {
  const issueKey = payload?.issueKey;
  const report = await analyzeJiraIssue(issueKey, { includeConfluence: true });
  return {
    issueKey: report.issueKey,
    clean: report.secretFindings.length === 0,
    totalFindings: report.secretFindings.length,
    criticalCount: report.secretFindings.filter((f) => f.severity === "CRITICAL").length,
    findings: report.secretFindings,
    recommendation:
      report.secretFindings.length === 0
        ? "No plaintext credentials detected. Safe to share context with coding agents."
        : "Rotate all flagged credentials immediately and edit/remove them from Jira descriptions/comments before sharing with external agents.",
  };
}

export async function evaluateShipReadinessHandler(payload) {
  if (payload?.projectKey && !payload?.issueKey) {
    return analyzeProjectIssues(payload.projectKey, payload?.maxResults || 15);
  }
  const report = await analyzeJiraIssue(payload?.issueKey, { includeConfluence: true });
  return {
    issueKey: report.issueKey,
    summary: report.summary,
    status: report.status,
    shipConfidenceScore: report.score,
    verdict: report.verdict,
    blockingReasons: report.blockingReasons,
    pillars: report.pillars,
    actionItems: report.actionItems,
  };
}

export async function recordAgentVerificationHandler(payload) {
  const issueKey = payload?.issueKey;
  const saved = await saveIssueVerification(
    issueKey,
    {
      agentName: payload?.agentName || "External MCP Coding Agent",
      status: payload?.status || "PASSED",
      testsPassed: payload?.testsPassed !== false,
      branchOrCommit: payload?.branchOrCommit || "",
      summary: payload?.summary || "",
    },
    { postComment: payload?.postComment !== false }
  );
  const updated = await analyzeJiraIssue(issueKey, { includeConfluence: false });
  return {
    issueKey: updated.issueKey,
    recorded: saved.recorded,
    commentPosted: saved.commentPosted,
    newShipConfidenceScore: updated.score,
    newVerdict: updated.verdict,
  };
}
