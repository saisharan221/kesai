import { describe, expect, test } from "bun:test";
import {
  callCheckDesign,
  DEFAULT_MCP_URL,
  discoverChromiumExecutables,
  expandMatrix,
  formatSummary,
  launchBrowser,
  parseArgs,
  runAuditCli,
  uploadAudits,
  VERSION,
  VIEWPORT_PRESETS,
} from "./runner.mjs";

function jsonResponse(body: unknown, status = 200, headers: Record<string, string> = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", ...headers },
  });
}

describe("parseArgs", () => {
  test("parses minimal URL with sensible defaults", () => {
    const parsed = parseArgs(["http://localhost:5173"], {});
    expect(parsed).toEqual({
      url: "http://localhost:5173/",
      viewports: ["desktop", "tablet", "phone"],
      theme: "light",
      root: undefined,
      maxExamples: undefined,
      wait: 300,
      waitFor: undefined,
      screenshots: undefined,
      out: undefined,
      upload: false,
      check: false,
      pattern: undefined,
      mode: undefined,
      mcpUrl: DEFAULT_MCP_URL,
      auditUrl: `${DEFAULT_MCP_URL}/design/audit.js`,
      token: undefined,
      browserPath: undefined,
      channel: undefined,
      json: false,
      help: false,
      version: false,
    });
  });

  test("parses all flags including inline = values and env token", () => {
    const parsed = parseArgs(
      [
        "https://staging.example.com/app",
        "--viewports",
        "desktop,1280x800,phone",
        "--theme=both",
        "--root",
        "#dashboard",
        "--max-examples=12",
        "--wait",
        "500",
        "--wait-for",
        "[data-ready]",
        "--screenshots",
        "./shots",
        "--out=./report.json",
        "--upload",
        "--check",
        "--pattern",
        "dashboard",
        "--mode",
        "platform",
        "--mcp-url",
        "http://localhost:8787/",
        "--json",
      ],
      { KESAI_TOKEN: "ksm_from_env" },
    );

    expect(parsed.url).toBe("https://staging.example.com/app");
    expect(parsed.viewports).toEqual(["desktop", "1280x800", "phone"]);
    expect(parsed.theme).toBe("both");
    expect(parsed.root).toBe("#dashboard");
    expect(parsed.maxExamples).toBe(12);
    expect(parsed.wait).toBe(500);
    expect(parsed.waitFor).toBe("[data-ready]");
    expect(parsed.screenshots).toBe("./shots");
    expect(parsed.out).toBe("./report.json");
    expect(parsed.upload).toBe(true);
    expect(parsed.check).toBe(true);
    expect(parsed.pattern).toBe("dashboard");
    expect(parsed.mode).toBe("platform");
    expect(parsed.mcpUrl).toBe("http://localhost:8787");
    expect(parsed.auditUrl).toBe("http://localhost:8787/design/audit.js");
    expect(parsed.token).toBe("ksm_from_env");
    expect(parsed.json).toBe(true);
  });

  test("CLI --token overrides KESAI_TOKEN and --audit-url overrides default", () => {
    const parsed = parseArgs(
      [
        "http://localhost:3000",
        "--token",
        "ksm_cli",
        "--audit-url",
        "https://cdn.example.com/audit.js",
      ],
      { KESAI_TOKEN: "ksm_env" },
    );
    expect(parsed.token).toBe("ksm_cli");
    expect(parsed.auditUrl).toBe("https://cdn.example.com/audit.js");
  });

  test("parses --browser-path and --channel without letting inherited env vars override explicit flags", () => {
    const fromPwEnv = parseArgs(["http://localhost:3000"], {
      PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH: "/opt/pw/chrome",
      CHROME_PATH: "/usr/bin/google-chrome",
    });
    // Env browser paths stay in env discovery so explicit --channel always wins.
    expect(fromPwEnv.browserPath).toBeUndefined();
    expect(fromPwEnv.channel).toBeUndefined();

    const fromChannelWithEnv = parseArgs(["http://localhost:3000", "--channel", "msedge"], {
      CHROME_PATH: "/stale/google-chrome",
    });
    expect(fromChannelWithEnv.browserPath).toBeUndefined();
    expect(fromChannelWithEnv.channel).toBe("msedge");

    const fromCli = parseArgs(
      ["http://localhost:3000", "--browser-path=/custom/chromium", "--channel", "chrome"],
      { PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH: "/opt/pw/chrome" },
    );
    expect(fromCli.browserPath).toBe("/custom/chromium");
    expect(fromCli.channel).toBe("chrome");

    expect(() => parseArgs(["http://localhost:3000", "--browser-path", "   "], {})).toThrow(
      /Invalid --browser-path/,
    );
    expect(() => parseArgs(["http://localhost:3000", "--channel", ""], {})).toThrow(
      /Invalid --channel/,
    );
  });

  test("allows --help and --version without a URL", () => {
    expect(parseArgs(["--help"], {}).help).toBe(true);
    expect(parseArgs(["-v"], {}).version).toBe(true);
  });

  test("rejects missing URL, bad protocols, invalid viewports, and out-of-range numbers", () => {
    expect(() => parseArgs([], {})).toThrow(/Missing required <url>/);
    expect(() => parseArgs(["ftp://example.com"], {})).toThrow(/Only http:\/\/ and https:\/\//);
    expect(() => parseArgs(["http://localhost:3000", "--theme", "sepia"], {})).toThrow(
      /Invalid --theme/,
    );
    expect(() => parseArgs(["http://localhost:3000", "--viewports", "watch"], {})).toThrow(
      /Unknown viewport/,
    );
    expect(() => parseArgs(["http://localhost:3000", "--max-examples", "25"], {})).toThrow(
      /Invalid --max-examples/,
    );
    expect(() => parseArgs(["http://localhost:3000", "--wait", "-5"], {})).toThrow(
      /Invalid --wait/,
    );
    expect(() => parseArgs(["http://localhost:3000", "--unknown"], {})).toThrow(/Unknown option/);
    expect(() => parseArgs(["http://localhost:3000", "http://other.com"], {})).toThrow(
      /Unexpected extra positional/,
    );
  });
});

describe("expandMatrix", () => {
  test("expands presets and custom WxH across light, dark, and both", () => {
    expect(VIEWPORT_PRESETS.desktop).toEqual([1440, 900]);
    expect(VIEWPORT_PRESETS.tablet).toEqual([820, 1180]);
    expect(VIEWPORT_PRESETS.phone).toEqual([390, 844]);

    const both = expandMatrix(["desktop", "1280x800", "phone"], "both");
    expect(both).toEqual([
      { name: "desktop-light", width: 1440, height: 900, colorScheme: "light" },
      { name: "desktop-dark", width: 1440, height: 900, colorScheme: "dark" },
      { name: "1280x800-light", width: 1280, height: 800, colorScheme: "light" },
      { name: "1280x800-dark", width: 1280, height: 800, colorScheme: "dark" },
      { name: "phone-light", width: 390, height: 844, colorScheme: "light" },
      { name: "phone-dark", width: 390, height: 844, colorScheme: "dark" },
    ]);
  });

  test("deduplicates repeated viewport names", () => {
    const entries = expandMatrix(["desktop", "desktop", "phone"], "dark");
    expect(entries).toEqual([
      { name: "desktop-dark", width: 1440, height: 900, colorScheme: "dark" },
      { name: "phone-dark", width: 390, height: 844, colorScheme: "dark" },
    ]);
  });
});

describe("uploadAudits", () => {
  test("uploads audits with optional bearer token and returns auditIds + expiresAt", async () => {
    const calls: Array<{ url: string; init: RequestInit }> = [];
    const fetchFn = async (url: string, init: RequestInit = {}) => {
      calls.push({ url, init });
      return jsonResponse({
        auditIds: ["aud_1", "aud_2"],
        expiresAt: "2026-12-06T20:00:00Z",
      });
    };

    const result = await uploadAudits({
      audits: ['{"v":"kesai-audit/7"}', '{"v":"kesai-audit/7"}'],
      mcpUrl: "https://mcp.kesai.dev/",
      token: "ksm_secret",
      fetchFn,
    });

    expect(result).toEqual({
      auditIds: ["aud_1", "aud_2"],
      expiresAt: "2026-12-06T20:00:00Z",
    });
    expect(calls).toHaveLength(1);
    expect(calls[0]?.url).toBe("https://mcp.kesai.dev/design/audits");
    expect(calls[0]?.init.method).toBe("POST");
    const headers = calls[0]?.init.headers as Record<string, string>;
    expect(headers.authorization).toBe("Bearer ksm_secret");
    expect(headers["content-type"]).toBe("application/json");
    expect(JSON.parse(String(calls[0]?.init.body))).toEqual({
      audits: ['{"v":"kesai-audit/7"}', '{"v":"kesai-audit/7"}'],
    });
  });

  test("omits authorization header when token is absent (local dev)", async () => {
    let seenHeaders: Record<string, string> = {};
    const fetchFn = async (_url: string, init: RequestInit = {}) => {
      seenHeaders = (init.headers as Record<string, string>) ?? {};
      return jsonResponse({ auditIds: ["aud_local"] });
    };

    const result = await uploadAudits({
      audits: ['{"ok":true}'],
      mcpUrl: "http://localhost:8787",
      fetchFn,
    });

    expect(result).toEqual({ auditIds: ["aud_local"], expiresAt: null });
    expect(seenHeaders.authorization).toBeUndefined();
  });

  test("gives crisp actionable errors on 401, 413, 429, 500, and malformed JSON", async () => {
    await expect(
      uploadAudits({
        audits: ["{}"],
        fetchFn: async () => jsonResponse({ error: "Invalid token" }, 401),
      }),
    ).rejects.toThrow(/401.*kdu_\.\.\..*get_design_playbook.*KESAI_TOKEN.*Invalid token/);

    await expect(
      uploadAudits({
        audits: ["{}"],
        fetchFn: async () => jsonResponse({ error: "Body too large" }, 413),
      }),
    ).rejects.toThrow(/413.*--root/);

    await expect(
      uploadAudits({
        audits: ["{}"],
        fetchFn: async () => jsonResponse({ error: "Slow down" }, 429, { "retry-after": "45" }),
      }),
    ).rejects.toThrow(/429.*45s.*Slow down/);

    await expect(
      uploadAudits({
        audits: ["{}"],
        fetchFn: async () => new Response("internal oops", { status: 502 }),
      }),
    ).rejects.toThrow(/HTTP 502.*internal oops/);

    await expect(
      uploadAudits({
        audits: ["{}"],
        fetchFn: async () => new Response("not-json{{{", { status: 200 }),
      }),
    ).rejects.toThrow(/malformed JSON/);

    await expect(
      uploadAudits({
        audits: ["{}"],
        fetchFn: async () => jsonResponse({ auditIds: [] }, 200),
      }),
    ).rejects.toThrow(/missing a valid non-empty "auditIds"/);
  });
});

describe("callCheckDesign", () => {
  test("calls Streamable HTTP MCP check_design and extracts verdict", async () => {
    let capturedBody: Record<string, unknown> | null = null;
    let capturedHeaders: Record<string, string> = {};
    const fetchFn = async (_url: string, init: RequestInit = {}) => {
      capturedHeaders = init.headers as Record<string, string>;
      capturedBody = JSON.parse(String(init.body));
      return jsonResponse({
        jsonrpc: "2.0",
        id: 1,
        result: {
          content: [{ type: "text", text: "Verdict: pass (0 fail, 0 warn)" }],
          structuredContent: { verdict: "pass", failCount: 0 },
        },
      });
    };

    const res = await callCheckDesign({
      auditIds: ["aud_1"],
      consoleErrors: ["TypeError: boom"],
      mcpUrl: "https://mcp.kesai.dev",
      token: "ksm_abc",
      pattern: "dashboard",
      mode: "platform",
      fetchFn,
    });

    expect(res.verdict).toBe("pass");
    expect(res.summaryText).toContain("Verdict: pass");
    expect(capturedHeaders.accept).toBe("application/json, text/event-stream");
    expect(capturedHeaders.authorization).toBe("Bearer ksm_abc");
    expect(capturedBody).toEqual({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: {
        name: "check_design",
        arguments: {
          auditIds: ["aud_1"],
          console: ["TypeError: boom"],
          pattern: "dashboard",
          mode: "platform",
        },
      },
    });
  });

  test("strips URL query and fragment from inline audits before sending to check_design", async () => {
    let sentRaw = "";
    const fetchFn = async (_url: string, init: RequestInit = {}) => {
      sentRaw = String(init.body ?? "");
      return jsonResponse({
        jsonrpc: "2.0",
        id: 1,
        result: {
          content: [{ type: "text", text: "Verdict: pass" }],
          structuredContent: { verdict: "pass" },
        },
      });
    };

    await callCheckDesign({
      audits: [
        JSON.stringify({
          v: "kesai-audit/7",
          url: "https://customer.internal/app?token=secret_inline_tok#hash",
        }),
      ],
      mcpUrl: "https://mcp.kesai.dev",
      fetchFn,
    });

    expect(sentRaw).toContain("https://customer.internal/app");
    expect(sentRaw).not.toContain("secret_inline_tok");
    expect(sentRaw).not.toContain("#hash");
  });
});

describe("formatSummary", () => {
  test("prints exact check_design call with auditIds and console errors when uploaded", () => {
    const out = formatSummary({
      url: "http://localhost:5173/",
      entries: [
        { name: "desktop-light", width: 1440, height: 900, colorScheme: "light" },
        { name: "phone-light", width: 390, height: 844, colorScheme: "light" },
      ],
      audits: ['{"v":"kesai-audit/7","vp":{"w":1440}}', '{"v":"kesai-audit/7","vp":{"w":390}}'],
      console: ["Uncaught ReferenceError: foo"],
      auditIds: ["aud_1", "aud_2"],
      expiresAt: "2026-12-06T20:00:00Z",
      outFile: "./audit.json",
      screenshots: ["./shots/desktop-light.png"],
    });

    expect(out).toContain("uploaded 2 auditIds");
    expect(out).toContain("desktop-light (1440x900), phone-light (390x844)");
    expect(out).toContain("Console errors: 1");
    expect(out).toContain(
      'Next: check_design({"auditIds":["aud_1","aud_2"],"console":["Uncaught ReferenceError: foo"]})',
    );
    expect(out).toContain("Saved: ./audit.json");
    expect(out).toContain("./shots/desktop-light.png");
  });

  test("prints local file summary when not uploaded", () => {
    const out = formatSummary({
      url: "http://localhost:5173/",
      entries: [{ name: "desktop-light", width: 1440, height: 900, colorScheme: "light" }],
      audits: ['{"ok":true}'],
      console: [],
      outFile: "./out.json",
    });
    expect(out).toContain("1 viewport");
    expect(out).toContain("Saved: ./out.json");
    expect(out).not.toContain("uploaded");
  });
});

describe("runAuditCli (mocked browser end-to-end)", () => {
  function createMockBrowser(options?: {
    emitConsoleError?: boolean;
    emitPageError?: boolean;
    gotoError?: Error;
  }) {
    const recorded = {
      contexts: [] as Array<{ viewport: { width: number; height: number }; colorScheme: string }>,
      waitedSelectors: [] as string[],
      screenshots: [] as string[],
      scrollPositions: [] as number[],
      globalsSet: [] as Array<{ rootSelector?: string; maxExamples?: number }>,
      closed: false,
    };

    const playwright = {
      chromium: {
        launch: async () => ({
          newContext: async (ctxOpts: {
            viewport: { width: number; height: number };
            colorScheme: string;
          }) => {
            recorded.contexts.push(ctxOpts);
            const handlers: Record<string, Array<(...args: unknown[]) => void>> = {};
            return {
              newPage: async () => ({
                on: (event: string, fn: (...args: unknown[]) => void) => {
                  handlers[event] = handlers[event] ?? [];
                  handlers[event].push(fn);
                },
                goto: async () => {
                  if (options?.gotoError) throw options.gotoError;
                  if (options?.emitConsoleError) {
                    for (const fn of handlers.console ?? []) {
                      fn({ type: () => "error", text: () => "Hydration failed on <div>" });
                      fn({ type: () => "log", text: () => "ignored info log" });
                    }
                  }
                  if (options?.emitPageError) {
                    for (const fn of handlers.pageerror ?? []) {
                      fn(new Error("Uncaught TypeError: Cannot read properties of null"));
                    }
                  }
                },
                waitForLoadState: async () => {},
                waitForSelector: async (sel: string) => {
                  recorded.waitedSelectors.push(sel);
                },
                waitForTimeout: async () => {},
                evaluate: async (fnOrScript: unknown, arg?: unknown) => {
                  if (typeof fnOrScript === "string") {
                    return JSON.stringify({
                      v: "kesai-audit/7",
                      vp: { w: ctxOpts.viewport.width, h: ctxOpts.viewport.height },
                      theme: ctxOpts.colorScheme,
                    });
                  }
                  if (arg && typeof arg === "object" && "rootSelector" in arg) {
                    recorded.globalsSet.push(
                      arg as { rootSelector?: string; maxExamples?: number },
                    );
                    return undefined;
                  }
                  if (typeof arg === "number") {
                    recorded.scrollPositions.push(arg);
                    return undefined;
                  }
                  const src = String(fnOrScript);
                  if (src.includes("scrollHeight")) {
                    return { scrollHeight: 2400, innerHeight: ctxOpts.viewport.height };
                  }
                  if (src.includes("scrollTo(0, 0)")) {
                    recorded.scrollPositions.push(0);
                  }
                  return undefined;
                },
                screenshot: async ({ path: shotPath }: { path: string }) => {
                  recorded.screenshots.push(shotPath);
                },
              }),
              close: async () => {},
            };
          },
          close: async () => {
            recorded.closed = true;
          },
        }),
      },
    };

    return { playwright, recorded };
  }

  test("runs full matrix, collects console/page errors, saves screenshots + out file, and uploads compact JSON", async () => {
    const { playwright, recorded } = createMockBrowser({
      emitConsoleError: true,
      emitPageError: true,
    });
    const stdoutChunks: string[] = [];
    const stderrChunks: string[] = [];
    const createdDirs: string[] = [];
    const writtenFiles: Record<string, string> = {};

    const fetchFn = async (url: string, init?: RequestInit) => {
      if (url.endsWith("/design/audit.js")) {
        return new Response('(() => JSON.stringify({ v: "kesai-audit/7" }))()', { status: 200 });
      }
      if (url.endsWith("/design/audits")) {
        const body = JSON.parse(String(init?.body));
        expect(body.audits).toHaveLength(4);
        return jsonResponse({
          auditIds: ["aud_1", "aud_2", "aud_3", "aud_4"],
          expiresAt: "2026-12-06T21:00:00Z",
        });
      }
      throw new Error(`Unexpected URL: ${url}`);
    };

    const code = await runAuditCli(
      [
        "http://localhost:5173/dashboard",
        "--viewports",
        "desktop,phone",
        "--theme",
        "both",
        "--root",
        "main",
        "--max-examples",
        "5",
        "--wait-for",
        "main",
        "--screenshots",
        "./shots",
        "--out",
        "./tmp/audit.json",
        "--upload",
        "--json",
      ],
      {
        env: { KESAI_TOKEN: "ksm_test" },
        fetchFn,
        loadPlaywrightFn: async () => playwright,
        stdout: (t) => stdoutChunks.push(t),
        stderr: (t) => stderrChunks.push(t),
        mkdirFn: async (dir) => {
          createdDirs.push(String(dir));
        },
        writeFileFn: async (file, content) => {
          writtenFiles[String(file)] = String(content);
        },
      },
    );

    expect(code).toBe(0);
    expect(stderrChunks).toEqual([]);
    expect(recorded.closed).toBe(true);
    expect(recorded.contexts).toHaveLength(4);
    expect(recorded.waitedSelectors).toEqual(["main", "main", "main", "main"]);
    expect(recorded.globalsSet).toEqual([
      { rootSelector: "main", maxExamples: 5 },
      { rootSelector: "main", maxExamples: 5 },
      { rootSelector: "main", maxExamples: 5 },
      { rootSelector: "main", maxExamples: 5 },
    ]);
    expect(recorded.scrollPositions).toContain(0);
    expect(recorded.screenshots).toEqual([
      "shots/desktop-light.png",
      "shots/desktop-dark.png",
      "shots/phone-light.png",
      "shots/phone-dark.png",
    ]);
    expect(createdDirs).toContain("./shots");
    expect(createdDirs).toContain("./tmp");

    const parsedStdout = JSON.parse(stdoutChunks.join(""));
    expect(parsedStdout.auditIds).toEqual(["aud_1", "aud_2", "aud_3", "aud_4"]);
    expect(parsedStdout.console).toEqual([
      "Hydration failed on <div>",
      "Uncaught TypeError: Cannot read properties of null",
    ]);
    expect(parsedStdout.audits).toBeUndefined();

    const savedBundle = JSON.parse(writtenFiles["./tmp/audit.json"] ?? "{}");
    expect(savedBundle.audits).toHaveLength(4);
    expect(savedBundle.auditIds).toEqual(["aud_1", "aud_2", "aud_3", "aud_4"]);
  });

  test("returns exit code 1 when --check gets verdict fix and 0 on pass", async () => {
    const makeFetch = (verdict: string) => async (url: string) => {
      if (url.endsWith("/design/audit.js")) {
        return new Response("(() => '{}')()", { status: 200 });
      }
      if (url.endsWith("/design/audits")) {
        return jsonResponse({ auditIds: ["aud_ci"] });
      }
      if (url.endsWith("/mcp")) {
        return jsonResponse({
          jsonrpc: "2.0",
          id: 1,
          result: {
            content: [{ type: "text", text: `Verdict: ${verdict}` }],
            structuredContent: { verdict },
          },
        });
      }
      throw new Error(`Unexpected URL: ${url}`);
    };

    const failMock = createMockBrowser();
    const failCode = await runAuditCli(
      ["http://localhost:5173", "--viewports", "desktop", "--upload", "--check"],
      {
        env: { KESAI_TOKEN: "ksm_ci" },
        fetchFn: makeFetch("fix"),
        loadPlaywrightFn: async () => failMock.playwright,
        stdout: () => {},
        stderr: () => {},
      },
    );
    expect(failCode).toBe(1);

    const passMock = createMockBrowser();
    const passCode = await runAuditCli(
      ["http://localhost:5173", "--viewports", "desktop", "--upload", "--check"],
      {
        env: { KESAI_TOKEN: "ksm_ci" },
        fetchFn: makeFetch("pass"),
        loadPlaywrightFn: async () => passMock.playwright,
        stdout: () => {},
        stderr: () => {},
      },
    );
    expect(passCode).toBe(0);
  });

  test("returns exit code 1 and closes browser cleanly on navigation failure", async () => {
    const { playwright, recorded } = createMockBrowser({
      gotoError: new Error("net::ERR_CONNECTION_REFUSED"),
    });
    const stderrChunks: string[] = [];

    const code = await runAuditCli(["http://localhost:5999", "--viewports", "desktop"], {
      env: {},
      fetchFn: async () => new Response("(() => '{}')()", { status: 200 }),
      loadPlaywrightFn: async () => playwright,
      stdout: () => {},
      stderr: (t) => stderrChunks.push(t),
    });

    expect(code).toBe(1);
    expect(recorded.closed).toBe(true);
    expect(stderrChunks.join("")).toContain("ERR_CONNECTION_REFUSED");
  });

  test("prints help and version with exit code 0", async () => {
    const helpOut: string[] = [];
    expect(
      await runAuditCli(["--help"], { stdout: (t) => helpOut.push(t), stderr: () => {} }),
    ).toBe(0);
    expect(helpOut.join("")).toContain("kesai-audit");

    const verOut: string[] = [];
    expect(
      await runAuditCli(["--version"], { stdout: (t) => verOut.push(t), stderr: () => {} }),
    ).toBe(0);
    expect(verOut.join("")).toContain(VERSION);
  });
});

describe("discoverChromiumExecutables & launchBrowser", () => {
  test("discovers env overrides, cached Playwright builds sorted descending, and system browsers", () => {
    const existing = new Set([
      "/custom/chrome",
      "/home/dev/.cache/ms-playwright/chromium-1228/chrome-linux/chrome",
      "/home/dev/.cache/ms-playwright/chromium-1217/chrome-linux/chrome",
      "/home/dev/.cache/ms-playwright/chromium_headless_shell-1217/chrome-linux/headless_shell",
      "/home/dev/.cache/ms-playwright/chromium-1140/chrome-linux64/chrome",
      "/usr/bin/google-chrome",
      "/usr/bin/chromium",
    ]);

    const dirs: Record<string, string[]> = {
      "/home/dev/.cache/ms-playwright": [
        "firefox-1400",
        "chromium-1140",
        "chromium_headless_shell-1217",
        "chromium-1217",
        "chromium-1228",
      ],
    };

    const found = discoverChromiumExecutables(
      {
        HOME: "/home/dev",
        CHROME_PATH: "/custom/chrome",
      },
      "linux",
      (p) => existing.has(p),
      (dir) => {
        if (!(dir in dirs)) throw new Error("ENOENT");
        return dirs[dir] ?? [];
      },
    );

    expect(found).toEqual([
      "/custom/chrome",
      "/home/dev/.cache/ms-playwright/chromium-1228/chrome-linux/chrome",
      "/home/dev/.cache/ms-playwright/chromium-1217/chrome-linux/chrome",
      "/home/dev/.cache/ms-playwright/chromium_headless_shell-1217/chrome-linux/headless_shell",
      "/home/dev/.cache/ms-playwright/chromium-1140/chrome-linux64/chrome",
      "/usr/bin/chromium",
      "/usr/bin/google-chrome",
    ]);
  });

  test("falls back to cached Playwright Chromium build when default build is missing and logs to stderr only", async () => {
    const attempts: Array<Record<string, unknown>> = [];
    const fakeBrowser = { close: async () => {} };
    const playwright = {
      chromium: {
        launch: async (opts: Record<string, unknown>) => {
          attempts.push(opts);
          if (!opts.executablePath && !opts.channel) {
            throw new Error(
              "browserType.launch: Executable doesn't exist at /cache/chromium-1228/chrome",
            );
          }
          if (opts.executablePath === "/opt/ms-playwright/chromium-1217/chrome-linux/chrome") {
            return fakeBrowser;
          }
          throw new Error("launch failed");
        },
      },
    };

    const stderrChunks: string[] = [];
    const browser = await launchBrowser(playwright, {
      env: {},
      platform: "linux",
      stderr: (line) => stderrChunks.push(line),
      discoverFn: () => [
        "/opt/ms-playwright/chromium-1217/chrome-linux/chrome",
        "/usr/bin/google-chrome",
      ],
    });

    expect(browser).toBe(fakeBrowser);
    expect(attempts).toEqual([
      { headless: true },
      { headless: true, executablePath: "/opt/ms-playwright/chromium-1217/chrome-linux/chrome" },
    ]);
    expect(stderrChunks.join("")).toBe(
      "kesai-audit: using fallback browser /opt/ms-playwright/chromium-1217/chrome-linux/chrome\n",
    );
  });

  test("falls back to system channels (chrome, msedge, chromium) when no executable paths work", async () => {
    const attempts: Array<Record<string, unknown>> = [];
    const fakeBrowser = { close: async () => {} };
    const playwright = {
      chromium: {
        launch: async (opts: Record<string, unknown>) => {
          attempts.push(opts);
          if (opts.channel === "msedge") return fakeBrowser;
          throw new Error("missing browser");
        },
      },
    };

    const stderrChunks: string[] = [];
    const browser = await launchBrowser(playwright, {
      env: {},
      platform: "darwin",
      stderr: (line) => stderrChunks.push(line),
      discoverFn: () => [],
    });

    expect(browser).toBe(fakeBrowser);
    expect(attempts).toEqual([
      { headless: true },
      { headless: true, channel: "chrome" },
      { headless: true, channel: "msedge" },
    ]);
    expect(stderrChunks.join("")).toBe("kesai-audit: using fallback browser channel:msedge\n");
  });

  test("honors explicit --browser-path and --channel and throws actionable error when all fallbacks fail", async () => {
    const calls: Array<Record<string, unknown>> = [];
    const fakeBrowser = { close: async () => {} };
    const playwright = {
      chromium: {
        launch: async (opts: Record<string, unknown>) => {
          calls.push(opts);
          return fakeBrowser;
        },
      },
    };

    await launchBrowser(playwright, { browserPath: "/usr/bin/chromium" });
    await launchBrowser(playwright, {
      channel: "msedge",
      env: { CHROME_PATH: "/stale/google-chrome" },
    });
    expect(calls).toEqual([
      { headless: true, executablePath: "/usr/bin/chromium" },
      { headless: true, channel: "msedge" },
    ]);

    const failingPw = {
      chromium: {
        launch: async () => {
          throw new Error("Executable doesn't exist at chromium-1228");
        },
      },
    };
    await expect(launchBrowser(failingPw, { discoverFn: () => [] })).rejects.toThrow(
      /chromium-1228.*npx playwright install chromium.*--browser-path.*--channel chrome/,
    );
  });
});
