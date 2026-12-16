/**
 * Atlassian Cloud API bridge using @forge/api.
 * Fetches Jira issues, remote links, linked Confluence page excerpts,
 * and persists AI Agent Verification receipts on Jira Issue Properties.
 */
import api, { route } from "@forge/api";
import { adfToText, extractConfluencePageIds, stripHtmlToText } from "../core/adf.js";
import { analyzeIssueShipReadiness } from "../core/analyzer.js";

const ISSUE_KEY_RE = /^[A-Z][A-Z0-9_]+-\d+$/;
const PROPERTY_KEY = "shipsafe_verifications";

export function normalizeIssueKey(raw) {
  const key = String(raw || "").trim().toUpperCase();
  if (!ISSUE_KEY_RE.test(key)) {
    throw new Error(`Invalid Jira issue key "${raw}". Expected format like PROJ-123.`);
  }
  return key;
}

async function fetchJsonSafe(res) {
  if (!res || !res.ok) return null;
  try {
    return await res.json();
  } catch {
    return null;
  }
}

export async function fetchIssueVerifications(issueKey) {
  const res = await api
    .asUser()
    .requestJira(route`/rest/api/3/issue/${issueKey}/properties/${PROPERTY_KEY}`, {
      headers: { Accept: "application/json" },
    });
  const data = await fetchJsonSafe(res);
  const list = data?.value?.verifications;
  return Array.isArray(list) ? list : [];
}

export async function saveIssueVerification(issueKey, entry, { postComment = false } = {}) {
  const key = normalizeIssueKey(issueKey);
  const existing = await fetchIssueVerifications(key);
  const normalized = {
    id: `ver_${Date.now()}`,
    recordedAt: new Date().toISOString(),
    agentName: String(entry.agentName || "MCP Coding Agent").slice(0, 80),
    status: ["PASSED", "WARN", "FAILED"].includes(String(entry.status || "").toUpperCase())
      ? String(entry.status).toUpperCase()
      : "PASSED",
    testsPassed: Boolean(entry.testsPassed),
    branchOrCommit: String(entry.branchOrCommit || "").slice(0, 120),
    summary: String(entry.summary || "").slice(0, 1000),
  };

  const updated = [normalized, ...existing].slice(0, 20);
  const putRes = await api
    .asUser()
    .requestJira(route`/rest/api/3/issue/${key}/properties/${PROPERTY_KEY}`, {
      method: "PUT",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ verifications: updated }),
    });

  if (!putRes.ok) {
    const errText = await putRes.text();
    throw new Error(`Failed to store verification property (${putRes.status}): ${errText.slice(0, 200)}`);
  }

  let commentPosted = false;
  if (postComment) {
    const badge = normalized.status === "PASSED" ? "✅ PASSED" : normalized.status === "WARN" ? "⚠️ WARN" : "❌ FAILED";
    const commentLines = [
      `ShipSafe Context — Pre-Ship Agent Verification: ${badge}`,
      `Agent: ${normalized.agentName}${normalized.branchOrCommit ? ` | Ref: ${normalized.branchOrCommit}` : ""}`,
      `Automated Tests Passed: ${normalized.testsPassed ? "Yes" : "No"}`,
      normalized.summary ? `Summary: ${normalized.summary}` : "",
    ].filter(Boolean);

    const adfBody = {
      body: {
        type: "doc",
        version: 1,
        content: commentLines.map((line) => ({
          type: "paragraph",
          content: [{ type: "text", text: line }],
        })),
      },
    };
    const cRes = await api.asUser().requestJira(route`/rest/api/3/issue/${key}/comment`, {
      method: "POST",
      headers: { Accept: "application/json", "Content-Type": "application/json" },
      body: JSON.stringify(adfBody),
    });
    commentPosted = Boolean(cRes && cRes.ok);
  }

  return { recorded: normalized, totalVerifications: updated.length, commentPosted };
}

async function fetchConfluencePageExcerpt(pageId) {
  try {
    const res = await api
      .asUser()
      .requestConfluence(route`/wiki/api/v2/pages/${pageId}?body-format=storage`, {
        headers: { Accept: "application/json" },
      });
    const data = await fetchJsonSafe(res);
    if (!data) return null;
    const html = data?.body?.storage?.value || "";
    return {
      id: String(pageId),
      title: data.title || `Confluence Page ${pageId}`,
      url: data?._links?.webui || "",
      excerpt: stripHtmlToText(html).slice(0, 2000),
    };
  } catch {
    // Gracefully skip if Confluence is not installed on the site or user lacks read scope
    return null;
  }
}

export async function analyzeJiraIssue(rawIssueKey, { includeConfluence = true } = {}) {
  const issueKey = normalizeIssueKey(rawIssueKey);
  const fieldsParam = "summary,description,comment,issuelinks,subtasks,status,priority,issuetype,parent,labels";
  const issueRes = await api
    .asUser()
    .requestJira(route`/rest/api/3/issue/${issueKey}?fields=${fieldsParam}`, {
      headers: { Accept: "application/json" },
    });

  if (!issueRes.ok) {
    throw new Error(`Could not load Jira issue ${issueKey} (HTTP ${issueRes.status}).`);
  }
  const issue = await issueRes.json();

  const [remoteLinksRes, verifications] = await Promise.all([
    api.asUser().requestJira(route`/rest/api/3/issue/${issueKey}/remotelink`, {
      headers: { Accept: "application/json" },
    }),
    fetchIssueVerifications(issueKey),
  ]);

  const remoteLinks = (await fetchJsonSafe(remoteLinksRes)) || [];
  let confluencePages = [];

  if (includeConfluence) {
    const rawText = [
      adfToText(issue?.fields?.description),
      ...(issue?.fields?.comment?.comments || []).map((c) => adfToText(c?.body)),
    ].join("\n");
    const pageIds = extractConfluencePageIds(rawText, remoteLinks);
    if (pageIds.length > 0) {
      const fetched = await Promise.all(pageIds.map(fetchConfluencePageExcerpt));
      confluencePages = fetched.filter(Boolean);
    }
  }

  return analyzeIssueShipReadiness({
    issue,
    remoteLinks: Array.isArray(remoteLinks) ? remoteLinks : [],
    confluencePages,
    verifications,
  });
}

export async function analyzeProjectIssues(projectKey, maxResults = 15) {
  const safeKey = String(projectKey || "").trim().toUpperCase();
  if (!/^[A-Z][A-Z0-9_]+$/.test(safeKey)) {
    throw new Error(`Invalid Jira project key "${projectKey}".`);
  }
  const cap = Math.max(1, Math.min(Number(maxResults) || 15, 25));
  const jql = `project = "${safeKey}" AND statusCategory != Done ORDER BY updated DESC`;

  const searchRes = await api.asUser().requestJira(route`/rest/api/3/search/jql`, {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify({
      jql,
      maxResults: cap,
      fields: ["summary", "description", "comment", "issuelinks", "subtasks", "status", "priority", "issuetype", "parent", "labels"],
    }),
  });

  if (!searchRes.ok) {
    throw new Error(`Jira JQL search failed for project ${safeKey} (HTTP ${searchRes.status}).`);
  }

  const data = await searchRes.json();
  const issues = Array.isArray(data?.issues) ? data.issues : [];

  const reports = await Promise.all(
    issues.map(async (issue) => {
      const verifications = await fetchIssueVerifications(issue.key).catch(() => []);
      const report = analyzeIssueShipReadiness({
        issue,
        remoteLinks: [],
        confluencePages: [],
        verifications,
      });
      return {
        issueKey: report.issueKey,
        summary: report.summary,
        status: report.status,
        score: report.score,
        verdict: report.verdict,
        secretsCount: report.secretFindings.length,
        blockersCount: report.blockingIssues.length,
        latestVerification: report.pillars.agentVerification.latestStatus,
        topAction: report.actionItems[0] || "Ready to ship",
      };
    })
  );

  const avgScore = reports.length
    ? Math.round(reports.reduce((acc, r) => acc + r.score, 0) / reports.length)
    : 100;

  return {
    projectKey: safeKey,
    totalScanned: reports.length,
    averageConfidence: avgScore,
    readyCount: reports.filter((r) => r.verdict === "READY").length,
    needsContextCount: reports.filter((r) => r.verdict === "NEEDS_CONTEXT").length,
    blockedCount: reports.filter((r) => r.verdict === "BLOCKED").length,
    totalSecretsDetected: reports.reduce((acc, r) => acc + r.secretsCount, 0),
    issues: reports,
  };
}
