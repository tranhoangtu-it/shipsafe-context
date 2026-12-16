# ShipSafe Context — Build with Context. Ship with Confidence.

**Atlassian Codegeist 2026 Submission** · **Apps for Software Teams** + **Best App with Atlassian MCP (`rovo:mcp`)** + **Best Rovo Agent (`rovo:agent`)**

ShipSafe Context is an **Atlassian Forge** app that bridges **Jira + Confluence + Rovo + external AI coding agents (Claude Code, Cursor, VS Code Copilot)** with a **secret-safe context pipeline** and a **deterministic 0–100 Pre-Ship Confidence Gate**.

## Why Teams Need ShipSafe Context

1. **AI agents ship broken code when they lack real context**: pulling only a raw Jira title misses linked Confluence ADRs/runbooks, unresolved blocking issues, and acceptance criteria.
2. **Accidental secret leakage through tickets**: developers frequently paste AWS keys, OpenAI/Anthropic tokens, Postgres connection URIs, or JWTs into Jira comments/descriptions—which immediately leak into external LLM prompts when an agent reads the ticket.
3. **No traceable pre-ship verification loop**: teams can't see inside Jira whether Claude Code or Cursor actually ran tests and verified acceptance criteria before merging.

## What ShipSafe Context Delivers

### 1. Native Atlassian MCP Server (`rovo:mcp`) — 4 Production Tools
- **`get-safe-ship-context`**: Fetches Jira issue details, comments, subtasks, blockers, and linked Confluence page excerpts, **automatically redacts 12+ classes of plaintext credentials server-side (`[REDACTED:...]`)**, and returns a clean Context Brief + Ship Confidence score.
- **`audit-issue-secrets`**: Audits any ticket & its linked docs for exposed credentials and returns masked locations only (never raw secrets).
- **`evaluate-ship-readiness`**: Scores a single ticket (`issueKey`) or an entire active project sprint (`projectKey`) across 5 transparent engineering pillars (`READY` / `NEEDS_CONTEXT` / `BLOCKED`).
- **`record-agent-verification`**: Lets Claude Code, Cursor, or Rovo post structured pre-ship verification receipts directly onto Jira Issue Properties + a formatted Jira comment, updating the UI Panel immediately.

### 2. Native Forge UI Kit Views (Zero External Backend Required)
- **Jira Issue Panel (`ShipSafe Readiness`)**: Live `0–100` Ship Confidence gauge, `READY / NEEDS_CONTEXT / BLOCKED` lozenge, 5-pillar breakdown table, secret exposure alert banner, unresolved blockers, agent verification receipt feed, and 1-click sign-off.
- **Jira Project Page (`ShipSafe Release Radar`)**: Project-wide sprint readiness dashboard aggregating average confidence, blocked count, secret alerts, and top missing action per ticket.

### 3. Native Rovo Agent (`ShipSafe Release Guardian`)
- Uses all 4 actions directly inside Atlassian Rovo Chat for PMs, QA, and Tech Leads.

### 4. Drop-in Open-Source Agent Skill (`skills/shipsafe-context/SKILL.md`)
Copy `skills/shipsafe-context/SKILL.md` into `.claude/skills/shipsafe-context/SKILL.md` or `.cursor/skills/` so Claude Code & Cursor automatically pull secret-redacted Jira+Confluence context before coding and record verification receipts before opening a PR.

## 5-Pillar Ship Confidence Model (0–100)

| Pillar | Max Points | Hard Gate |
| :--- | :---: | :--- |
| 1. Secret Hygiene (12 credential detectors) | 25 | Critical secret → forces **`BLOCKED`** |
| 2. Acceptance Criteria & Scope Clarity | 25 | Checks description depth, headings, checklists |
| 3. Context & Documentation Coverage | 20 | Linked Confluence specs/ADRs, remote links, comments |
| 4. Blocker & Dependency Health | 15 | Unresolved `is blocked by` link → forces **`BLOCKED`** |
| 5. AI Agent Verification Trail | 15 | `FAILED` receipt → forces **`BLOCKED`** |

## Local Verification & Forge Lint

```bash
npm install
npm test
npx forge lint
```

## Deploy to Your Atlassian Cloud Developer Site

```bash
forge login
forge register
forge deploy
forge install
```
