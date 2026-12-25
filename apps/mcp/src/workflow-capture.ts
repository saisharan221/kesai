// Standalone CLI; never imported by the deployed Worker.
import { mkdir, rename } from "node:fs/promises";
import { dirname } from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { CLIENT_INFO, collectWorkflowEvidence } from "./workflow-evidence.ts";

async function main() {
  const mode = process.argv[2];
  if (process.argv.length !== 3 || (mode !== "--fixture" && mode !== "--live")) {
    throw new Error("Usage: bun apps/mcp/src/workflow-capture.ts --fixture|--live");
  }
  const fixture = mode === "--fixture";
  const endpoint = fixture ? "https://kesai.test/mcp" : "https://mcp.kesai.dev/mcp";
  const token = fixture ? undefined : process.env.KESAI_MCP_TOKEN;
  if (!fixture && !token) {
    throw new Error("Live capture requires KESAI_MCP_TOKEN in the environment");
  }
  const selectedId = fixture ? "shadcn/dialog" : process.env.KESAI_COMPONENT_ID;
  if (!selectedId) {
    throw new Error("Live capture requires KESAI_COMPONENT_ID from a reviewed search result");
  }
  let transportFetch: typeof fetch | undefined;
  if (fixture) {
    const { createApp } = await import("./app.ts");
    const { fakeFetch, fixtureCatalog, TEST_ENV } = await import("./testing.ts");
    const app = createApp({ catalog: () => fixtureCatalog(), fetch: fakeFetch().fetch });
    transportFetch = ((input: RequestInfo | URL, init?: RequestInit) =>
      app.fetch(new Request(input, init), TEST_ENV)) as typeof fetch;
  }
  const client = new Client(CLIENT_INFO, { capabilities: {} });
  const transport = new StreamableHTTPClientTransport(new URL(endpoint), {
    requestInit: {
      redirect: "error",
      ...(token ? { headers: { Authorization: `Bearer ${token}` } } : {}),
    },
    ...(transportFetch ? { fetch: transportFetch } : {}),
  });
  try {
    await client.connect(transport);
    const listed = await client.listTools();
    const names = listed.tools.map((tool) => tool.name);
    for (const name of ["search_components", "compare_components", "get_component_source"]) {
      if (!names.includes(name)) throw new Error(`Required tool unavailable: ${name}`);
    }
    const evidence = await collectWorkflowEvidence(
      (name, args) => client.callTool({ name, arguments: args }),
      selectedId,
    );
    const report = {
      schemaVersion: 1,
      evidenceKind: fixture ? "deterministic-fixture-not-live-catalog" : "authenticated-live-catalog",
      capturedAt: new Date().toISOString(),
      endpoint,
      client: CLIENT_INFO,
      bunVersion: Bun.version,
      repositoryRevision: process.env.GITHUB_SHA ?? null,
      server: client.getServerVersion(),
      availableToolNames: names,
      ...evidence,
    };
    const output =
      process.env.MCP_EVIDENCE_OUTPUT ??
      `artifacts/mcp-workflow-${fixture ? "fixture" : "live"}.json`;
    await mkdir(dirname(output), { recursive: true });
    // No request headers, environment values, tokens or account information are serialized.
    const pending = `${output}.${process.pid}.tmp`;
    await Bun.write(pending, `${JSON.stringify(report, null, 2)}\n`);
    await rename(pending, output);
    console.log(`Saved ${report.evidenceKind} evidence to ${output}`);
  } finally {
    await client.close();
  }
}

if (import.meta.main) {
  main().catch(() => {
    // SDK errors may contain transport details. Keep credentials out of logs.
    console.error(
      "Capture failed. Do not use an artifact without checking its capture date and evidence kind.",
    );
    process.exitCode = 1;
  });
}
