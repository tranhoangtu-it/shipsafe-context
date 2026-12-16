import test from "node:test";
import assert from "node:assert/strict";

import { scanAndRedactText } from "../src/core/redactor.js";
import { adfToText, extractConfluencePageIds, stripHtmlToText } from "../src/core/adf.js";
import { analyzeIssueShipReadiness } from "../src/core/analyzer.js";

test("Redactor detects and masks AWS, OpenAI, Anthropic, GitHub, and Postgres secrets without returning raw values", () => {
  const sample = [
    "AWS_KEY=AKIA1234567890ABCDEF",
    "OPENAI=sk-proj-1234567890abcdefghijklmnop",
    "ANTHROPIC=sk-ant-1234567890abcdefghijkl",
    "DB=postgres://admin:SuperSecretPass99@prod.db.internal:5432/app",
    "GH=ghp_1234567890abcdefghij1234567890abcd",
  ].join("\n");

  const { redactedText, findings } = scanAndRedactText(sample, "description");
  assert.ok(findings.length >= 5);
  assert.ok(!redactedText.includes("AKIA1234567890ABCDEF"));
  assert.ok(!redactedText.includes("SuperSecretPass99"));
  assert.ok(!redactedText.includes("sk-proj-1234567890"));
  assert.ok(redactedText.includes("[REDACTED:AWS_ACCESS_KEY]"));
  assert.ok(redactedText.includes("[REDACTED:DB_CONNECTION_URI]"));
  for (const f of findings) {
    assert.ok(!f.maskedPreview.includes("SuperSecretPass99"));
  }
});

test("ADF parser extracts headings, checklists, links, and Confluence page IDs", () => {
  const adf = {
    type: "doc",
    version: 1,
    content: [
      { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Acceptance Criteria" }] },
      {
        type: "taskList",
        content: [
          { type: "taskItem", attrs: { state: "DONE" }, content: [{ type: "text", text: "Add unit tests" }] },
          { type: "taskItem", attrs: { state: "TODO" }, content: [{ type: "text", text: "Update runbook" }] },
        ],
      },
      { type: "inlineCard", attrs: { url: "https://acme.atlassian.net/wiki/spaces/ENG/pages/987654321/Auth-ADR" } },
    ],
  };

  const text = adfToText(adf);
  assert.match(text, /## Acceptance Criteria/);
  assert.match(text, /- \[x\] Add unit tests/);
  assert.match(text, /- \[ \] Update runbook/);

  const ids = extractConfluencePageIds(text, []);
  assert.deepEqual(ids, ["987654321"]);
  assert.equal(stripHtmlToText("<h1>ADR</h1><p>Use <b>OAuth2</b> &amp; PKCE.</p>"), "ADR\nUse OAuth2 & PKCE.");
});

test("Analyzer returns READY (score >= 90) when issue has clean secrets, criteria, Confluence doc, no blockers, and passing agent verification", () => {
  const issue = {
    key: "ENG-42",
    fields: {
      summary: "Enforce OAuth2 PKCE on token exchange endpoint",
      status: { name: "In Review", statusCategory: { key: "indeterminate" } },
      priority: { name: "High" },
      issuetype: { name: "Story" },
      parent: { key: "ENG-10" },
      labels: ["security", "auth"],
      description:
        "Implement strict OAuth2 PKCE S256 verification on the public token exchange endpoint according to our linked architecture decision record.\n\nAcceptance Criteria:\n- [x] Reject missing code_verifier with HTTP 400\n- [x] Verify S256 digest matches stored code_challenge\n- [x] Add automated integration tests covering replay attempts",
      comment: {
        comments: [{ id: "1", author: { displayName: "Alex" }, body: "Reviewed edge cases for URL-safe base64." }],
      },
      issuelinks: [],
      subtasks: [],
    },
  };

  const report = analyzeIssueShipReadiness({
    issue,
    remoteLinks: [{ object: { title: "PR #128", url: "https://github.com/acme/api/pull/128" } }],
    confluencePages: [{ id: "987654", title: "OAuth2 ADR", excerpt: "All public clients must use PKCE S256." }],
    verifications: [
      {
        agentName: "Claude Code",
        status: "PASSED",
        testsPassed: true,
        branchOrCommit: "feat/eng-42-pkce",
        summary: "24/24 unit & integration tests passed.",
        recordedAt: "2026-12-16T06:00:00Z",
      },
    ],
  });

  assert.equal(report.verdict, "READY");
  assert.equal(report.score, 100);
  assert.equal(report.secretFindings.length, 0);
  assert.equal(report.blockingReasons.length, 0);
});

test("Analyzer forces BLOCKED verdict when plaintext critical secret is found in a comment", () => {
  const issue = {
    key: "ENG-99",
    fields: {
      summary: "Debug staging database timeout",
      status: { name: "In Progress" },
      description:
        "Acceptance Criteria:\n- [ ] Fix connection pool timeout under load\n- [ ] Verify latency < 50ms under 500 concurrent requests across all workers",
      comment: {
        comments: [
          {
            id: "10",
            author: { displayName: "Dev" },
            body: "Here is the failing string: postgres://root:MyProdPassword123@db.internal:5432/prod",
          },
        ],
      },
      issuelinks: [],
      subtasks: [],
    },
  };

  const report = analyzeIssueShipReadiness({ issue });
  assert.equal(report.verdict, "BLOCKED");
  assert.equal(report.pillars.secretHygiene.score, 0);
  assert.equal(report.secretFindings.length, 1);
  assert.ok(!report.safeContextBrief.recentComments[0].body.includes("MyProdPassword123"));
  assert.ok(report.safeContextBrief.recentComments[0].body.includes("[REDACTED:DB_CONNECTION_URI]"));
});

test("Analyzer forces BLOCKED verdict when an unresolved blocking issue exists", () => {
  const issue = {
    key: "ENG-105",
    fields: {
      summary: "Launch billing v2",
      status: { name: "Ready for Release" },
      description: "Acceptance Criteria:\n- [x] Migrate invoices\n- [x] Verify webhook retries end to end across all tenant accounts",
      comment: { comments: [] },
      issuelinks: [
        {
          type: { inward: "is blocked by" },
          inwardIssue: {
            key: "ENG-101",
            fields: { summary: "Fix Stripe idempotency bug", status: { name: "In Progress", statusCategory: { key: "indeterminate" } } },
          },
        },
      ],
      subtasks: [],
    },
  };

  const report = analyzeIssueShipReadiness({ issue });
  assert.equal(report.verdict, "BLOCKED");
  assert.equal(report.blockingIssues.length, 1);
  assert.equal(report.blockingIssues[0].key, "ENG-101");
});
