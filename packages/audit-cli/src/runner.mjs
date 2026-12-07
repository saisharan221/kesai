import { existsSync, readdirSync } from "node:fs";
import { mkdir, writeFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { homedir } from "node:os";
import path from "node:path";

export const VERSION = "0.1.0";
export const DEFAULT_MCP_URL = "https://mcp.kesai.dev";

export const VIEWPORT_PRESETS = Object.freeze({
  desktop: Object.freeze([1440, 900]),
  tablet: Object.freeze([820, 1180]),
  phone: Object.freeze([390, 844]),
});

const THEMES = new Set(["light", "dark", "both"]);
const MODES = new Set(["platform", "website"]);
const MAX_CONSOLE_ERRORS = 10;
const MAX_CONSOLE_CHARS = 500;
const MAX_SCROLL_STEPS = 20;

export const HELP_TEXT = `kesai-audit v${VERSION} — Run Kesai's DOM design audit across viewports and themes.

Usage:
  kesai-audit <url> [options]

Options:
  --viewports <list>     Comma-separated presets (desktop,tablet,phone) or WxH (e.g. 1280x800)
                         Default: desktop,tablet,phone
  --theme <mode>         Color scheme: light | dark | both (default: light)
  --root <selector>      Scope audit to a CSS selector (sets window.__kesaiAuditRoot)
  --max-examples <n>     Max example elements per check, 1-20 (sets window.__kesaiAuditMaxExamples)
  --wait <ms>            Settle wait in ms after scroll (default: 300)
  --wait-for <selector>  Wait for CSS selector before scrolling and auditing
  --screenshots <dir>    Save full-page PNG screenshots per viewport x theme
  --out <file>           Write full audit JSON bundle to a local file
  --upload               POST audits to <mcp-url>/design/audits and print compact auditIds
  --check                Run check_design over MCP and exit 1 on verdict "fix" or console errors
  --pattern <name>       Optional screen pattern passed to check_design with --check
  --mode <mode>          Optional mode (platform | website) passed to check_design with --check
  --mcp-url <url>        Kesai MCP origin (default: ${DEFAULT_MCP_URL})
  --audit-url <url>      Override audit.js URL (default: <mcp-url>/design/audit.js)
  --token <bearer>       Bearer token for --upload (kdu_... from get_design_playbook) or --check (ksm_... / KESAI_TOKEN)
  --browser-path <path>  Explicit Chromium/Chrome executable path (or PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH / CHROME_PATH)
  --channel <name>       Playwright browser channel (e.g. chrome, msedge, chromium)
  --json                 Emit compact machine-readable JSON to stdout
  -h, --help             Show this help
  -v, --version          Show version
`;

function validateHttpUrl(raw, flagName) {
  let parsed;
  try {
    parsed = new URL(raw);
  } catch {
    throw new Error(`Invalid ${flagName}: "${raw}". Expected an http:// or https:// URL.`);
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error(`Invalid ${flagName}: "${raw}". Only http:// and https:// URLs are supported.`);
  }
  return parsed;
}

function parseViewportToken(raw) {
  const token = raw.trim().toLowerCase();
  if (!token) {
    throw new Error("Viewport list contains an empty entry.");
  }
  if (Object.hasOwn(VIEWPORT_PRESETS, token)) {
    const [width, height] = VIEWPORT_PRESETS[token];
    return { label: token, width, height };
  }
  const match = /^(\d{3,4})x(\d{3,4})$/.exec(token);
  if (!match) {
    throw new Error(
      `Unknown viewport "${raw}". Use desktop, tablet, phone, or WxH (e.g. 1280x800).`,
    );
  }
  const width = Number(match[1]);
  const height = Number(match[2]);
  if (width < 200 || width > 4096 || height < 200 || height > 4096) {
    throw new Error(
      `Viewport "${raw}" out of bounds. Width and height must be between 200 and 4096.`,
    );
  }
  return { label: `${width}x${height}`, width, height };
}

function parseIntegerInRange(raw, flagName, min, max) {
  if (!/^\d+$/.test(raw)) {
    throw new Error(
      `Invalid ${flagName}: "${raw}". Expected an integer between ${min} and ${max}.`,
    );
  }
  const value = Number(raw);
  if (!Number.isSafeInteger(value) || value < min || value > max) {
    throw new Error(
      `Invalid ${flagName}: "${raw}". Expected an integer between ${min} and ${max}.`,
    );
  }
  return value;
}

/**
 * Parse CLI arguments into a normalized options object.
 * Pure function (pass `env` to override `process.env` in tests).
 */
export function parseArgs(argv, env = process.env) {
  const options = {
    url: undefined,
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
    auditUrl: undefined,
    token:
      typeof env?.KESAI_TOKEN === "string" && env.KESAI_TOKEN.trim()
        ? env.KESAI_TOKEN.trim()
        : undefined,
    browserPath: undefined,
    channel: undefined,
    json: false,
    help: false,
    version: false,
  };

  let positionalOnly = false;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (!positionalOnly && arg === "--") {
      positionalOnly = true;
      continue;
    }

    if (positionalOnly || !arg.startsWith("-") || arg === "-") {
      if (options.url !== undefined) {
        throw new Error(
          `Unexpected extra positional argument "${arg}". Only one <url> is allowed.`,
        );
      }
      options.url = arg;
      continue;
    }

    let flag = arg;
    let inlineValue;
    const eqIndex = arg.indexOf("=");
    if (eqIndex !== -1) {
      flag = arg.slice(0, eqIndex);
      inlineValue = arg.slice(eqIndex + 1);
    }

    const readValue = () => {
      if (inlineValue !== undefined) return inlineValue;
      if (i + 1 >= argv.length) {
        throw new Error(`Missing value for ${flag}.`);
      }
      i += 1;
      return argv[i];
    };

    const rejectInlineValue = () => {
      if (inlineValue !== undefined) {
        throw new Error(`Flag ${flag} does not accept a value.`);
      }
    };

    switch (flag) {
      case "-h":
      case "--help":
        rejectInlineValue();
        options.help = true;
        break;
      case "-v":
      case "--version":
        rejectInlineValue();
        options.version = true;
        break;
      case "--upload":
        rejectInlineValue();
        options.upload = true;
        break;
      case "--check":
        rejectInlineValue();
        options.check = true;
        break;
      case "--json":
        rejectInlineValue();
        options.json = true;
        break;
      case "--viewports": {
        const raw = readValue();
        const parts = raw
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
        if (parts.length === 0) {
          throw new Error("Invalid --viewports: provide at least one preset or WxH size.");
        }
        options.viewports = parts.map((part) => parseViewportToken(part).label);
        break;
      }
      case "--theme": {
        const value = readValue().trim().toLowerCase();
        if (!THEMES.has(value)) {
          throw new Error(`Invalid --theme: "${value}". Expected light, dark, or both.`);
        }
        options.theme = value;
        break;
      }
      case "--root": {
        const value = readValue().trim();
        if (!value) throw new Error("Invalid --root: CSS selector cannot be empty.");
        options.root = value;
        break;
      }
      case "--max-examples": {
        options.maxExamples = parseIntegerInRange(readValue().trim(), "--max-examples", 1, 20);
        break;
      }
      case "--wait": {
        options.wait = parseIntegerInRange(readValue().trim(), "--wait", 0, 60_000);
        break;
      }
      case "--wait-for": {
        const value = readValue().trim();
        if (!value) throw new Error("Invalid --wait-for: CSS selector cannot be empty.");
        options.waitFor = value;
        break;
      }
      case "--screenshots": {
        const value = readValue().trim();
        if (!value) throw new Error("Invalid --screenshots: directory path cannot be empty.");
        options.screenshots = value;
        break;
      }
      case "--out": {
        const value = readValue().trim();
        if (!value) throw new Error("Invalid --out: file path cannot be empty.");
        options.out = value;
        break;
      }
      case "--pattern": {
        const value = readValue().trim();
        if (!value) throw new Error("Invalid --pattern: value cannot be empty.");
        options.pattern = value;
        break;
      }
      case "--mode": {
        const value = readValue().trim().toLowerCase();
        if (!MODES.has(value)) {
          throw new Error(`Invalid --mode: "${value}". Expected platform or website.`);
        }
        options.mode = value;
        break;
      }
      case "--mcp-url": {
        const parsed = validateHttpUrl(readValue().trim(), "--mcp-url");
        options.mcpUrl = parsed.toString().replace(/\/+$/, "");
        break;
      }
      case "--audit-url": {
        const parsed = validateHttpUrl(readValue().trim(), "--audit-url");
        options.auditUrl = parsed.toString();
        break;
      }
      case "--token": {
        const value = readValue().trim();
        if (!value) throw new Error("Invalid --token: bearer token cannot be empty.");
        options.token = value;
        break;
      }
      case "--browser-path": {
        const value = readValue().trim();
        if (!value) throw new Error("Invalid --browser-path: executable path cannot be empty.");
        options.browserPath = value;
        break;
      }
      case "--channel": {
        const value = readValue().trim();
        if (!value) throw new Error("Invalid --channel: channel name cannot be empty.");
        options.channel = value;
        break;
      }
      default:
        throw new Error(`Unknown option "${flag}". Run with --help to see supported options.`);
    }
  }

  if (!options.help && !options.version) {
    if (!options.url) {
      throw new Error("Missing required <url> argument. Usage: kesai-audit <url> [options]");
    }
    options.url = validateHttpUrl(options.url, "<url>").toString();
  }

  if (!options.auditUrl) {
    options.auditUrl = `${options.mcpUrl}/design/audit.js`;
  }

  return options;
}

/**
 * Expand viewport presets / WxH specs and theme into concrete browser matrix entries.
 */
export function expandMatrix(viewports, theme = "light") {
  if (!Array.isArray(viewports) || viewports.length === 0) {
    throw new Error("expandMatrix requires at least one viewport.");
  }
  const normalizedTheme = String(theme).toLowerCase();
  if (!THEMES.has(normalizedTheme)) {
    throw new Error(`Invalid theme "${theme}". Expected light, dark, or both.`);
  }
  const schemes = normalizedTheme === "both" ? ["light", "dark"] : [normalizedTheme];
  const entries = [];
  const seen = new Set();

  for (const vp of viewports) {
    const { label, width, height } = parseViewportToken(String(vp));
    for (const colorScheme of schemes) {
      const name = `${label}-${colorScheme}`;
      if (seen.has(name)) continue;
      seen.add(name);
      entries.push({ name, width, height, colorScheme });
    }
  }

  return entries;
}

async function readErrorBody(response) {
  try {
    const text = await response.text();
    if (!text) return "";
    try {
      const parsed = JSON.parse(text);
      if (typeof parsed?.error === "string") return parsed.error;
      if (typeof parsed?.error?.message === "string") return parsed.error.message;
      if (typeof parsed?.message === "string") return parsed.message;
    } catch {
      // Plain text error body.
    }
    return text.trim().slice(0, 200);
  } catch {
    return "";
  }
}

/**
 * Upload raw audit JSON strings to POST <mcpUrl>/design/audits.
 */
function sanitizeAuditUrlForSubmission(rawAudit) {
  try {
    const parsed = JSON.parse(rawAudit);
    if (!parsed || typeof parsed !== "object" || typeof parsed.url !== "string") return rawAudit;
    let cleaned = parsed.url.trim();
    try {
      const u = new URL(cleaned);
      cleaned = `${u.origin && u.origin !== "null" ? u.origin : ""}${u.pathname}`;
    } catch {
      cleaned = cleaned.replace(/[?#][\s\S]*$/, "");
    }
    return cleaned === parsed.url ? rawAudit : JSON.stringify({ ...parsed, url: cleaned });
  } catch {
    return rawAudit;
  }
}

export async function uploadAudits({
  audits,
  mcpUrl = DEFAULT_MCP_URL,
  token,
  fetchFn = globalThis.fetch,
}) {
  if (!Array.isArray(audits) || audits.length === 0) {
    throw new Error("uploadAudits requires a non-empty audits array.");
  }
  if (typeof fetchFn !== "function") {
    throw new Error("No fetch implementation available.");
  }

  const sanitizedAudits = audits.map(sanitizeAuditUrlForSubmission);
  const endpoint = `${mcpUrl.replace(/\/+$/, "")}/design/audits`;
  const headers = {
    "content-type": "application/json",
    accept: "application/json",
  };
  if (token) {
    headers.authorization = `Bearer ${token}`;
  }

  const response = await fetchFn(endpoint, {
    method: "POST",
    headers,
    body: JSON.stringify({ audits: sanitizedAudits }),
  });

  if (!response.ok) {
    const detail = await readErrorBody(response);
    if (response.status === 401) {
      throw new Error(
        `Upload unauthorized (401). Pass --token <kdu_...> from get_design_playbook (or KESAI_TOKEN / --token <ksm_...>).${detail ? ` Server: ${detail}` : ""}`,
      );
    }
    if (response.status === 413) {
      throw new Error(
        `Upload payload too large (413). Reduce --viewports, scope with --root <selector>, or lower --max-examples.${detail ? ` Server: ${detail}` : ""}`,
      );
    }
    if (response.status === 429) {
      const retryAfter = response.headers?.get?.("retry-after");
      throw new Error(
        `Upload rate-limited (429).${retryAfter ? ` Retry after ${retryAfter}s.` : " Retry shortly."}${detail ? ` Server: ${detail}` : ""}`,
      );
    }
    throw new Error(
      `Upload failed with HTTP ${response.status} at ${endpoint}.${detail ? ` ${detail}` : ""}`,
    );
  }

  let data;
  try {
    data = await response.json();
  } catch {
    throw new Error(`Upload returned malformed JSON from ${endpoint}.`);
  }

  if (
    !data ||
    !Array.isArray(data.auditIds) ||
    data.auditIds.length === 0 ||
    !data.auditIds.every((id) => typeof id === "string" && id.length > 0)
  ) {
    throw new Error(
      `Upload response from ${endpoint} is missing a valid non-empty "auditIds" array.`,
    );
  }

  return {
    auditIds: data.auditIds,
    expiresAt: typeof data.expiresAt === "string" ? data.expiresAt : null,
  };
}

/**
 * Call check_design over Streamable HTTP MCP (JSON-RPC 2.0 POST to <mcpUrl>/mcp).
 */
export async function callCheckDesign({
  audits,
  auditIds,
  consoleErrors = [],
  mcpUrl = DEFAULT_MCP_URL,
  token,
  pattern,
  mode,
  fetchFn = globalThis.fetch,
}) {
  if (typeof fetchFn !== "function") {
    throw new Error("No fetch implementation available.");
  }

  const endpoint = `${mcpUrl.replace(/\/+$/, "")}/mcp`;
  const headers = {
    "content-type": "application/json",
    accept: "application/json, text/event-stream",
  };
  if (token) {
    headers.authorization = `Bearer ${token}`;
  }

  const toolArgs = {};
  if (Array.isArray(auditIds) && auditIds.length > 0) {
    toolArgs.auditIds = auditIds;
  } else if (Array.isArray(audits) && audits.length > 0) {
    toolArgs.audits = audits.map(sanitizeAuditUrlForSubmission);
  } else {
    throw new Error("callCheckDesign requires auditIds or audits.");
  }
  if (consoleErrors.length > 0) {
    toolArgs.console = consoleErrors.slice(0, MAX_CONSOLE_ERRORS);
  }
  if (pattern) toolArgs.pattern = pattern;
  if (mode) toolArgs.mode = mode;

  const response = await fetchFn(endpoint, {
    method: "POST",
    headers,
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: {
        name: "check_design",
        arguments: toolArgs,
      },
    }),
  });

  if (!response.ok) {
    const detail = await readErrorBody(response);
    if (response.status === 401) {
      throw new Error(
        `check_design unauthorized (401) at ${endpoint}. Pass --token <ksm_...> or set KESAI_TOKEN.${detail ? ` Server: ${detail}` : ""}`,
      );
    }
    if (response.status === 429) {
      const retryAfter = response.headers?.get?.("retry-after");
      throw new Error(
        `check_design rate-limited (429).${retryAfter ? ` Retry after ${retryAfter}s.` : ""}${detail ? ` Server: ${detail}` : ""}`,
      );
    }
    throw new Error(
      `check_design failed with HTTP ${response.status} at ${endpoint}.${detail ? ` ${detail}` : ""}`,
    );
  }

  let rpc;
  try {
    rpc = await response.json();
  } catch {
    throw new Error(`check_design returned malformed JSON from ${endpoint}.`);
  }

  if (rpc?.error) {
    throw new Error(`check_design RPC error: ${rpc.error.message || JSON.stringify(rpc.error)}`);
  }

  const toolResult = rpc?.result;
  if (!toolResult || typeof toolResult !== "object") {
    throw new Error(`check_design returned an unexpected response from ${endpoint}.`);
  }

  const content = Array.isArray(toolResult.content) ? toolResult.content : [];
  const summaryText = typeof content[0]?.text === "string" ? content[0].text : "";
  let structured = toolResult.structuredContent ?? null;
  if (!structured && content.length > 1 && typeof content[1]?.text === "string") {
    try {
      structured = JSON.parse(content[1].text);
    } catch {
      structured = null;
    }
  }

  const verdict =
    typeof structured?.verdict === "string"
      ? structured.verdict
      : toolResult.isError
        ? "fix"
        : "unknown";

  return {
    verdict,
    isError: Boolean(toolResult.isError),
    summaryText,
    structured,
  };
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}

/**
 * Format a compact human- and agent-friendly summary of the audit run.
 */
export function formatSummary({
  url,
  entries = [],
  audits = [],
  console: consoleErrors = [],
  auditIds = null,
  expiresAt = null,
  outFile = null,
  screenshots = [],
  check = null,
}) {
  const totalBytes = audits.reduce((sum, item) => sum + Buffer.byteLength(item, "utf8"), 0);
  const vpList = entries.map((e) => `${e.name} (${e.width}x${e.height})`).join(", ");
  const lines = [];

  if (auditIds && auditIds.length > 0) {
    lines.push(
      `Kesai audit complete: ${audits.length} viewport${audits.length === 1 ? "" : "s"} (${formatBytes(totalBytes)}) -> uploaded ${auditIds.length} auditId${auditIds.length === 1 ? "" : "s"}`,
    );
  } else {
    lines.push(
      `Kesai audit complete: ${audits.length} viewport${audits.length === 1 ? "" : "s"} (${formatBytes(totalBytes)})`,
    );
  }

  if (url) lines.push(`URL: ${url}`);
  if (vpList) lines.push(`Viewports: ${vpList}`);
  lines.push(`Console errors: ${consoleErrors.length}`);
  if (consoleErrors.length > 0) {
    for (const err of consoleErrors) {
      lines.push(`  - ${err}`);
    }
  }
  if (screenshots.length > 0) {
    lines.push(`Screenshots (${screenshots.length}): ${screenshots.join(", ")}`);
  }
  if (outFile) {
    lines.push(`Saved: ${outFile} (${formatBytes(totalBytes)})`);
  }
  if (expiresAt) {
    lines.push(`Expires: ${expiresAt}`);
  }
  if (auditIds && auditIds.length > 0) {
    const payload = consoleErrors.length > 0 ? { auditIds, console: consoleErrors } : { auditIds };
    lines.push(`Next: check_design(${JSON.stringify(payload)})`);
  } else if (!outFile && !check) {
    lines.push("Tip: pass --upload (to get compact auditIds) or --out <file> to save JSON.");
  }
  if (check) {
    lines.push(`Check verdict: ${check.verdict}`);
    if (check.summaryText) {
      lines.push(check.summaryText.trim());
    }
  }

  return lines.join("\n");
}

const PLAYWRIGHT_CHROMIUM_DIR_RE = /^chromium(?:_headless_shell)?-(\d+)$/;

const PLAYWRIGHT_CHROMIUM_SUBPATHS = [
  "chrome-linux/chrome",
  "chrome-linux64/chrome",
  "chrome-mac/Chromium.app/Contents/MacOS/Chromium",
  "chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing",
  "chrome-mac/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing",
  "chrome-win/chrome.exe",
  "chrome-win64/chrome.exe",
  "chrome-linux/headless_shell",
  "chrome-linux64/headless_shell",
  "chrome-headless-shell-linux64/chrome-headless-shell",
  "chrome-headless-shell-mac-arm64/chrome-headless-shell",
  "chrome-headless-shell-mac-x64/chrome-headless-shell",
  "chrome-mac/headless_shell",
  "chrome-win/headless_shell.exe",
];

const SYSTEM_BROWSERS_BY_PLATFORM = Object.freeze({
  linux: [
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/snap/bin/chromium",
  ],
  darwin: [
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser",
    "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
  ],
  win32: [
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe",
  ],
});

const FALLBACK_CHANNELS = ["chrome", "msedge", "chromium"];

/**
 * Discover installed Chromium / Chrome executables in priority order:
 * 1. Explicit env overrides (`PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`, `CHROME_PATH`)
 * 2. Cached Playwright Chromium builds (sorted newest build number first)
 * 3. System Chrome / Chromium / Edge / Brave binaries for the current platform
 */
export function discoverChromiumExecutables(
  env = process.env,
  platform = process.platform,
  existsSyncFn = existsSync,
  readdirSyncFn = readdirSync,
) {
  const found = [];
  const seen = new Set();

  const tryAdd = (candidate) => {
    if (!candidate || typeof candidate !== "string") return;
    const trimmed = candidate.trim();
    if (!trimmed || seen.has(trimmed)) return;
    try {
      if (existsSyncFn(trimmed)) {
        seen.add(trimmed);
        found.push(trimmed);
      }
    } catch {
      // Ignore filesystem permission / stat errors.
    }
  };

  // 1. Explicit environment overrides.
  tryAdd(env?.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH);
  tryAdd(env?.CHROME_PATH);

  // 2. Cached Playwright browser directories (newest build first).
  let home = "";
  if (typeof env?.HOME === "string" && env.HOME.trim()) {
    home = env.HOME.trim();
  } else if (typeof env?.USERPROFILE === "string" && env.USERPROFILE.trim()) {
    home = env.USERPROFILE.trim();
  } else {
    try {
      home = homedir();
    } catch {
      home = "";
    }
  }

  const rawCacheDirs = [
    env?.PLAYWRIGHT_BROWSERS_PATH && env.PLAYWRIGHT_BROWSERS_PATH !== "0"
      ? env.PLAYWRIGHT_BROWSERS_PATH
      : null,
    home ? path.join(home, ".cache", "ms-playwright") : null,
    home ? path.join(home, "Library", "Caches", "ms-playwright") : null,
    "/opt/ms-playwright",
    env?.LOCALAPPDATA ? path.join(env.LOCALAPPDATA, "ms-playwright") : null,
  ];
  const cacheDirs = [];
  const seenDirs = new Set();
  for (const dir of rawCacheDirs) {
    if (!dir || typeof dir !== "string") continue;
    const trimmed = dir.trim();
    if (!trimmed || seenDirs.has(trimmed)) continue;
    seenDirs.add(trimmed);
    cacheDirs.push(trimmed);
  }

  for (const cacheDir of cacheDirs) {
    let entries;
    try {
      entries = readdirSyncFn(cacheDir);
    } catch {
      continue;
    }
    if (!Array.isArray(entries)) continue;

    const builds = [];
    for (const rawEntry of entries) {
      const name = typeof rawEntry === "string" ? rawEntry : rawEntry?.name;
      if (typeof name !== "string") continue;
      const match = PLAYWRIGHT_CHROMIUM_DIR_RE.exec(name);
      if (!match) continue;
      builds.push({
        name,
        build: Number(match[1]),
        isHeadlessShell: name.startsWith("chromium_headless_shell-"),
      });
    }

    builds.sort((a, b) => {
      if (b.build !== a.build) return b.build - a.build;
      return Number(a.isHeadlessShell) - Number(b.isHeadlessShell);
    });

    for (const entry of builds) {
      for (const subpath of PLAYWRIGHT_CHROMIUM_SUBPATHS) {
        tryAdd(path.join(cacheDir, entry.name, subpath));
      }
    }
  }

  // 3. System browser binaries.
  const systemPaths = SYSTEM_BROWSERS_BY_PLATFORM[platform] ?? [];
  for (const candidate of systemPaths) {
    tryAdd(candidate);
  }

  return found;
}

/**
 * Launch Chromium via Playwright, automatically falling back to cached Playwright builds or
 * installed system browsers/channels when the default Playwright build is not installed.
 */
export async function launchBrowser(playwright, options = {}) {
  const {
    browserPath,
    channel,
    env = process.env,
    platform = process.platform,
    stderr,
    existsSyncFn = existsSync,
    readdirSyncFn = readdirSync,
    discoverFn,
  } = options;

  if (browserPath) {
    return playwright.chromium.launch({ headless: true, executablePath: browserPath });
  }
  if (channel) {
    return playwright.chromium.launch({ headless: true, channel });
  }

  const envBrowserPath =
    typeof env?.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH === "string" &&
    env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH.trim()
      ? env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH.trim()
      : typeof env?.CHROME_PATH === "string" && env.CHROME_PATH.trim()
        ? env.CHROME_PATH.trim()
        : undefined;
  if (envBrowserPath) {
    try {
      return await playwright.chromium.launch({ headless: true, executablePath: envBrowserPath });
    } catch {
      // Stale or invalid env override: fall through to default Playwright and discovered browsers.
    }
  }

  let defaultError;
  try {
    return await playwright.chromium.launch({ headless: true });
  } catch (err) {
    defaultError = err;
  }

  const candidates = (discoverFn ?? discoverChromiumExecutables)(
    env,
    platform,
    existsSyncFn,
    readdirSyncFn,
  );
  for (const executablePath of candidates) {
    try {
      const browser = await playwright.chromium.launch({ headless: true, executablePath });
      stderr?.(`kesai-audit: using fallback browser ${executablePath}\n`);
      return browser;
    } catch {
      // Keep trying remaining discovered executables.
    }
  }

  for (const fallbackChannel of FALLBACK_CHANNELS) {
    try {
      const browser = await playwright.chromium.launch({
        headless: true,
        channel: fallbackChannel,
      });
      stderr?.(`kesai-audit: using fallback browser channel:${fallbackChannel}\n`);
      return browser;
    } catch {
      // Keep trying remaining channels.
    }
  }

  const detail = defaultError instanceof Error ? defaultError.message : String(defaultError);
  throw new Error(
    `Failed to launch Chromium (${detail}). Run \`npx playwright install chromium\` or pass \`--browser-path <path>\` / \`--channel chrome\`.`,
  );
}

/**
 * Resolve `playwright` or `playwright-core` by walking up from `cwd` (for monorepos),
 * then falling back to global ESM import.
 */
export async function loadPlaywright(cwd = process.cwd()) {
  const candidates = ["playwright", "playwright-core"];

  // 1. Walk up parent directories from cwd so monorepo subdirs resolve the project's Playwright.
  let dir = path.resolve(cwd);
  while (true) {
    try {
      const localRequire = createRequire(path.join(dir, "package.json"));
      for (const pkg of candidates) {
        try {
          const mod = localRequire(pkg);
          if (mod?.chromium?.launch) return mod;
        } catch {
          // Not installed at this directory under this name; keep trying.
        }
      }
    } catch {
      // Ignore require creation issues at this directory level.
    }
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }

  // 2. Try global / standard ESM import resolution.
  for (const pkg of candidates) {
    try {
      const mod = await import(pkg);
      const resolved = mod?.chromium?.launch ? mod : mod?.default;
      if (resolved?.chromium?.launch) return resolved;
    } catch {
      // Not available globally under this name.
    }
  }

  throw new Error(
    "Playwright is not installed. Install it in your project (`npm i -D playwright && npx playwright install chromium`) or globally (`npm i -g playwright`), then re-run.",
  );
}

async function scrollPageToReveal(page, waitMs) {
  const metrics = await page.evaluate(() => ({
    scrollHeight: Math.max(
      document.documentElement?.scrollHeight || 0,
      document.body?.scrollHeight || 0,
    ),
    innerHeight: window.innerHeight || 900,
  }));

  const step = Math.max(200, Math.floor((metrics?.innerHeight || 900) * 0.85));
  const totalHeight = metrics?.scrollHeight || 0;
  let y = step;
  let steps = 0;

  while (y < totalHeight && steps < MAX_SCROLL_STEPS) {
    await page.evaluate((pos) => window.scrollTo(0, pos), y);
    if (typeof page.waitForTimeout === "function") {
      await page.waitForTimeout(80);
    }
    y += step;
    steps += 1;
  }

  await page.evaluate(() => window.scrollTo(0, 0));
  if (waitMs > 0 && typeof page.waitForTimeout === "function") {
    await page.waitForTimeout(waitMs);
  }
}

function recordConsoleError(list, seen, rawMessage) {
  const text = String(rawMessage || "")
    .trim()
    .replace(/\s+/g, " ")
    .slice(0, MAX_CONSOLE_CHARS);
  if (!text || seen.has(text) || list.length >= MAX_CONSOLE_ERRORS) return;
  seen.add(text);
  list.push(text);
}

async function fetchAuditScript(auditUrl, fetchFn) {
  const response = await fetchFn(auditUrl, {
    headers: { accept: "text/javascript, */*" },
  });
  if (!response.ok) {
    const detail = await readErrorBody(response);
    throw new Error(
      `Failed to fetch audit script from ${auditUrl} (HTTP ${response.status}).${detail ? ` ${detail}` : ""}`,
    );
  }
  const script = await response.text();
  if (!script.trim()) {
    throw new Error(`Audit script at ${auditUrl} was empty.`);
  }
  return script;
}

/**
 * Main CLI runner. Returns process exit code (0 on success, 1 on failure).
 */
export async function runAuditCli(argv, deps = {}) {
  const env = deps.env ?? process.env;
  const cwd = deps.cwd ?? process.cwd();
  const fetchFn = deps.fetchFn ?? globalThis.fetch;
  const loadPlaywrightFn = deps.loadPlaywrightFn ?? loadPlaywright;
  const launchBrowserFn = deps.launchBrowserFn ?? launchBrowser;
  const stdout = deps.stdout ?? ((text) => process.stdout.write(text));
  const stderr = deps.stderr ?? ((text) => process.stderr.write(text));
  const mkdirFn = deps.mkdirFn ?? mkdir;
  const writeFileFn = deps.writeFileFn ?? writeFile;

  let args;
  try {
    args = parseArgs(argv, env);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    stderr(`kesai-audit: ${message}\n`);
    return 1;
  }

  if (args.help) {
    stdout(HELP_TEXT);
    return 0;
  }
  if (args.version) {
    stdout(`kesai-audit ${VERSION}\n`);
    return 0;
  }

  let browser;
  try {
    const entries = expandMatrix(args.viewports, args.theme);
    const auditScript = await fetchAuditScript(args.auditUrl, fetchFn);
    const playwright = await loadPlaywrightFn(cwd);
    browser = await launchBrowserFn(playwright, {
      browserPath: args.browserPath,
      channel: args.channel,
      env,
      stderr,
    });

    if (args.screenshots) {
      await mkdirFn(args.screenshots, { recursive: true });
    }

    const audits = [];
    const screenshots = [];
    const consoleErrors = [];
    const seenErrors = new Set();

    for (const entry of entries) {
      const context = await browser.newContext({
        viewport: { width: entry.width, height: entry.height },
        colorScheme: entry.colorScheme,
      });
      try {
        const page = await context.newPage();
        page.on("console", (msg) => {
          if (msg?.type?.() === "error") {
            recordConsoleError(consoleErrors, seenErrors, msg.text?.() ?? "");
          }
        });
        page.on("pageerror", (err) => {
          recordConsoleError(consoleErrors, seenErrors, err?.message || String(err));
        });

        await page.goto(args.url, { waitUntil: "load", timeout: 30_000 });
        if (typeof page.waitForLoadState === "function") {
          await page.waitForLoadState("networkidle", { timeout: 5_000 }).catch(() => {});
        }
        if (args.waitFor) {
          await page.waitForSelector(args.waitFor, { timeout: 15_000 });
        }

        await scrollPageToReveal(page, args.wait);

        if (args.root !== undefined || args.maxExamples !== undefined) {
          await page.evaluate(
            ({ rootSelector, maxExamples }) => {
              if (rootSelector !== undefined) {
                globalThis.__kesaiAuditRoot = rootSelector;
              }
              if (maxExamples !== undefined) {
                globalThis.__kesaiAuditMaxExamples = maxExamples;
              }
            },
            { rootSelector: args.root, maxExamples: args.maxExamples },
          );
        }

        const rawAudit = await page.evaluate(auditScript);
        const auditJson = typeof rawAudit === "string" ? rawAudit : JSON.stringify(rawAudit);
        if (!auditJson || auditJson.length < 2) {
          throw new Error(`Audit script returned empty output for ${entry.name}.`);
        }
        try {
          JSON.parse(auditJson);
        } catch {
          throw new Error(`Audit script returned invalid JSON for ${entry.name}.`);
        }
        audits.push(auditJson);

        if (args.screenshots) {
          const shotPath = path.join(args.screenshots, `${entry.name}.png`);
          await page.screenshot({ path: shotPath, fullPage: true });
          screenshots.push(shotPath);
        }
      } finally {
        await context.close();
      }
    }

    let uploadResult = null;
    if (args.upload) {
      uploadResult = await uploadAudits({
        audits,
        mcpUrl: args.mcpUrl,
        token: args.token,
        fetchFn,
      });
    }

    let checkResult = null;
    if (args.check) {
      checkResult = await callCheckDesign({
        audits,
        auditIds: uploadResult?.auditIds,
        consoleErrors,
        mcpUrl: args.mcpUrl,
        token: args.token,
        pattern: args.pattern,
        mode: args.mode,
        fetchFn,
      });
    }

    if (args.out) {
      const outDir = path.dirname(args.out);
      if (outDir && outDir !== ".") {
        await mkdirFn(outDir, { recursive: true });
      }
      const bundle = {
        url: args.url,
        viewports: entries,
        audits,
        console: consoleErrors,
        ...(uploadResult
          ? { auditIds: uploadResult.auditIds, expiresAt: uploadResult.expiresAt }
          : {}),
        ...(screenshots.length > 0 ? { screenshots } : {}),
        ...(checkResult ? { check: checkResult } : {}),
      };
      await writeFileFn(args.out, `${JSON.stringify(bundle, null, 2)}\n`, "utf8");
    }

    if (args.json) {
      const totalBytes = audits.reduce((sum, item) => sum + Buffer.byteLength(item, "utf8"), 0);
      let payload;
      if (uploadResult) {
        payload = {
          auditIds: uploadResult.auditIds,
          console: consoleErrors,
          ...(uploadResult.expiresAt ? { expiresAt: uploadResult.expiresAt } : {}),
          ...(screenshots.length > 0 ? { screenshots } : {}),
          ...(args.out ? { out: args.out } : {}),
          ...(checkResult ? { verdict: checkResult.verdict, check: checkResult.structured } : {}),
        };
      } else if (args.out) {
        payload = {
          out: args.out,
          count: audits.length,
          bytes: totalBytes,
          console: consoleErrors,
          ...(screenshots.length > 0 ? { screenshots } : {}),
          ...(checkResult ? { verdict: checkResult.verdict, check: checkResult.structured } : {}),
        };
      } else {
        payload = {
          audits,
          console: consoleErrors,
          ...(screenshots.length > 0 ? { screenshots } : {}),
          ...(checkResult ? { verdict: checkResult.verdict, check: checkResult.structured } : {}),
        };
      }
      stdout(`${JSON.stringify(payload)}\n`);
    } else {
      stdout(
        `${formatSummary({
          url: args.url,
          entries,
          audits,
          console: consoleErrors,
          auditIds: uploadResult?.auditIds ?? null,
          expiresAt: uploadResult?.expiresAt ?? null,
          outFile: args.out ?? null,
          screenshots,
          check: checkResult,
        })}\n`,
      );
    }

    if (
      checkResult &&
      (checkResult.verdict === "fix" || checkResult.isError || consoleErrors.length > 0)
    ) {
      return 1;
    }
    return 0;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    stderr(`kesai-audit: ${message}\n`);
    return 1;
  } finally {
    if (browser) {
      await browser.close().catch(() => {});
    }
  }
}
