import React, { useEffect, useState } from "react";
import ForgeReconciler, {
  Badge,
  Box,
  Button,
  ButtonGroup,
  DynamicTable,
  Heading,
  Inline,
  Lozenge,
  ProgressBar,
  SectionMessage,
  Spinner,
  Stack,
  Text,
  xcss,
} from "@forge/react";
import { invoke } from "@forge/bridge";

const cardStyle = xcss({
  padding: "space.150",
  backgroundColor: "elevation.surface.sunken",
  borderRadius: "border.radius.100",
});

function verdictAppearance(verdict) {
  if (verdict === "READY") return "success";
  if (verdict === "BLOCKED") return "removed";
  return "moved";
}

function verdictLabel(verdict) {
  if (verdict === "READY") return "READY TO SHIP";
  if (verdict === "BLOCKED") return "BLOCKED";
  return "NEEDS CONTEXT";
}

const App = () => {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);

  const loadReport = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await invoke("getIssueReadiness");
      setReport(data);
    } catch (err) {
      setError(err?.message || "Failed to evaluate issue readiness.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReport();
  }, []);

  const handleRecordVerification = async () => {
    setSaving(true);
    setNotice(null);
    setError(null);
    try {
      const res = await invoke("recordQuickVerification", {
        agentName: "ShipSafe Jira Reviewer",
        status: "PASSED",
        testsPassed: true,
        summary: "Manual pre-ship readiness & acceptance criteria check verified inside Jira.",
        postComment: true,
      });
      setReport(res.report);
      setNotice("Pre-ship verification receipt recorded and posted to issue.");
    } catch (err) {
      setError(err?.message || "Failed to record verification.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <Inline space="space.100" alignBlock="center">
        <Spinner size="medium" />
        <Text>Running ShipSafe Context &amp; Secret Audit…</Text>
      </Inline>
    );
  }

  if (error) {
    return (
      <Stack space="space.150">
        <SectionMessage title="Audit Error" appearance="error">
          <Text>{error}</Text>
        </SectionMessage>
        <Button appearance="primary" onClick={loadReport}>
          Retry Audit
        </Button>
      </Stack>
    );
  }

  if (!report) return null;

  const { pillars } = report;
  const pillarRows = [
    {
      key: "secrets",
      cells: [
        { key: "name", content: "1. Secret Hygiene (MCP Safe)" },
        { key: "score", content: `${pillars.secretHygiene.score} / ${pillars.secretHygiene.max}` },
        {
          key: "detail",
          content:
            pillars.secretHygiene.findingsCount === 0
              ? "Clean — safe for external MCP agents"
              : `${pillars.secretHygiene.findingsCount} credential(s) detected & auto-redacted`,
        },
      ],
    },
    {
      key: "criteria",
      cells: [
        { key: "name", content: "2. Acceptance Criteria & Clarity" },
        { key: "score", content: `${pillars.acceptanceCriteria.score} / ${pillars.acceptanceCriteria.max}` },
        {
          key: "detail",
          content: `${pillars.acceptanceCriteria.wordCount} words · ${pillars.acceptanceCriteria.checklistCount} checklist items`,
        },
      ],
    },
    {
      key: "context",
      cells: [
        { key: "name", content: "3. Linked Context & Docs" },
        { key: "score", content: `${pillars.contextCoverage.score} / ${pillars.contextCoverage.max}` },
        {
          key: "detail",
          content: `${pillars.contextCoverage.confluencePages} Confluence page(s) · ${pillars.contextCoverage.remoteLinks} remote link(s)`,
        },
      ],
    },
    {
      key: "blockers",
      cells: [
        { key: "name", content: "4. Dependency & Blocker Health" },
        { key: "score", content: `${pillars.dependencyHealth.score} / ${pillars.dependencyHealth.max}` },
        {
          key: "detail",
          content: `${pillars.dependencyHealth.blockingIssues} blocker(s) · ${pillars.dependencyHealth.openSubtasks} open subtask(s)`,
        },
      ],
    },
    {
      key: "verification",
      cells: [
        { key: "name", content: "5. AI Agent Verification Trail" },
        { key: "score", content: `${pillars.agentVerification.score} / ${pillars.agentVerification.max}` },
        {
          key: "detail",
          content: `Latest: ${pillars.agentVerification.latestStatus} (${pillars.agentVerification.verificationCount} total)`,
        },
      ],
    },
  ];

  return (
    <Stack space="space.200">
      <Box xcss={cardStyle}>
        <Stack space="space.100">
          <Inline spread="space-between" alignBlock="center">
            <Inline space="space.100" alignBlock="center">
              <Heading as="h3">Ship Confidence: {report.score}/100</Heading>
              <Lozenge appearance={verdictAppearance(report.verdict)}>
                {verdictLabel(report.verdict)}
              </Lozenge>
            </Inline>
            <ButtonGroup>
              <Button appearance="subtle" onClick={loadReport}>
                Refresh
              </Button>
              <Button appearance="primary" isDisabled={saving} onClick={handleRecordVerification}>
                {saving ? "Saving…" : "Record Pre-Ship Sign-Off"}
              </Button>
            </ButtonGroup>
          </Inline>
          <ProgressBar
            value={Math.max(0, Math.min(1, report.score / 100))}
            appearance={report.verdict === "READY" ? "success" : "default"}
          />
        </Stack>
      </Box>

      {notice && (
        <SectionMessage appearance="confirmation">
          <Text>{notice}</Text>
        </SectionMessage>
      )}

      {report.secretFindings.length > 0 && (
        <SectionMessage
          title={`Secret Exposure Alert (${report.secretFindings.length} finding${report.secretFindings.length > 1 ? "s" : ""})`}
          appearance="error"
        >
          <Stack space="space.050">
            <Text>
              ShipSafe automatically redacts these before returning context to Claude Code / Cursor / Rovo MCP,
              but you should rotate and remove them from Jira immediately:
            </Text>
            {report.secretFindings.slice(0, 6).map((f, idx) => (
              <Text key={`${f.ruleId}-${idx}`}>
                • [{f.severity}] {f.label} in {f.location} ({f.maskedPreview})
              </Text>
            ))}
          </Stack>
        </SectionMessage>
      )}

      {report.blockingIssues.length > 0 && (
        <SectionMessage title="Unresolved Blocking Issues" appearance="warning">
          <Stack space="space.050">
            {report.blockingIssues.map((b) => (
              <Text key={b.key}>
                • {b.key} ({b.status}): {b.summary}
              </Text>
            ))}
          </Stack>
        </SectionMessage>
      )}

      <DynamicTable
        head={{
          cells: [
            { key: "name", content: "Readiness Pillar" },
            { key: "score", content: "Score" },
            { key: "detail", content: "Evidence" },
          ],
        }}
        rows={pillarRows}
      />

      {report.actionItems.length > 0 && (
        <Stack space="space.050">
          <Heading as="h4">Recommended Actions Before Shipping</Heading>
          {report.actionItems.map((item, i) => (
            <Text key={i}>• {item}</Text>
          ))}
        </Stack>
      )}

      {report.verifications.length > 0 && (
        <Stack space="space.050">
          <Inline space="space.100" alignBlock="center">
            <Heading as="h4">Recent Agent Verification Receipts</Heading>
            <Badge>{report.verifications.length}</Badge>
          </Inline>
          {report.verifications.map((v) => (
            <Box key={v.id} xcss={cardStyle}>
              <Stack space="space.050">
                <Inline space="space.100" alignBlock="center">
                  <Lozenge appearance={v.status === "PASSED" ? "success" : v.status === "FAILED" ? "removed" : "moved"}>
                    {v.status}
                  </Lozenge>
                  <Text>{v.agentName}{v.branchOrCommit ? ` · ${v.branchOrCommit}` : ""}</Text>
                </Inline>
                <Text>{v.summary || "No summary provided."}</Text>
              </Stack>
            </Box>
          ))}
        </Stack>
      )}
    </Stack>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
