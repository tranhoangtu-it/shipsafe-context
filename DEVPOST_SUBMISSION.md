# DEVPOST SUBMISSION DRAFT — CODEGEIST 2026 (`ShipSafe Context`)

- **Project Name**: `ShipSafe Context`
- **Tagline**: `Secret-safe Jira + Confluence context bridge & 0–100 pre-ship confidence gate for Rovo, Claude Code & Cursor via Atlassian MCP.`
- **Main Category**: `Apps for Software Teams`
- **Bonus Prizes to Check**:
  - `[x] Best app with Atlassian MCP` (`rovo:mcp` + `skills/shipsafe-context/SKILL.md`)
  - `[x] Best Rovo Agent` (`rovo:agent` — *ShipSafe Release Guardian*)

## Inspiration
Every engineering team is adopting AI coding agents (Claude Code, Cursor, VS Code Copilot) and Rovo—yet shipping from Jira still breaks in three predictable ways: agents miss linked Confluence ADRs and blocking issues, accidentally ingest plaintext `.env` / AWS / DB credentials pasted in Jira comments, and leave zero structured verification trail back on the ticket.

## What It Does
**ShipSafe Context** runs 100% natively on **Atlassian Forge** (zero external servers, zero third-party data egress) and turns every Jira ticket into a verified, secret-safe context packet:
1. **Atlassian MCP Server (`rovo:mcp`)** exposes 4 tools (`get-safe-ship-context`, `audit-issue-secrets`, `evaluate-ship-readiness`, `record-agent-verification`) to Rovo Studio and external MCP coding agents.
2. **Server-Side Secret Redaction** strips 12+ credential patterns (AWS keys, OpenAI/Anthropic keys, GitHub/Atlassian tokens, Stripe keys, Private Keys, Postgres/Mongo/Redis URIs, JWTs) *before* ticket or Confluence content ever leaves Atlassian Cloud.
3. **5-Pillar Ship Confidence Engine (0–100)** scores every ticket (`READY`, `NEEDS_CONTEXT`, `BLOCKED`) inside both a **Jira Issue Panel** and a **Project Release Radar Dashboard**.
4. **Closed-Loop Agent Verification**: Using our open-source `skills/shipsafe-context/SKILL.md`, Claude Code or Cursor pulls safe context, runs tests, and calls `record-agent-verification` to stamp a verifiable receipt directly onto Jira.

## 3-Minute Demo Video Script (Under 5-Min Limit — Public YouTube)
1. **[0:00–0:30] The Problem**: Show a real Jira ticket (`ENG-42`) with a linked Confluence spec, an unresolved blocker, and an accidentally pasted `postgres://user:pass@...` string in a comment.
2. **[0:30–1:15] Jira Issue Panel + Project Release Radar**: Open the **ShipSafe Readiness** panel on `ENG-42` → immediately shows **BLOCKED** (Secret Exposure Alert with masked preview + Blocker alert + 5-pillar score breakdown). Open **ShipSafe Release Radar** project page showing sprint-wide confidence KPIs.
3. **[1:15–2:15] Atlassian MCP (`rovo:mcp`) + `SKILL.md` in Action**: Show `manifest.yml` (`rovo:mcp` + `rovo:agent`) and `skills/shipsafe-context/SKILL.md`. Invoke `get-safe-ship-context` from Rovo / MCP client → show the returned context brief with `[REDACTED:DB_CONNECTION_URI]` + Confluence ADR excerpt included cleanly.
4. **[2:15–2:55] Closing the Loop**: Scrub the secret, resolve the blocker, invoke `record-agent-verification` with `status: PASSED, testsPassed: true` → refresh Jira panel → **Ship Confidence jumps to 100/100 (`READY TO SHIP`)** with the verification receipt stamped on the ticket!
