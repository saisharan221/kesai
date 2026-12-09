// Hosted zero-install DOM audit runner served at GET /design/run.mjs.
// Authored inside String.raw (like audit.ts) so no bundler transforms or template interpolations
// leak into the script piped to `node -`. Uses dynamic `await import(...)` inside an async IIFE
// so it runs on Node 20+, Node 22+, Bun, and parses cleanly as a standalone script.

export const RUNNER_PATH = "/design/run.mjs";

const FALLBACK_MCP_ORIGIN = "https://mcp.kesai.dev";
const ORIGIN_PLACEHOLDER = "__KESAI_DEFAULT_MCP_URL__";

function normalizeMcpOrigin(mcpOrigin: string): string {
  const trimmed = mcpOrigin.trim().replace(/\/+$/, "");
  if (!trimmed) return FALLBACK_MCP_ORIGIN;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return FALLBACK_MCP_ORIGIN;
    }
    const cleanPath = parsed.pathname.replace(/\/+$/, "");
    return `${parsed.origin}${cleanPath}`;
  } catch {
    return FALLBACK_MCP_ORIGIN;
  }
}

const RUNNER_SOURCE = String.raw`(async () => {
  const DEFAULT_MCP_URL = __KESAI_DEFAULT_MCP_URL__;
  const VERSION = "0.1.0";
  const PRESETS = { desktop: [1440, 900], tablet: [820, 1180], phone: [390, 844] };
  const THEMES = new Set(["light", "dark", "both"]);
  const MODES = new Set(["platform", "website"]);
  const { existsSync, readdirSync } = await import("node:fs");
  const { mkdir, writeFile } = await import("node:fs/promises");
  const { createRequire } = await import("node:module");
  const { homedir } = await import("node:os");
  const path = (await import("node:path")).default;

  const HELP =
    "kesai-audit v" + VERSION + " — curl -fsSL " + DEFAULT_MCP_URL + "/design/run.mjs | node - <url> [options]\n" +
    "Flags: --viewports desktop,tablet,phone|WxH  --theme light|dark|both  --root <sel>\n" +
    "       --max-examples 1-20  --wait <ms>  --wait-for <sel>  --screenshots <dir>\n" +
    "       --out <file>  --upload  --check [--pattern <p>] [--mode platform|website]\n" +
    "       --mcp-url <url>  --audit-url <url>  --token <kdu_...|ksm_...>\n" +
    "       --browser-path <path>  --channel <chrome|msedge|chromium>  --json  -h  -v";

  const validUrl = (raw, label) => {
    let u;
    try { u = new URL(raw); } catch { throw new Error("Invalid " + label + ': "' + raw + '".'); }
    if (u.protocol !== "http:" && u.protocol !== "https:") throw new Error("Invalid " + label + ": http(s) only.");
    return u;
  };
  const parseVp = (raw) => {
    const t = raw.trim().toLowerCase();
    if (Object.hasOwn(PRESETS, t)) return { label: t, width: PRESETS[t][0], height: PRESETS[t][1] };
    const m = /^(\d{3,4})x(\d{3,4})$/.exec(t);
    if (!m) throw new Error('Unknown viewport "' + raw + '".');
    const width = Number(m[1]), height = Number(m[2]);
    if (width < 200 || width > 4096 || height < 200 || height > 4096) throw new Error('Viewport "' + raw + '" out of range.');
    return { label: width + "x" + height, width, height };
  };
  const intIn = (raw, flag, min, max) => {
    const n = /^\d+$/.test(raw) ? Number(raw) : NaN;
    if (!Number.isSafeInteger(n) || n < min || n > max) throw new Error("Invalid " + flag + " (" + min + "-" + max + ").");
    return n;
  };

  const argv = process.argv.slice(2);
  const o = {
    url: undefined, viewports: ["desktop", "tablet", "phone"], theme: "light", wait: 300,
    mcpUrl: DEFAULT_MCP_URL, token: process.env.KESAI_TOKEN?.trim() || undefined,
    browserPath: undefined,
    channel: undefined,
    upload: false, check: false, json: false, help: false, version: false,
  };
  const BOOL = { "-h": "help", "--help": "help", "-v": "version", "--version": "version", "--upload": "upload", "--check": "check", "--json": "json" };
  const STR = { "--root": "root", "--wait-for": "waitFor", "--screenshots": "screenshots", "--out": "out", "--pattern": "pattern", "--token": "token", "--browser-path": "browserPath", "--channel": "channel" };
  for (let i = 0, pos = false; i < argv.length; i++) {
    const a = argv[i];
    if (!pos && a === "--") { pos = true; continue; }
    if (pos || !a.startsWith("-") || a === "-") {
      if (o.url !== undefined) throw new Error('Unexpected argument "' + a + '".');
      o.url = a; continue;
    }
    const eq = a.indexOf("="), f = eq === -1 ? a : a.slice(0, eq), inl = eq === -1 ? undefined : a.slice(eq + 1);
    const val = () => { if (inl !== undefined) return inl; if (i + 1 >= argv.length) throw new Error("Missing value for " + f); return argv[++i]; };
    if (BOOL[f]) { if (inl !== undefined) throw new Error(f + " takes no value."); o[BOOL[f]] = true; }
    else if (STR[f]) o[STR[f]] = val().trim();
    else if (f === "--viewports") {
      const ps = val().split(",").map((s) => s.trim()).filter(Boolean);
      if (!ps.length) throw new Error("Invalid --viewports.");
      o.viewports = ps.map((p) => parseVp(p).label);
    } else if (f === "--theme") {
      const t = val().trim().toLowerCase();
      if (!THEMES.has(t)) throw new Error('Invalid --theme "' + t + '".');
      o.theme = t;
    } else if (f === "--max-examples") o.maxExamples = intIn(val().trim(), "--max-examples", 1, 20);
    else if (f === "--wait") o.wait = intIn(val().trim(), "--wait", 0, 60000);
    else if (f === "--mode") {
      const m = val().trim().toLowerCase();
      if (!MODES.has(m)) throw new Error('Invalid --mode "' + m + '".');
      o.mode = m;
    } else if (f === "--mcp-url") o.mcpUrl = validUrl(val().trim(), "--mcp-url").toString().replace(/\/+$/, "");
    else if (f === "--audit-url") o.auditUrl = validUrl(val().trim(), "--audit-url").toString();
    else throw new Error('Unknown option "' + f + '". Run with --help.');
  }

  if (o.help) { process.stdout.write(HELP + "\n"); return; }
  if (o.version) { process.stdout.write("kesai-audit " + VERSION + "\n"); return; }
  if (!o.url) throw new Error("Missing <url>. Run with --help.");
  o.url = validUrl(o.url, "<url>").toString();
  o.auditUrl = o.auditUrl || o.mcpUrl + "/design/audit.js";

  const loadPw = async () => {
    const pkgs = ["playwright", "playwright-core"];
    let dir = path.resolve(process.cwd());
    while (true) {
      try {
        const req = createRequire(path.join(dir, "package.json"));
        for (const p of pkgs) { try { const m = req(p); if (m?.chromium?.launch) return m; } catch {} }
      } catch {}
      const parent = path.dirname(dir);
      if (parent === dir) break;
      dir = parent;
    }
    for (const p of pkgs) {
      try { const m = await import(p); const r = m?.chromium?.launch ? m : m?.default; if (r?.chromium?.launch) return r; } catch {}
    }
    throw new Error("Playwright not found. Run: npm i -D playwright && npx playwright install chromium");
  };
  const discoverBrowsers = () => {
    const found = [], seen = new Set();
    const add = (p) => { const s = typeof p === "string" ? p.trim() : ""; if (s && !seen.has(s)) { try { if (existsSync(s)) { seen.add(s); found.push(s); } } catch {} } };
    add(process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH);
    add(process.env.CHROME_PATH);
    let home = process.env.HOME || process.env.USERPROFILE || "";
    if (!home) { try { home = homedir(); } catch {} }
    const dirs = [
      process.env.PLAYWRIGHT_BROWSERS_PATH && process.env.PLAYWRIGHT_BROWSERS_PATH !== "0" ? process.env.PLAYWRIGHT_BROWSERS_PATH : "",
      home ? path.join(home, ".cache", "ms-playwright") : "",
      home ? path.join(home, "Library", "Caches", "ms-playwright") : "",
      "/opt/ms-playwright",
      process.env.LOCALAPPDATA ? path.join(process.env.LOCALAPPDATA, "ms-playwright") : "",
    ].filter(Boolean);
    const subpaths = [
      "chrome-linux/chrome", "chrome-linux64/chrome",
      "chrome-mac/Chromium.app/Contents/MacOS/Chromium",
      "chrome-mac-arm64/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing",
      "chrome-mac/Google Chrome for Testing.app/Contents/MacOS/Google Chrome for Testing",
      "chrome-win/chrome.exe", "chrome-win64/chrome.exe",
      "chrome-linux/headless_shell", "chrome-linux64/headless_shell",
      "chrome-headless-shell-linux64/chrome-headless-shell",
      "chrome-headless-shell-mac-arm64/chrome-headless-shell",
      "chrome-headless-shell-mac-x64/chrome-headless-shell",
    ];
    for (const d of new Set(dirs)) {
      let ents;
      try { ents = readdirSync(d); } catch { continue; }
      const builds = ents
        .map((n) => { const m = /^chromium(?:_headless_shell)?-(\d+)$/.exec(n); return m ? { n, b: Number(m[1]), h: n.startsWith("chromium_headless_shell-") } : null; })
        .filter(Boolean)
        .sort((a, b) => (b.b !== a.b ? b.b - a.b : Number(a.h) - Number(b.h)));
      for (const e of builds) for (const sp of subpaths) add(path.join(d, e.n, sp));
    }
    const sys = {
      linux: ["/usr/bin/chromium", "/usr/bin/chromium-browser", "/usr/bin/google-chrome", "/usr/bin/google-chrome-stable", "/snap/bin/chromium"],
      darwin: ["/Applications/Google Chrome.app/Contents/MacOS/Google Chrome", "/Applications/Chromium.app/Contents/MacOS/Chromium", "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser", "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge"],
      win32: ["C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe", "C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe"],
    }[process.platform] || [];
    for (const p of sys) add(p);
    return found;
  };
  const launchBrowser = async (pw) => {
    if (o.browserPath) return pw.chromium.launch({ headless: true, executablePath: o.browserPath });
    if (o.channel) return pw.chromium.launch({ headless: true, channel: o.channel });
    const envPath = (process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH || process.env.CHROME_PATH || "").trim();
    if (envPath) { try { return await pw.chromium.launch({ headless: true, executablePath: envPath }); } catch {} }
    let err0;
    try { return await pw.chromium.launch({ headless: true }); } catch (err) { err0 = err; }
    for (const executablePath of discoverBrowsers()) {
      try {
        const b = await pw.chromium.launch({ headless: true, executablePath });
        process.stderr.write("kesai-audit: using fallback browser " + executablePath + "\n");
        return b;
      } catch {}
    }
    for (const channel of ["chrome", "msedge", "chromium"]) {
      try {
        const b = await pw.chromium.launch({ headless: true, channel });
        process.stderr.write("kesai-audit: using fallback browser channel:" + channel + "\n");
        return b;
      } catch {}
    }
    throw new Error("Failed to launch Chromium (" + (err0?.message || String(err0)) + "). Run 'npx playwright install chromium' or pass --browser-path <path> / --channel chrome.");
  };
  const readErr = async (res) => {
    try {
      const t = await res.text();
      try { const j = JSON.parse(t); return j.error?.message || j.error || j.message || t.slice(0, 180); }
      catch { return t.trim().slice(0, 180); }
    } catch { return ""; }
  };

  const sRes = await fetch(o.auditUrl, { headers: { accept: "text/javascript, */*" } });
  if (!sRes.ok) throw new Error("Failed to fetch " + o.auditUrl + " (HTTP " + sRes.status + ").");
  const auditScript = await sRes.text();
  if (!auditScript.trim()) throw new Error("Empty audit script.");

  const schemes = o.theme === "both" ? ["light", "dark"] : [o.theme];
  const entries = [], seenVp = new Set();
  for (const vp of o.viewports) {
    const p = parseVp(vp);
    for (const colorScheme of schemes) {
      const name = p.label + "-" + colorScheme;
      if (!seenVp.has(name)) { seenVp.add(name); entries.push({ name, width: p.width, height: p.height, colorScheme }); }
    }
  }

  const browser = await launchBrowser(await loadPw());
  const audits = [], screenshots = [], consoleErrors = [], seenErr = new Set();
  const addErr = (raw) => {
    const t = String(raw || "").trim().replace(/\s+/g, " ").slice(0, 500);
    if (t && !seenErr.has(t) && consoleErrors.length < 10) { seenErr.add(t); consoleErrors.push(t); }
  };

  try {
    if (o.screenshots) await mkdir(o.screenshots, { recursive: true });
    for (const e of entries) {
      const ctx = await browser.newContext({ viewport: { width: e.width, height: e.height }, colorScheme: e.colorScheme });
      try {
        const page = await ctx.newPage();
        page.on("console", (m) => { if (m.type() === "error") addErr(m.text()); });
        page.on("pageerror", (err) => addErr(err?.message || String(err)));
        await page.goto(o.url, { waitUntil: "load", timeout: 30000 });
        await page.waitForLoadState("networkidle", { timeout: 5000 }).catch(() => {});
        await page.evaluate(() => (document.fonts ? document.fonts.ready.catch(() => {}) : undefined));
        if (o.waitFor) await page.waitForSelector(o.waitFor, { timeout: 15000 });

        const d = await page.evaluate(() => ({
          h: Math.max(document.documentElement.scrollHeight || 0, document.body.scrollHeight || 0),
          ih: window.innerHeight || 900,
        }));
        const step = Math.max(200, Math.floor(d.ih * 0.85));
        for (let y = step, n = 0; y < d.h && n < 20; y += step, n++) {
          await page.evaluate((pos) => window.scrollTo({ top: pos, behavior: "instant" }), y);
          await page.waitForTimeout(80);
        }
        await page.evaluate(() => {
          window.scrollTo({ top: 0, behavior: "instant" });
          for (const an of document.getAnimations ? document.getAnimations() : []) {
            const it = an.effect && an.effect.getComputedTiming && an.effect.getComputedTiming().iterations;
            if (it !== Infinity) { try { an.finish(); } catch {} }
          }
        });
        await page.waitForTimeout(Math.max(120, o.wait || 0));

        if (o.root || o.maxExamples !== undefined) {
          await page.evaluate(({ r, m }) => {
            if (r) globalThis.__kesaiAuditRoot = r;
            if (m !== undefined) globalThis.__kesaiAuditMaxExamples = m;
          }, { r: o.root, m: o.maxExamples });
        }

        const raw = await page.evaluate(auditScript);
        const parsed = JSON.parse(typeof raw === "string" ? raw : JSON.stringify(raw));
        if (parsed && typeof parsed.url === "string") {
          try { const u = new URL(parsed.url); parsed.url = (u.origin && u.origin !== "null" ? u.origin : "") + u.pathname; }
          catch { parsed.url = parsed.url.replace(/[?#][\s\S]*$/, ""); }
        }
        audits.push(JSON.stringify(parsed));

        if (o.screenshots) {
          const sp = path.join(o.screenshots, e.name + ".png");
          await page.screenshot({ path: sp, fullPage: true });
          screenshots.push(sp);
        }
      } finally { await ctx.close(); }
    }
  } finally { await browser.close().catch(() => {}); }

  let up = null;
  if (o.upload) {
    const h = { "content-type": "application/json", accept: "application/json", ...(o.token ? { authorization: "Bearer " + o.token } : {}) };
    const r = await fetch(o.mcpUrl + "/design/audits", { method: "POST", headers: h, body: JSON.stringify({ audits }) });
    if (!r.ok) {
      const detail = await readErr(r);
      if (r.status === 401) throw new Error("Upload unauthorized (401). Pass --token <kdu_...> from get_design_playbook (or KESAI_TOKEN / --token <ksm_...>)." + (detail ? " Server: " + detail : ""));
      throw new Error("Upload HTTP " + r.status + (detail ? ": " + detail : ""));
    }
    const data = await r.json();
    if (!Array.isArray(data.auditIds) || !data.auditIds.length) throw new Error("Upload response missing auditIds.");
    up = { auditIds: data.auditIds, expiresAt: data.expiresAt || null };
  }

  let chk = null;
  if (o.check) {
    const h = { "content-type": "application/json", accept: "application/json, text/event-stream", ...(o.token ? { authorization: "Bearer " + o.token } : {}) };
    const toolArgs = { ...(up ? { auditIds: up.auditIds } : { audits }), ...(consoleErrors.length ? { console: consoleErrors } : {}), ...(o.pattern ? { pattern: o.pattern } : {}), ...(o.mode ? { mode: o.mode } : {}) };
    const r = await fetch(o.mcpUrl + "/mcp", { method: "POST", headers: h, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "check_design", arguments: toolArgs } }) });
    if (!r.ok) throw new Error("check_design HTTP " + r.status + ": " + (await readErr(r)));
    const rpc = await r.json();
    if (rpc.error) throw new Error("check_design RPC error: " + (rpc.error.message || JSON.stringify(rpc.error)));
    const res = rpc.result || {}, sc = res.structuredContent || null;
    chk = { verdict: sc?.verdict || (res.isError ? "fix" : "unknown"), isError: Boolean(res.isError), summaryText: res.content?.[0]?.text || "", structured: sc };
  }

  if (o.out) {
    const dir = path.dirname(o.out);
    if (dir && dir !== ".") await mkdir(dir, { recursive: true });
    await writeFile(o.out, JSON.stringify({ url: o.url, viewports: entries, audits, console: consoleErrors, ...(up ? up : {}), ...(screenshots.length ? { screenshots } : {}), ...(chk ? { check: chk } : {}) }, null, 2) + "\n", "utf8");
  }

  const bytes = audits.reduce((n, s) => n + Buffer.byteLength(s, "utf8"), 0);
  if (o.json) {
    const extra = { ...(screenshots.length ? { screenshots } : {}), ...(chk ? { verdict: chk.verdict, check: chk.structured } : {}) };
    const out = up
      ? { auditIds: up.auditIds, console: consoleErrors, ...(up.expiresAt ? { expiresAt: up.expiresAt } : {}), ...(o.out ? { out: o.out } : {}), ...extra }
      : o.out ? { out: o.out, count: audits.length, bytes, console: consoleErrors, ...extra } : { audits, console: consoleErrors, ...extra };
    process.stdout.write(JSON.stringify(out) + "\n");
  } else {
    const lines = [
      "Kesai audit: " + audits.length + " viewport(s) (" + (bytes / 1024).toFixed(1) + " KB)" + (up ? " -> " + up.auditIds.length + " auditId(s)" : ""),
      "Viewports: " + entries.map((e) => e.name + " (" + e.width + "x" + e.height + ")").join(", "),
      "Console errors: " + consoleErrors.length,
    ];
    if (screenshots.length) lines.push("Screenshots: " + screenshots.join(", "));
    if (o.out) lines.push("Saved: " + o.out);
    if (up) lines.push("Next: check_design(" + JSON.stringify(consoleErrors.length ? { auditIds: up.auditIds, console: consoleErrors } : { auditIds: up.auditIds }) + ")");
    if (chk) { lines.push("Check verdict: " + chk.verdict); if (chk.summaryText) lines.push(chk.summaryText.trim()); }
    process.stdout.write(lines.join("\n") + "\n");
  }

  if (chk && (chk.verdict === "fix" || chk.isError || consoleErrors.length > 0)) process.exitCode = 1;
})().catch((err) => {
  process.stderr.write("kesai-audit: " + (err?.message || String(err)) + "\n");
  process.exitCode = 1;
});`;

const RUNNER_TEMPLATE = RUNNER_SOURCE.split("\n")
  .map((line) => line.trim())
  .filter((line) => line && !line.startsWith("//"))
  .join("\n");

/** Build the hosted zero-install runner script pinned to the given MCP origin. */
export function buildRunnerScript(mcpOrigin: string): string {
  const origin = normalizeMcpOrigin(mcpOrigin);
  return RUNNER_TEMPLATE.replace(ORIGIN_PLACEHOLDER, JSON.stringify(origin));
}

/** HTTP response for GET /design/run.mjs on the MCP origin. */
export function runnerScriptResponse(mcpOrigin: string): Response {
  return new Response(buildRunnerScript(mcpOrigin), {
    status: 200,
    headers: {
      "content-type": "text/javascript; charset=utf-8",
      "access-control-allow-origin": "*",
      "cache-control": "public, max-age=300",
    },
  });
}
