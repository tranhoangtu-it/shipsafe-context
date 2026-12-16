---
name: shipsafe-context
description: Pull secret-redacted Jira + Confluence context via Atlassian MCP (ShipSafe Context), verify acceptance criteria & blockers before coding, and record pre-ship verification receipts back to Jira.
---

# ShipSafe Context — Pre-Ship Workflow for Claude Code, Cursor & VS Code Copilot

Use this skill whenever the user asks you to implement, review, or ship a Jira issue (e.g., `PROJ-123`) when connected to an Atlassian Cloud site running the **ShipSafe Context** Forge app (`rovo:mcp`).

## Step 1 — Pull Secret-Safe Context Before Writing Code

Always call the **`get-safe-ship-context`** MCP tool with `{ "issueKey": "<PROJ-123>" }` FIRST instead of pasting raw tickets manually:

1. Inspect `safeContextBrief.description`, `safeContextBrief.linkedConfluencePages`, and `safeContextBrief.recentComments`.
   - All accidentally pasted AWS keys, API tokens, JWTs, private keys, and DB connection URIs are **already redacted** (`[REDACTED:...]`) server-side by ShipSafe before entering your prompt context.
2. Check `verdict` and `blockingReasons`:
   - If `verdict === "BLOCKED"` due to `secretFindings`, immediately warn the developer to rotate and scrub the exposed credentials from Jira (run **`audit-issue-secrets`** for exact masked locations).
   - If `blockingIssues` is non-empty, surface those upstream tickets before starting work.
   - If `verdict === "NEEDS_CONTEXT"`, summarize the missing `actionItems` (such as missing acceptance criteria or unlinked runbooks) and confirm scope with the user.

## Step 2 — Implement & Verify Locally Against Acceptance Criteria

Implement the change, run the project's test suite and linter, and verify every checklist item extracted from `safeContextBrief`.

## Step 3 — Record Your Pre-Ship Verification Receipt Back to Jira

Before opening or merging the Pull Request, call **`record-agent-verification`** with:

```json
{
  "issueKey": "PROJ-123",
  "agentName": "Claude Code",
  "status": "PASSED",
  "testsPassed": true,
  "branchOrCommit": "<branch-name-or-commit-sha>",
  "summary": "<concise verification summary: tests run, edge cases checked, security checks>",
  "postComment": true
}
```

This updates the Jira ticket's **ShipSafe Readiness Panel** and **Release Radar Dashboard** in real time so reviewers and release managers can ship with verified confidence.

## Step 4 — Optional Sprint / Release Check

To audit an entire sprint or project before cutting a release, call **`evaluate-ship-readiness`** with `{ "projectKey": "<PROJ>" }` and present a prioritized table of `BLOCKED` and `NEEDS_CONTEXT` tickets.
