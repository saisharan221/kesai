import { describe, expect, test } from "bun:test";
import { createApp } from "./app.ts";
import { fakeFetch, fixtureCatalog, TEST_ENV } from "./testing.ts";
import { collectWorkflowEvidence, type ToolCaller } from "./workflow-evidence.ts";

function caller(): ToolCaller {
  const app = createApp({ catalog: () => fixtureCatalog(), fetch: fakeFetch().fetch });
  let id = 0;
  return async (name, args) => {
    const response = await app.request(
      "/mcp",
      {
        method: "POST",
        headers: {
          "content-type": "application/json",
          accept: "application/json, text/event-stream",
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: ++id,
          method: "tools/call",
          params: { name, arguments: args },
        }),
      },
      TEST_ENV,
    );
    if (response.status !== 200) throw new Error("HTTP request failed");
    const body = await response.json();
    if (body.error) throw new Error("RPC failed");
    return body.result;
  };
}

function changed(change: (name: string, data: Record<string, unknown>) => void): ToolCaller {
  const call = caller();
  return async (name, args) => {
    const result = (await call(name, args)) as { structuredContent: Record<string, unknown> };
    change(name, result.structuredContent);
    return result;
  };
}

const PICK = "shadcn/dialog";

describe("reproducible MCP workflow evidence (fixtures, not a live catalog)", () => {
  test("records requests and credited source without claiming app verification", async () => {
    const result = await collectWorkflowEvidence(caller(), PICK);
    expect(result.selection.id).toBe(PICK);
    expect(result.steps.map((step) => step.request.name)).toEqual([
      "search_components",
      "compare_components",
      "get_component_source",
    ]);
    expect(result.steps[1]?.request.arguments).not.toHaveProperty("maxSizeKb");
    expect(result.verification.installedInApp).toBe(false);
    expect(result.verification.appBuildPassed).toBeNull();
    expect(JSON.stringify(result)).toContain("MIT");
  });

  test("stops on a tool error", async () => {
    const call: ToolCaller = async () => ({ isError: true });
    await expect(collectWorkflowEvidence(call, PICK)).rejects.toThrow();
  });

  test("stops on an unconfigured catalog", async () => {
    const call: ToolCaller = async () => ({ structuredContent: { dbConfigured: false } });
    await expect(collectWorkflowEvidence(call, PICK)).rejects.toThrow("Catalog is not configured");
  });

  test("does not invent a fallback for an empty constrained search", async () => {
    const call = changed((name, data) => {
      if (name === "search_components") data.components = [];
    });
    await expect(collectWorkflowEvidence(call, PICK)).rejects.toThrow("No measured MIT dialog");
  });

  test("unknown size is not zero", async () => {
    const call = changed((name, data) => {
      if (name === "search_components") {
        for (const row of data.components as Record<string, unknown>[]) row.sizeKB = null;
      }
    });
    await expect(collectWorkflowEvidence(call, PICK)).rejects.toThrow("No measured MIT dialog");
  });

  test("comparison must contain the constrained pick", async () => {
    const call = changed((name, data) => {
      if (name === "compare_components") data.components = [];
    });
    await expect(collectWorkflowEvidence(call, PICK)).rejects.toThrow("No constrained search result");
  });

  test("missing source is not a successful session", async () => {
    const call = changed((name, data) => {
      if (name === "get_component_source") data.source = null;
    });
    await expect(collectWorkflowEvidence(call, PICK)).rejects.toThrow();
  });

  test("truncated source is not complete evidence", async () => {
    const call = changed((name, data) => {
      if (name === "get_component_source") {
        (data.source as Record<string, unknown>).truncated = true;
      }
    });
    await expect(collectWorkflowEvidence(call, PICK)).rejects.toThrow();
  });

  test("changed licence invalidates the selected candidate", async () => {
    const call = changed((name, data) => {
      if (name === "get_component_source") data.licence = "unknown";
    });
    await expect(collectWorkflowEvidence(call, PICK)).rejects.toThrow("metadata changed");
  });
});
