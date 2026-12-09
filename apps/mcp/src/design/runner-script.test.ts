import { describe, expect, test } from "bun:test";
import { buildRunnerScript, RUNNER_PATH, runnerScriptResponse } from "./runner-script.ts";

describe("hosted design runner script", () => {
  test("exports the canonical runner path", () => {
    expect(RUNNER_PATH).toBe("/design/run.mjs");
  });

  test("substitutes the MCP origin, strips trailing slashes, and stays compact (<16 KB)", () => {
    const script = buildRunnerScript("https://mcp.kesai.dev/");
    expect(script).toContain('const DEFAULT_MCP_URL = "https://mcp.kesai.dev";');
    expect(script).not.toContain("__KESAI_DEFAULT_MCP_URL__");
    expect(Buffer.byteLength(script, "utf8")).toBeLessThan(16 * 1024);

    const localScript = buildRunnerScript("http://localhost:8787/");
    expect(localScript).toContain('const DEFAULT_MCP_URL = "http://localhost:8787";');

    const fallbackScript = buildRunnerScript("not a valid url");
    expect(fallbackScript).toContain('const DEFAULT_MCP_URL = "https://mcp.kesai.dev";');
  });

  test("produces syntactically valid JavaScript with no unescaped template bugs", () => {
    const script = buildRunnerScript("https://mcp.kesai.dev");
    expect(() => new Function(script)).not.toThrow();
    expect(script).not.toContain("${");

    // Also verify special/adversarial origin input cannot break syntax.
    const tricky = buildRunnerScript('https://example.com/a"b');
    expect(() => new Function(tricky)).not.toThrow();
  });

  test("includes browser/channel fallback discovery and actionable 401 upload guidance", () => {
    const script = buildRunnerScript("https://mcp.kesai.dev");
    expect(script).toContain("--browser-path");
    expect(script).toContain("--channel");
    expect(script).toContain("PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH");
    expect(script).toContain("ms-playwright");
    expect(script).toContain("discoverBrowsers");
    expect(script).toContain("launchBrowser");
    expect(script).toContain("using fallback browser");
    expect(script).toContain("get_design_playbook");
    expect(script).toContain("kdu_...");
  });

  test("runnerScriptResponse sets JS content-type, wildcard CORS, and 5-minute cache", async () => {
    const res = runnerScriptResponse("https://mcp.kesai.dev");
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toBe("text/javascript; charset=utf-8");
    expect(res.headers.get("access-control-allow-origin")).toBe("*");
    expect(res.headers.get("cache-control")).toBe("public, max-age=300");

    const body = await res.text();
    expect(body).toContain('const DEFAULT_MCP_URL = "https://mcp.kesai.dev";');
    expect(body).toContain("/design/audits");
    expect(body).toContain("__kesaiAuditRoot");
    expect(body).toContain("__kesaiAuditMaxExamples");
    expect(body).toContain("document.fonts");
  });

  test("fails fast on ds_/aud_/placeholder tokens before launching Chromium and saves --out before upload", () => {
    const script = buildRunnerScript("https://mcp.kesai.dev");
    expect(script).toContain("design session ID");
    expect(script).toContain("audit ID");
    // Ensure --out is written before upload failures can discard completed Chromium audits
    const saveOutIdx = script.indexOf("writeOut");
    const uploadIdx = script.indexOf('"/design/audits"');
    expect(saveOutIdx).toBeGreaterThan(-1);
    expect(saveOutIdx).toBeLessThan(uploadIdx);
  });
});
