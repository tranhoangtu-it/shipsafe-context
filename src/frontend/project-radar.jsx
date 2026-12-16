import React, { useEffect, useState } from "react";
import ForgeReconciler, {
  Box,
  Button,
  DynamicTable,
  Heading,
  Inline,
  Lozenge,
  SectionMessage,
  Spinner,
  Stack,
  Text,
  xcss,
} from "@forge/react";
import { invoke } from "@forge/bridge";

const metricBox = xcss({
  padding: "space.150",
  backgroundColor: "elevation.surface.sunken",
  borderRadius: "border.radius.100",
  minWidth: "130px",
});

function verdictAppearance(verdict) {
  if (verdict === "READY") return "success";
  if (verdict === "BLOCKED") return "removed";
  return "moved";
}

const RadarApp = () => {
  const [radar, setRadar] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const loadRadar = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await invoke("getProjectReleaseRadar", { maxResults: 15 });
      setRadar(data);
    } catch (err) {
      setError(err?.message || "Failed to load project release radar.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRadar();
  }, []);

  if (loading) {
    return (
      <Inline space="space.100" alignBlock="center">
        <Spinner size="large" />
        <Text>Scanning active project tickets for release readiness &amp; secret hygiene…</Text>
      </Inline>
    );
  }

  if (error) {
    return (
      <SectionMessage title="Release Radar Error" appearance="error">
        <Text>{error}</Text>
      </SectionMessage>
    );
  }

  if (!radar) return null;

  const rows = radar.issues.map((item) => ({
    key: item.issueKey,
    cells: [
      { key: "issueKey", content: item.issueKey },
      { key: "summary", content: item.summary },
      { key: "score", content: `${item.score}/100` },
      {
        key: "verdict",
        content: <Lozenge appearance={verdictAppearance(item.verdict)}>{item.verdict}</Lozenge>,
      },
      {
        key: "secrets",
        content:
          item.secretsCount > 0 ? (
            <Lozenge appearance="removed">{item.secretsCount} SECRET(S)</Lozenge>
          ) : (
            <Lozenge appearance="success">CLEAN</Lozenge>
          ),
      },
      { key: "agent", content: item.latestVerification },
      { key: "action", content: item.topAction },
    ],
  }));

  return (
    <Stack space="space.250">
      <Inline spread="space-between" alignBlock="center">
        <Stack space="space.050">
          <Heading as="h2">ShipSafe Release Radar — {radar.projectKey}</Heading>
          <Text>
            Live pre-ship readiness &amp; MCP secret-hygiene audit across active sprint issues.
          </Text>
        </Stack>
        <Button appearance="primary" onClick={loadRadar}>
          Rescan Project
        </Button>
      </Inline>

      <Inline space="space.150" shouldWrap>
        <Box xcss={metricBox}>
          <Text>Avg Confidence</Text>
          <Heading as="h3">{radar.averageConfidence}/100</Heading>
        </Box>
        <Box xcss={metricBox}>
          <Text>Ready to Ship</Text>
          <Heading as="h3">{radar.readyCount}</Heading>
        </Box>
        <Box xcss={metricBox}>
          <Text>Needs Context</Text>
          <Heading as="h3">{radar.needsContextCount}</Heading>
        </Box>
        <Box xcss={metricBox}>
          <Text>Blocked</Text>
          <Heading as="h3">{radar.blockedCount}</Heading>
        </Box>
        <Box xcss={metricBox}>
          <Text>Exposed Secrets</Text>
          <Heading as="h3">{radar.totalSecretsDetected}</Heading>
        </Box>
      </Inline>

      {radar.totalSecretsDetected > 0 && (
        <SectionMessage
          title="Plaintext Credentials Detected in Active Tickets"
          appearance="error"
        >
          <Text>
            {radar.totalSecretsDetected} credential pattern(s) found across scanned tickets. ShipSafe MCP
            automatically masks these before external coding agents read them, but rotation is required.
          </Text>
        </SectionMessage>
      )}

      <DynamicTable
        head={{
          cells: [
            { key: "issueKey", content: "Key" },
            { key: "summary", content: "Summary" },
            { key: "score", content: "Score" },
            { key: "verdict", content: "Verdict" },
            { key: "secrets", content: "Secret Hygiene" },
            { key: "agent", content: "Agent Check" },
            { key: "action", content: "Top Action Needed" },
          ],
        }}
        rows={rows}
        emptyView={<Text>No open issues found in {radar.projectKey}.</Text>}
      />
    </Stack>
  );
};

ForgeReconciler.render(
  <React.StrictMode>
    <RadarApp />
  </React.StrictMode>
);
