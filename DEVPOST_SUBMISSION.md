# DEVPOST SUBMISSION DRAFT — CODEGEIST 2026 (`ShipSafe Context`)

- **Project Name**: `ShipSafe Context`
- **Public GitHub Repo**: `https://github.com/tranhoangtu-it/shipsafe-context`
- **Public Forge Installation Link (Jira + Confluence, Production v2.0.0, Runs on Atlassian)**:
  `https://developer.atlassian.com/console/install/80ba744b-ce25-405d-a0ef-ee0bb6150a0e?signature=AYABeH8LU5AhfwFzGmt3bzDo5OMAAAADAAdhd3Mta21zAEthcm46YXdzOmttczp1cy13ZXN0LTI6NzA5NTg3ODM1MjQzOmtleS83MDVlZDY3MC1mNTdjLTQxYjUtOWY5Yi1lM2YyZGNjMTQ2ZTcAuAECAQB4CxqLTo9l4lqXuFjNim1xJM%2Bp%2F3TVP9xHS2BrU5DRRucBKamoXpDB9CxokYYEI4yyYgAAAH4wfAYJKoZIhvcNAQcGoG8wbQIBADBoBgkqhkiG9w0BBwEwHgYJYIZIAWUDBAEuMBEEDJf%2BC6uduBs%2Bhy1gqwIBEIA7wM3hARylNdi14SJLRi7C1ryD%2F5vsmFnibEpVE4GR1vcZ%2Fjai%2BLtNGXc3pVIKJWP6jD7qDj64W0Z4aygAB2F3cy1rbXMAS2Fybjphd3M6a21zOmV1LXdlc3QtMTo3MDk1ODc4MzUyNDM6a2V5LzQ2MzBjZTZiLTAwYzMtNGRlMi04NzdiLTYyN2UyMDYwZTVjYwC4AQICAHi9bVMAkme4qVQX1fQHo6ePw3H40A7cGfz7yrmSfBWMXgExyLo7k90QcCbfqhgsRxc5AAAAfjB8BgkqhkiG9w0BBwagbzBtAgEAMGgGCSqGSIb3DQEHATAeBglghkgBZQMEAS4wEQQMIgIkKyiC1%2BVbUad4AgEQgDun2U%2FUlYMQIKL6l7xvV4z1EXeh7Qhekj%2F%2BeLB%2ByJZV8284fL13paa4I6NCyh8eOJBF6aVNe%2FVacpcURAAHYXdzLWttcwBLYXJuOmF3czprbXM6dXMtZWFzdC0xOjcwOTU4NzgzNTI0MzprZXkvNmMxMjBiYTAtNGNkNS00OTg1LWI4MmUtNDBhMDQ5NTJjYzU3ALgBAgIAeDYASx0XCjkny4iLV6vz%2BKtEGSGT6kdt0QRpkn6D%2FlVEARFnZC%2BoUkWPjoVzMY8kbN0AAAB%2BMHwGCSqGSIb3DQEHBqBvMG0CAQAwaAYJKoZIhvcNAQcBMB4GCWCGSAFlAwQBLjARBAxdi9T3V3n0nFeWUjwCARCAOyJy44stthgQOQQv8Zr0ztNQyud4WsBZOHVH8awOQJ8JoYL4SQWn4EGh2siIS6TYv2lVQQEn2iyk11iLAgAAAAAMAAAQAAAAAAAAAAAAAAAAAOFRCxx2zrwqsdqV%2ByXEk9f%2F%2F%2F%2F%2FAAAAAQAAAAAAAAAAAAAAAQAAADKuGI%2B6yKrStt6vD09xorknwa8onsQ6adgB%2B7sLwPPVsyBSTctddoIKBnbOsDHzI1nA3hSYg0%2FO7VzrqiPUJ72lGKE%3D&product=jira&product=confluence`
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
