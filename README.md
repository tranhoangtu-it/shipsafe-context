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

## 1-Click Install on Your Jira & Confluence Cloud Site (Production `v2.0.0` · Runs on Atlassian)

- **[Install ShipSafe Context (Atlassian Forge Distribution Link)](https://developer.atlassian.com/console/install/80ba744b-ce25-405d-a0ef-ee0bb6150a0e?signature=AYABeH8LU5AhfwFzGmt3bzDo5OMAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBKamoXpDB9CxokYYEI4yyYgAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDJf%2BC6uduBs%2Bhy1gqwIBEIA7wM3hARylNdi14SJLRi7C1ryD%2F5vsmFnibEpVE4GR1vcZ%2Fjai%2BLtNGXc3pVIKJWP6jD7qDj64W0Z4aygAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgExyLo7k90QcCbfqhgsRxc5AAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMIgIkKyiC1%2BVbUad4AgEQgDun2U%2FUlYMQIKL6l7xvV4z1EXeh7Qhekj%2F%2BeLB%2ByJZV8284fL13paa4I6NCyh8eOJBF6aVNe%2FVacpcURAAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEARFnZC%2BoUkWPjoVzMY8kbN0AAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAxdi9T3V3n0nFeWUjwCARCAOyJy44stthgQOQQv8Zr0ztNQyud4WsBZOHVH8awOQJ8JoYL4SQWn4EGh2siIS6TYv2lVQQEn2iyk11iLAgAAAAAMAAAQAAAAAAAAAAAAAAAAAOFRCxx2zrwqsdqV%2ByXEk9f%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADKuGI%2B6yKrStt6vD09xorknwa8onsQ6adgB%2B7sLwPPVsyBSTctddoIKBnbOsDHzI1nA3hSYg0%2FO7VzrqiPUJ72lGKE%3D&product=jira&product=confluence)**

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

## Links
- Demo video (3:50): https://youtu.be/cd-u6Nxbt6I
- Devpost submission: https://devpost.com/software/shipsafe-context-bovjn9
- One-click install (Jira + Confluence): https://is.gd/1qaNCT
