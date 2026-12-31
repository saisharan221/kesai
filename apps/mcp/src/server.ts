// The Kesai MCP server definition: read-only tools, resources and prompts over the Kesai component
// catalog, site teardowns (sites.ts) and the design workflow (design/). A fresh `McpServer` is built per HTTP request (see index.ts), so nothing here
// may hold request state at module scope.
import {
  ADAPTERS,
  bundleSource,
  type CreditInfo,
  LICENCE_CLASSES,
  midSentence,
  type SourceFile,
  typeLabel,
  withArticle,
} from "@cc/core";
import type { RecentLooksStore } from "@cc/core/landing-craft";
import { McpServer, ResourceTemplate } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { CfWorkerJsonSchemaValidator } from "@modelcontextprotocol/sdk/validation/cfworker";
import { z } from "zod";
import {
  type CatalogProvider,
  type CompareRecord,
  type ComponentRecord,
  fetchSourceFiles,
  kesaiUrls,
  type LibraryRecord,
  parseComponentId,
  previewAssetUrl,
  type SourceFetchOptions,
  searchTokens,
  typeSlug,
} from "./data.ts";
import type { DesignStateProvider } from "./design/state.ts";
import {
  DESIGN_INSTRUCTIONS,
  DESIGN_PROMPT_NAMES,
  DESIGN_RESOURCE_URIS,
  DESIGN_TOOL_NAMES,
  registerDesignTools,
} from "./design/tools.ts";
import type { SiteConfig } from "./env.ts";
import {
  FEEDBACK_TOOL_NAMES,
  type FeedbackEntry,
  type FeedbackProvider,
  type FeedbackResult,
  registerFeedbackTools,
} from "./feedback.ts";
import { REFERENCE_RESOURCE_URIS, REFERENCE_TOOL_NAMES, registerReferences } from "./references.ts";
import { registerSectionTools, START_INSTRUCTIONS } from "./sections.ts";
import { emptySites, registerSiteTools, SITE_TOOL_NAMES, type SitesProvider } from "./sites.ts";
import {
  registerTeardownTools,
  TEARDOWN_INSTRUCTIONS,
  TEARDOWN_PROMPT_NAMES,
  TEARDOWN_RESOURCE_URIS,
  TEARDOWN_TOOL_NAMES,
} from "./teardowns/tools.ts";

export const SERVER_VERSION = "0.2.0";

export const TOOL_NAMES = [
  "start_build",
  "search_components",
  "compare_components",
  "get_component_source",
  "list_libraries",
  "get_library",
  "get_shortlist",
  ...SITE_TOOL_NAMES,
  ...TEARDOWN_TOOL_NAMES,
  ...REFERENCE_TOOL_NAMES,
  "find_sections",
  "get_section",
  ...DESIGN_TOOL_NAMES,
  ...FEEDBACK_TOOL_NAMES,
] as const;

export const RESOURCE_URIS = [
  "kesai://types",
  "kesai://compare/{type}",
  "kesai://component/{lib}/{item}",
  ...REFERENCE_RESOURCE_URIS,
  ...DESIGN_RESOURCE_URIS,
  ...TEARDOWN_RESOURCE_URIS,
] as const;

export const PROMPT_NAMES = [
  "pick_component",
  ...DESIGN_PROMPT_NAMES,
  ...TEARDOWN_PROMPT_NAMES,
] as const;

export interface ServerDeps {
  catalog: CatalogProvider;
  /** Site teardowns (`get_site`, `find_components_like`); empty when not given. */
  sites?: SitesProvider;
  /** Feedback sink (`send_feedback`); no-op when not given. */
  feedback?: FeedbackProvider;
  /** Ephemeral design state store (`auditIds` + `sessionId`); optional. */
  designState?: DesignStateProvider;
  /** Recent landing looks for start_build's rotation; the runtime default when not given. */
  recentLooks?: RecentLooksStore;
  /** True when Clerk OAuth is configured on this deployment (gates anonymous DB writes). */
  authConfigured?: boolean;
  /** Authenticated principal context for feedback/design-state attribution (never raw tokens). */
  principalId?: string;
  clientId?: string;
  userAgent?: string;
  /** Optional analytics hook fired whenever an agent calls `send_feedback`. */
  onFeedback?: (entry: FeedbackEntry, result: FeedbackResult) => void | Promise<void>;
  site: SiteConfig;
  /** Public URL of the design audit script (defaults to mcp.kesai.dev). */
  auditUrl?: string;
  /** Public URL of the hosted CLI audit runner (`GET /design/run.mjs`). */
  runnerUrl?: string;
  /** Public URL of the audit upload endpoint (`POST /design/audits`). */
  uploadUrl?: string;
  /** Override `fetch` for source bundles (tests). */
  fetch?: SourceFetchOptions["fetch"];
}

const INSTRUCTIONS = `Kesai (kesai.dev) gives you real product UI to build with: shipped screens to study, working parts of them to install where they are open, components from open-source libraries with everything measured (gzip size, primitives like Radix/React Aria, packages, licence), and a check on the page you rendered.
Choosing one component: compare_components for its type → pick by constraints → get_component_source; search_components for free text, list_libraries/get_library to explore libraries, get_shortlist for a public shortlist slug. Landing pages: find_sections returns sections of real open-source homepages with their previews, get_section how one is built and its source. Cite the kesaiUrl an answer gives you, and keep the credit header when reusing source.
If a user's request needs a capability this server doesn't have, call get_more_tools (when listed) or send_feedback with feedbackType="missing_capability". For bottlenecks, unclear rules, or weak UI refactoring output, call send_feedback so the Kesai team can fix it.`;

const READ_ONLY = { readOnlyHint: true, destructiveHint: false, idempotentHint: true } as const;

// ---------------------------------------------------------------------------------------------
// Input schemas

const typeSchema = z
  .string()
  .min(1)
  .max(64)
  .describe("Component type slug, e.g. `date-picker`, `dialog`, `data-table`.");
const adapterSchema = z.enum(ADAPTERS).describe("How the library is installed / previewed.");
const licenceClassSchema = z.enum(LICENCE_CLASSES).describe("Licence class filter.");
const slugSchema = z
  .string()
  .min(1)
  .max(120)
  .regex(/^[A-Za-z0-9@._-]+$/, "Slugs contain only letters, digits, @ . _ -");
const componentIdSchema = z
  .string()
  .min(3)
  .max(200)
  .regex(/^[A-Za-z0-9@._-]+\/[A-Za-z0-9@._/-]+$/, "Expected `<lib>/<item>`, e.g. `shadcn/button`")
  .describe("Component id `<lib>/<item>`, e.g. `shadcn/button`.");

export const TYPE_ALIASES: Readonly<Record<string, readonly string[]>> = {
  counter: ["number-ticker", "marquee", "stat", "stats"],
  number: ["number-ticker", "marquee", "stat"],
  "number-ticker": ["marquee", "stat"],
  metric: ["stat", "stats", "kpi", "marquee"],
  "hero-section": ["hero"],
  "landing-page": ["hero"],
  "bento-grid": ["bento", "feature", "card"],
  "feature-section": ["feature", "bento"],
  "pricing-table": ["pricing", "table", "data-table"],
  "pricing-plans": ["pricing"],
  table: ["data-table"],
  tables: ["data-table"],
  command: ["command-menu"],
  "command-palette": ["command-menu"],
  cmdk: ["command-menu"],
  modal: ["dialog"],
  popup: ["dialog"],
  snackbar: ["toast"],
  loader: ["spinner", "skeleton"],
  loading: ["spinner", "skeleton"],
  navbar: ["navigation", "header"],
  "navigation-menu": ["navbar", "navigation", "header"],
  nav: ["navbar", "navigation", "header"],
  header: ["navbar", "navigation"],
  topbar: ["navbar", "navigation", "header"],
  dropdown: ["select", "menu", "dropdown-menu"],
  "toggle-group": ["toggle", "toolbar", "tabs", "switch", "button"],
  "button-group": ["toolbar", "button"],
  "segmented-control": ["tabs", "toolbar", "toggle"],
};

export interface SourceFileManifestEntry {
  path: string;
  bytes: number;
  lines: number;
  isDemo: boolean;
}

export interface SourceAnalysis {
  filesManifest: SourceFileManifestEntry[];
  totalChars: number;
  lintClean: boolean;
  lintNotes: string[];
}

const JS_TS_EXT = /\.(?:[cm]?[jt]sx?)$/i;
const DEMO_FILE_RE =
  /(?:^|[/._-])(demo|example|examples|preview|story|stories)(?:[/._-]|\.[a-z0-9]+$)/i;
const NON_STATE_SETTERS = new Set(["setTimeout", "setInterval", "setImmediate"]);
const CONTROL_FLOW_KEYWORDS = new Set(["if", "for", "while", "switch", "catch", "with"]);

type JsToken = { kind: "ident" | "punct"; value: string };

function tokenizeJs(code: string): JsToken[] {
  const tokens: JsToken[] = [];
  let i = 0;
  const n = code.length;
  while (i < n) {
    const ch = code[i] ?? "";
    // Whitespace
    if (/\s/.test(ch)) {
      i += 1;
      continue;
    }
    // Line comment
    if (ch === "/" && code[i + 1] === "/") {
      i += 2;
      while (i < n && code[i] !== "\n") i += 1;
      continue;
    }
    // Block comment
    if (ch === "/" && code[i + 1] === "*") {
      i += 2;
      while (i < n && !(code[i] === "*" && code[i + 1] === "/")) i += 1;
      i += 2;
      continue;
    }
    // String or template literal
    if (ch === "'" || ch === '"' || ch === "`") {
      const quote = ch;
      i += 1;
      while (i < n) {
        if (code[i] === "\\") {
          i += 2;
          continue;
        }
        if (code[i] === quote) {
          i += 1;
          break;
        }
        i += 1;
      }
      continue;
    }
    // Arrow =>
    if (ch === "=" && code[i + 1] === ">") {
      tokens.push({ kind: "punct", value: "=>" });
      i += 2;
      continue;
    }
    // Identifier
    if (/[A-Za-z_$]/.test(ch)) {
      let j = i + 1;
      while (j < n && /[A-Za-z0-9_$]/.test(code[j] ?? "")) j += 1;
      tokens.push({ kind: "ident", value: code.slice(i, j) });
      i = j;
      continue;
    }
    // Punctuation of interest
    if ("(){}[];,.:".includes(ch)) {
      tokens.push({ kind: "punct", value: ch });
    }
    i += 1;
  }
  return tokens;
}

function skipBalanced(
  tokens: readonly JsToken[],
  start: number,
  open: string,
  close: string,
): number {
  let depth = 0;
  let i = start;
  while (i < tokens.length) {
    const v = tokens[i]?.value;
    if (v === open) depth += 1;
    else if (v === close) {
      depth -= 1;
      if (depth === 0) return i + 1;
    }
    i += 1;
  }
  return tokens.length;
}

function skipExpression(tokens: readonly JsToken[], start: number): number {
  let paren = 0;
  let brace = 0;
  let bracket = 0;
  let i = start;
  while (i < tokens.length) {
    const v = tokens[i]?.value;
    if (v === "(") paren += 1;
    else if (v === ")") {
      if (paren === 0 && brace === 0 && bracket === 0) return i;
      paren = Math.max(0, paren - 1);
    } else if (v === "{") brace += 1;
    else if (v === "}") {
      if (paren === 0 && brace === 0 && bracket === 0) return i;
      brace = Math.max(0, brace - 1);
    } else if (v === "[") bracket += 1;
    else if (v === "]") bracket = Math.max(0, bracket - 1);
    else if ((v === ";" || v === ",") && paren === 0 && brace === 0 && bracket === 0) {
      return i;
    }
    i += 1;
  }
  return tokens.length;
}

function scanEffectBodyForSyncSetState(
  tokens: readonly JsToken[],
  start: number,
  end: number,
): boolean {
  let i = start;
  while (i < end) {
    const tok = tokens[i];
    if (!tok) break;
    // Skip nested `function ... (...) { ... }` declarations/expressions.
    if (tok.kind === "ident" && tok.value === "function") {
      let j = i + 1;
      while (j < end && tokens[j]?.value !== "(") j += 1;
      if (j < end && tokens[j]?.value === "(") j = skipBalanced(tokens, j, "(", ")");
      while (j < end && tokens[j]?.value !== "{") j += 1;
      if (j < end && tokens[j]?.value === "{") {
        i = skipBalanced(tokens, j, "{", "}");
        continue;
      }
    }
    // Skip nested arrow functions `=> { ... }` or `=> expr`.
    if (tok.kind === "punct" && tok.value === "=>") {
      const next = tokens[i + 1];
      if (next?.value === "{") {
        i = skipBalanced(tokens, i + 1, "{", "}");
      } else {
        i = skipExpression(tokens, i + 1);
      }
      continue;
    }
    // Skip object shorthand method bodies `methodName(...) { ... }` (not control-flow blocks).
    if (
      tok.kind === "ident" &&
      !CONTROL_FLOW_KEYWORDS.has(tok.value) &&
      tokens[i + 1]?.value === "("
    ) {
      const afterParens = skipBalanced(tokens, i + 1, "(", ")");
      if (afterParens < end && tokens[afterParens]?.value === "{") {
        i = skipBalanced(tokens, afterParens, "{", "}");
        continue;
      }
    }
    // Detect direct synchronous `setXxx(` calls at effect top level (not `obj.setXxx(`).
    if (
      tok.kind === "ident" &&
      /^set[A-Z]\w*$/.test(tok.value) &&
      !NON_STATE_SETTERS.has(tok.value) &&
      tokens[i + 1]?.value === "(" &&
      tokens[i - 1]?.value !== "." &&
      tokens[i - 1]?.value !== "function"
    ) {
      return true;
    }
    i += 1;
  }
  return false;
}

function hasSyncSetStateInUseEffect(code: string): boolean {
  if (!code.includes("useEffect")) return false;
  const tokens = tokenizeJs(code);
  for (let i = 0; i < tokens.length; i += 1) {
    const tok = tokens[i];
    if (tok?.kind !== "ident" || tok.value !== "useEffect") continue;
    if (tokens[i + 1]?.value !== "(") continue;
    const callEnd = skipBalanced(tokens, i + 1, "(", ")");
    let j = i + 2;
    if (tokens[j]?.kind === "ident" && tokens[j]?.value === "async") j += 1;

    // Form 1: useEffect(function() { ... })
    if (tokens[j]?.kind === "ident" && tokens[j]?.value === "function") {
      while (j < callEnd && tokens[j]?.value !== "(") j += 1;
      if (j < callEnd && tokens[j]?.value === "(") j = skipBalanced(tokens, j, "(", ")");
      while (j < callEnd && tokens[j]?.value !== "{") j += 1;
      if (j < callEnd && tokens[j]?.value === "{") {
        const bodyEnd = skipBalanced(tokens, j, "{", "}") - 1;
        if (scanEffectBodyForSyncSetState(tokens, j + 1, Math.min(bodyEnd, callEnd))) return true;
      }
      continue;
    }

    // Form 2: useEffect(() => { ... }) or useEffect(() => expr)
    if (tokens[j]?.value === "(") {
      j = skipBalanced(tokens, j, "(", ")");
    } else if (tokens[j]?.kind === "ident") {
      j += 1;
    }
    // Skip optional TypeScript return type before `=>`
    while (j < callEnd && tokens[j]?.value !== "=>" && tokens[j]?.value !== ",") j += 1;
    if (tokens[j]?.value !== "=>") continue;
    const bodyStart = j + 1;
    if (tokens[bodyStart]?.value === "{") {
      const bodyEnd = skipBalanced(tokens, bodyStart, "{", "}") - 1;
      if (scanEffectBodyForSyncSetState(tokens, bodyStart + 1, Math.min(bodyEnd, callEnd))) {
        return true;
      }
    } else {
      const exprEnd = skipExpression(tokens, bodyStart);
      if (scanEffectBodyForSyncSetState(tokens, bodyStart, Math.min(exprEnd, callEnd))) {
        return true;
      }
    }
  }
  return false;
}

const textEncoder = new TextEncoder();

export function analyzeComponentSource(files: readonly SourceFile[]): SourceAnalysis {
  const filesManifest: SourceFileManifestEntry[] = [];
  let totalChars = 0;
  const lintNotes: string[] = [];

  for (const file of files) {
    totalChars += file.content.length;
    filesManifest.push({
      path: file.path,
      bytes: textEncoder.encode(file.content).byteLength,
      lines: file.content.length === 0 ? 0 : file.content.split(/\r?\n/).length,
      isDemo: DEMO_FILE_RE.test(file.path),
    });
    if (JS_TS_EXT.test(file.path) && hasSyncSetStateInUseEffect(file.content)) {
      lintNotes.push(
        `${file.path}: calls setState synchronously inside useEffect (eslint-plugin-react-hooks v7 flags this in React 19; prefer useSyncExternalStore or lazy initializer)`,
      );
    }
  }

  return {
    filesManifest,
    totalChars,
    lintClean: lintNotes.length === 0,
    lintNotes,
  };
}

function matchRequestedFiles(
  allFiles: readonly SourceFile[],
  requested: readonly string[],
): SourceFile[] {
  const matchedIndices = new Set<number>();
  for (const raw of requested) {
    const norm = raw.trim().replace(/^\.?\//, "");
    if (!norm) continue;
    const normLower = norm.toLowerCase();
    let idx = allFiles.findIndex((f) => f.path.replace(/^\.?\//, "") === norm);
    if (idx === -1) {
      idx = allFiles.findIndex((f) => {
        const fp = f.path.replace(/^\.?\//, "").toLowerCase();
        return fp === normLower || fp.endsWith(`/${normLower}`);
      });
    }
    if (idx === -1) {
      idx = allFiles.findIndex((f) => {
        const base = f.path.split("/").pop()?.toLowerCase() ?? "";
        return base === normLower;
      });
    }
    if (idx !== -1) matchedIndices.add(idx);
  }
  return allFiles.filter((_, i) => matchedIndices.has(i));
}

function truncateFileAtLineBoundary(
  file: SourceFile,
  maxChars: number,
  componentId: string,
): SourceFile {
  const notice = `\n// ... truncated at ${maxChars} chars (${file.content.length} chars total). Fetch full file with get_component_source({ id: "${componentId}", file: "${file.path}" }).`;
  const budget = Math.max(200, maxChars - notice.length);
  const slice = file.content.slice(0, budget);
  const lastNewline = slice.lastIndexOf("\n");
  const cut = lastNewline > budget * 0.5 ? slice.slice(0, lastNewline) : slice;
  return { path: file.path, content: `${cut}${notice}` };
}

function formatImageLinks(v: { imageLight?: string | null; imageDark?: string | null }): string {
  const links: string[] = [];
  if (v.imageLight) links.push(`[img](${v.imageLight})`);
  if (v.imageDark) links.push(`[dark](${v.imageDark})`);
  return links.join(" ");
}

// ---------------------------------------------------------------------------------------------
// Views (what agents see)

function round(n: number | null): number | null {
  return n === null ? null : Math.round(n * 10) / 10;
}

function isDemoItem(item: string): boolean {
  return /(?:^|[-_/])demo$/i.test(item);
}

function componentView(c: ComponentRecord, site: SiteConfig) {
  const urls = kesaiUrls(site.siteUrl);
  const imageLight = previewAssetUrl(site.previewOrigin, c.cardLight ?? c.thumbLight);
  const imageDark = previewAssetUrl(site.previewOrigin, c.cardDark ?? c.thumbDark);
  const thumbLight = previewAssetUrl(site.previewOrigin, c.thumbLight);
  const thumbDark = previewAssetUrl(site.previewOrigin, c.thumbDark);
  return {
    id: c.id,
    title: c.title,
    library: c.library,
    librarySlug: c.lib,
    stars: c.libraryStars,
    componentType: c.componentType,
    isDemo: isDemoItem(c.item),
    adapter: c.adapter,
    licence: c.licence,
    licenceClass: c.licenceClass,
    sizeKB: round(c.sizeKB),
    sizeTotalKB: round(c.sizeTotalKB),
    primitives: c.facts.primitives,
    engines: c.facts.engines,
    packages: c.facts.packages,
    filesAdded: c.facts.filesAdded,
    installCmd: c.installCmd,
    previewUrl: previewAssetUrl(site.previewOrigin, c.previewPath),
    ...(imageLight ? { imageLight } : {}),
    ...(imageDark ? { imageDark } : {}),
    ...(thumbLight ? { thumbLight } : {}),
    ...(thumbDark ? { thumbDark } : {}),
    kesaiUrl: urls.component(c.lib, c.item),
  };
}

function compareRow(c: ComponentRecord, site: SiteConfig) {
  const v = componentView(c, site);
  return {
    id: v.id,
    title: v.title,
    library: v.library,
    stars: v.stars,
    isDemo: v.isDemo,
    licence: v.licence,
    adapter: v.adapter,
    primitives: v.primitives,
    engines: v.engines,
    packages: v.packages,
    filesAdded: v.filesAdded,
    sizeKB: v.sizeKB,
    sizeTotalKB: v.sizeTotalKB,
    installCmd: v.installCmd,
    previewUrl: v.previewUrl,
    ...(v.imageLight ? { imageLight: v.imageLight } : {}),
    ...(v.imageDark ? { imageDark: v.imageDark } : {}),
    kesaiUrl: v.kesaiUrl,
  };
}

function libraryView(l: LibraryRecord, site: SiteConfig) {
  return {
    slug: l.slug,
    name: l.name,
    adapter: l.adapter,
    framework: l.framework,
    licence: l.licence,
    licenceClass: l.licenceClass,
    stars: l.stars,
    itemCount: l.itemCount,
    previewCount: l.previewCount,
    hasMeasuredPreviews: l.previewCount > 0,
    featured: l.featured,
    homepage: l.homepage,
    kesaiUrl: kesaiUrls(site.siteUrl).library(l.slug),
  };
}

export function compareData(record: CompareRecord, site: SiteConfig) {
  const rows = record.entries.map((e) => compareRow(e, site));
  const sized = rows.filter((r) => r.sizeKB !== null);
  const lightest = sized.reduce<(typeof rows)[number] | null>((best, r) => {
    if (best === null) return r;
    const rSize = r.sizeKB ?? Number.POSITIVE_INFINITY;
    const bSize = best.sizeKB ?? Number.POSITIVE_INFINITY;
    if (rSize !== bSize) return rSize < bSize ? r : best;
    // On an exact size tie, prefer a real library component over a demo item, then lower total bundle cost.
    if (r.isDemo !== best.isDemo) return r.isDemo ? best : r;
    const rTotal = r.sizeTotalKB ?? Number.POSITIVE_INFINITY;
    const bTotal = best.sizeTotalKB ?? Number.POSITIVE_INFINITY;
    return rTotal < bTotal ? r : best;
  }, null);
  const primitiveCounts = new Map<string, number>();
  for (const r of rows)
    for (const p of new Set(r.primitives)) {
      primitiveCounts.set(p, (primitiveCounts.get(p) ?? 0) + 1);
    }
  const [topPrimitive] = [...primitiveCounts].sort(
    (a, b) => b[1] - a[1] || a[0].localeCompare(b[0]),
  );
  return {
    type: record.type,
    label: record.label,
    ordering: record.source,
    kesaiUrl: kesaiUrls(site.siteUrl).compare(record.type),
    summary: {
      count: rows.length,
      libraries: new Set(rows.map((r) => r.library)).size,
      lightest: lightest
        ? { id: lightest.id, library: lightest.library, sizeKB: lightest.sizeKB }
        : null,
      mostCommonPrimitive: topPrimitive ? { name: topPrimitive[0], count: topPrimitive[1] } : null,
    },
    components: rows,
  };
}

export function componentResourceData(c: ComponentRecord, site: SiteConfig) {
  const urls = kesaiUrls(site.siteUrl);
  return {
    ...componentView(c, site),
    description: c.description,
    author: c.author,
    homepage: c.homepage,
    facts: c.facts,
    compareUrl: urls.compare(c.componentType),
    libraryUrl: urls.library(c.lib),
  };
}

// ---------------------------------------------------------------------------------------------
// Result helpers

type Json = Record<string, unknown>;

const NOT_CONFIGURED =
  "The Kesai catalog database is not configured on this server (dbConfigured: false), so results are empty.";

function ok(markdown: string, data: Json, catalog: CatalogProvider): CallToolResult {
  const payload = catalog.configured
    ? data
    : { ...data, dbConfigured: false, note: NOT_CONFIGURED };
  const text = catalog.configured ? markdown : `${markdown}\n\n> ${NOT_CONFIGURED}`;
  return {
    content: [
      { type: "text", text },
      { type: "text", text: JSON.stringify(payload) },
    ],
    structuredContent: payload,
  };
}

const MAX_LIBRARY_HINT_SLUGS = 30;

async function unknownLibraryMessage(catalog: CatalogProvider, slug: string): Promise<string> {
  try {
    const libs = await catalog.listLibraries({ limit: MAX_LIBRARY_HINT_SLUGS + 1 });
    if (libs.length === 0) {
      return `Library \`${slug}\` not found on Kesai. Use list_libraries to find slugs.`;
    }
    const shown = libs
      .slice(0, MAX_LIBRARY_HINT_SLUGS)
      .map((l) => `\`${l.slug}\``)
      .join(", ");
    const overflow =
      libs.length > MAX_LIBRARY_HINT_SLUGS ? " (call list_libraries for the full list)" : "";
    return `Library \`${slug}\` not found on Kesai. Available libraries: ${shown}${overflow}.`;
  } catch {
    return `Library \`${slug}\` not found on Kesai. Use list_libraries to find slugs.`;
  }
}

async function unknownComponentMessage(catalog: CatalogProvider, id: string): Promise<string> {
  const parsed = parseComponentId(id);
  const parts = [`Component \`${id}\` not found on Kesai.`];
  if (parsed) {
    try {
      const libs = await catalog.listLibraries({ limit: MAX_LIBRARY_HINT_SLUGS + 1 });
      const hasLib = libs.some((l) => l.slug.toLowerCase() === parsed.lib.toLowerCase());
      if (libs.length > 0 && !hasLib) {
        parts.push(`Library \`${parsed.lib}\` is not on Kesai.`);
      }
      const query = parsed.item.replace(/[-_]+/g, " ").trim();
      let hits = query ? await catalog.searchComponents({ query, limit: 4 }) : [];
      if (!hits.length && query.includes(" ")) {
        const tail = query.split(/\s+/).at(-1) ?? "";
        if (tail.length >= 3) hits = await catalog.searchComponents({ query: tail, limit: 4 });
      }
      if (hits.length) {
        parts.push(`Closest components: ${hits.map((h) => `\`${h.id}\``).join(", ")}.`);
      }
    } catch {
      // Fallback cleanly to generic guidance if lookup fails.
    }
  }
  parts.push("Use search_components to find ids.");
  return parts.join(" ");
}

function fail(message: string): CallToolResult {
  return { content: [{ type: "text", text: message }], isError: true };
}

/** Catalog failures become tool errors instead of JSON-RPC failures. */
function guard<A>(fn: (args: A) => Promise<CallToolResult>) {
  return async (args: A): Promise<CallToolResult> => {
    try {
      return await fn(args);
    } catch (error) {
      return fail(error instanceof Error ? error.message : "Unexpected error.");
    }
  };
}

function kb(size: number | null): string {
  return size === null ? "size n/a" : `${round(size)} KB gzip`;
}

function bullet(v: ReturnType<typeof componentView>): string {
  const facts = [v.componentType, kb(v.sizeKB), v.primitives.join("/") || null, v.licence]
    .filter(Boolean)
    .join(" · ");
  const imgs = formatImageLinks(v);
  return `- **${v.title}** — ${v.library} (\`${v.id}\`) · ${facts}${v.installCmd ? ` · \`${v.installCmd}\`` : ""}${imgs ? ` · ${imgs}` : ""} · ${v.kesaiUrl}`;
}

// ---------------------------------------------------------------------------------------------
// Server

export function createMcpServer(deps: ServerDeps): McpServer {
  const { catalog, site } = deps;
  const urls = kesaiUrls(site.siteUrl);

  const server = new McpServer(
    { name: "kesai", title: "Kesai MCP", version: SERVER_VERSION, websiteUrl: site.siteUrl },
    {
      // One line for all UI work: the playbook routes agents to find_references, so
      // REFERENCE_INSTRUCTIONS would repeat it.
      instructions: `${START_INSTRUCTIONS}\n${INSTRUCTIONS}\n${TEARDOWN_INSTRUCTIONS}\n${DESIGN_INSTRUCTIONS}`,
      // Workers forbid `eval`/`new Function`, so never fall back to AJV code generation.
      jsonSchemaValidator: new CfWorkerJsonSchemaValidator(),
      maxToolInputElements: 256,
    },
  );

  // 1. search_components ----------------------------------------------------------------------
  server.registerTool(
    "search_components",
    {
      title: "Search components",
      description:
        "Free-text search over Kesai's measured component previews (title, type, library). Filter by type, adapter, primitive (e.g. Radix, React Aria), licence class and max gzip size. Returns ranked components plus matching libraries.",
      inputSchema: {
        query: z.string().min(1).max(120).describe("What to look for, e.g. `date picker`."),
        type: typeSchema.optional(),
        adapter: adapterSchema.optional(),
        primitive: z
          .string()
          .min(1)
          .max(60)
          .optional()
          .describe("Case-insensitive substring of a headless primitive, e.g. `radix`."),
        licenceClass: licenceClassSchema.optional(),
        maxSizeKb: z.number().positive().max(10_000).optional().describe("Max gzip size in KB."),
        limit: z.number().int().min(1).max(25).default(10),
      },
      annotations: { title: "Search components", ...READ_ONLY, openWorldHint: false },
    },
    guard(async (args) => {
      const query = args.query.trim();
      if (!query || searchTokens(query).length === 0) {
        return fail("query must contain at least one search term.");
      }
      const [components, libs] = await Promise.all([
        catalog.searchComponents({
          query,
          type: args.type ? typeSlug(args.type) : undefined,
          adapter: args.adapter,
          primitive: args.primitive?.trim() || undefined,
          licenceClass: args.licenceClass,
          maxSizeKb: args.maxSizeKb,
          limit: args.limit,
        }),
        catalog.listLibraries({
          query,
          adapter: args.adapter,
          licenceClass: args.licenceClass,
          hasPreviews: true,
          limit: 5,
        }),
      ]);
      const views = components.map((c) => componentView(c, site));
      const libViews = libs.map((l) => libraryView(l, site));
      const md = [
        `Found ${views.length} component${views.length === 1 ? "" : "s"} for "${query}".`,
        ...views.map(bullet),
        ...(libViews.length
          ? [
              "",
              "Libraries:",
              ...libViews.map((l) => `- **${l.name}** (\`${l.slug}\`) · ${l.kesaiUrl}`),
            ]
          : []),
        "",
        "Next: fetch code with `get_component_source` (or `compare_components` / `find_teardown`), then verify your rendered UI with `check_design`.",
      ].join("\n");
      return ok(md, { query, components: views, libraries: libViews }, catalog);
    }),
  );

  // 2. compare_components ---------------------------------------------------------------------
  server.registerTool(
    "compare_components",
    {
      title: "Compare components",
      description:
        "Side-by-side matrix of one component type across libraries (curated compare-set order when available): stars, licence, adapter, primitives, engines, packages, files added, gzip size, install command and links, plus summary stats.",
      inputSchema: {
        type: typeSchema,
        adapter: adapterSchema.optional(),
        limit: z.number().int().min(1).max(25).default(12),
      },
      annotations: { title: "Compare components", ...READ_ONLY, openWorldHint: false },
    },
    guard(async (args) => {
      const type = typeSlug(args.type);
      if (!type) return fail("type must be a component type slug, e.g. `date-picker`.");
      let record = await catalog.compare(type, { adapter: args.adapter, limit: args.limit });
      let resolvedFrom: string | undefined;
      if (!record && catalog.configured) {
        for (const candidate of TYPE_ALIASES[type] ?? []) {
          const hit = await catalog.compare(candidate, {
            adapter: args.adapter,
            limit: args.limit,
          });
          if (hit) {
            record = hit;
            resolvedFrom = type;
            break;
          }
        }
      }
      if (!record) {
        if (!catalog.configured)
          return ok(`No comparison for \`${type}\`.`, { type, components: [] }, catalog);
        const suggestions = await catalog.searchComponents({
          query: type.replace(/-/g, " "),
          adapter: args.adapter,
          limit: 5,
        });
        if (suggestions.length) {
          const types = [...new Set(suggestions.map((s) => `\`${s.componentType}\``))].join(", ");
          const ids = suggestions.map((s) => `\`${s.id}\` (${s.componentType})`).join(", ");
          return fail(
            `No component type \`${type}\` on Kesai. Closest matches: ${ids}. Try compare_components with type ${types}, use search_components, or read the kesai://types resource.`,
          );
        }
        return fail(
          `No component type \`${type}\` on Kesai. Read the kesai://types resource or use search_components to find valid types.`,
        );
      }
      const baseData = compareData(record, site);
      const data = resolvedFrom ? { ...baseData, resolvedFrom } : baseData;
      const md = [
        `**${data.label}**${resolvedFrom ? ` (resolved from \`${resolvedFrom}\`)` : ""} — ${data.summary.count} components from ${data.summary.libraries} libraries (${data.kesaiUrl})`,
        data.summary.lightest
          ? `Lightest: ${data.summary.lightest.library} (${kb(data.summary.lightest.sizeKB)}).`
          : null,
        data.summary.mostCommonPrimitive
          ? `Most common primitive: ${data.summary.mostCommonPrimitive.name} (${data.summary.mostCommonPrimitive.count}).`
          : null,
        "",
        "| Library | Size | Primitives | Licence | Install | Preview |",
        "| --- | --- | --- | --- | --- | --- |",
        ...data.components.map(
          (r) =>
            `| ${r.library} (\`${r.id}\`) | ${kb(r.sizeKB)} | ${r.primitives.join(", ") || "—"} | ${r.licence} | ${r.installCmd ? `\`${r.installCmd}\`` : "—"} | ${formatImageLinks(r) || "—"} |`,
        ),
        "",
        "Next: fetch your pick with `get_component_source`, then verify the rendered screen with `check_design`.",
      ]
        .filter((l) => l !== null)
        .join("\n");
      return ok(md, data, catalog);
    }),
  );

  // 3. get_component_source -------------------------------------------------------------------
  server.registerTool(
    "get_component_source",
    {
      title: "Get component source",
      description:
        "Component metadata, measured facts, install command, canonical Kesai URL, React 19 lint hints, file manifest, and source files (bundled under a credit header by default). Automatically slices large bundles over `maxChars`; pass `file`, `files`, or `summaryOnly: true` for targeted reads.",
      inputSchema: {
        id: componentIdSchema,
        includeCredit: z
          .boolean()
          .default(true)
          .describe("Include the author/licence credit header (recommended)."),
        format: z
          .enum(["bundled", "files", "both"])
          .default("bundled")
          .describe(
            "Payload shape for source code: `bundled` (single string, fewest tokens), `files` (per-file array), or `both`.",
          ),
        file: z
          .string()
          .min(1)
          .max(300)
          .optional()
          .describe("Fetch a single file path (exact, suffix, or basename match)."),
        files: z
          .array(z.string().min(1).max(300))
          .min(1)
          .max(20)
          .optional()
          .describe("Fetch specific file paths from the component bundle."),
        summaryOnly: z
          .boolean()
          .default(false)
          .describe(
            "Return metadata, filesManifest, totalChars, and React 19 lint hints without source code.",
          ),
        maxChars: z
          .number()
          .int()
          .min(2000)
          .max(120_000)
          .default(24_000)
          .describe(
            "Max total source characters to return inline when no `file`/`files` filter is given.",
          ),
      },
      annotations: { title: "Get component source", ...READ_ONLY, openWorldHint: false },
    },
    guard(async (args) => {
      const id = args.id.trim();
      if (!parseComponentId(id))
        return fail("id must look like `<lib>/<item>`, e.g. `shadcn/button`.");
      const c = await catalog.getComponent(id);
      if (!c) {
        if (!catalog.configured) return ok(`Component \`${id}\` not found.`, { id }, catalog);
        return fail(await unknownComponentMessage(catalog, id));
      }
      const meta = componentResourceData(c, site);
      const source = await fetchSourceFiles(site.previewOrigin, c.sourceFile, {
        fetch: deps.fetch,
      });
      const credit: CreditInfo = {
        library: c.library,
        author: c.author,
        licence: c.licence,
        source: c.homepage,
        item: c.title,
      };
      const lang = c.adapter === "html" ? "html" : "js";
      if (!source.ok) {
        const md = [
          `**${c.title}** — ${c.library} (${meta.kesaiUrl})`,
          c.installCmd ? `Install: \`${c.installCmd}\`` : null,
          `Source not available: ${source.reason}${c.installCmd ? " Use the install command instead." : ""}`,
        ]
          .filter(Boolean)
          .join("\n");
        return ok(md, { ...meta, source: null, sourceNote: source.reason }, catalog);
      }

      const analysis = analyzeComponentSource(source.files);
      const lintLine = analysis.lintClean
        ? "Lint: clean"
        : `Lint: ${analysis.lintNotes.join("; ")}`;

      if (args.summaryOnly) {
        const md = [
          `**${c.title}** — ${c.library} · ${kb(c.sizeKB)} · ${c.licence} (${meta.kesaiUrl})`,
          c.installCmd ? `Install: \`${c.installCmd}\`` : null,
          lintLine,
          `Files (${analysis.filesManifest.length}, ${analysis.totalChars} chars total):`,
          ...analysis.filesManifest.map(
            (f) => `- \`${f.path}\` (${f.lines} lines, ${f.bytes} B${f.isDemo ? ", demo" : ""})`,
          ),
          `Fetch specific files with \`get_component_source({ id: "${c.id}", file: "<path>" })\`.`,
        ]
          .filter((l) => l !== null)
          .join("\n");
        return {
          content: [{ type: "text", text: md }],
          structuredContent: {
            ...meta,
            source: {
              filesManifest: analysis.filesManifest,
              totalChars: analysis.totalChars,
              truncated: false,
              lintClean: analysis.lintClean,
              lintNotes: analysis.lintNotes,
              bundled: null,
            },
          },
        };
      }

      const requested = [...(args.file ? [args.file] : []), ...(args.files ?? [])];
      let selectedFiles: SourceFile[];
      let truncated = false;
      let omittedFiles: string[] = [];

      if (requested.length > 0) {
        selectedFiles = matchRequestedFiles(source.files, requested);
        if (!selectedFiles.length) {
          return fail(
            `No matching file for ${requested.map((r) => `"${r}"`).join(", ")} in \`${c.id}\`. Available files: ${source.files.map((f) => f.path).join(", ")}`,
          );
        }
      } else if (analysis.totalChars > args.maxChars) {
        truncated = true;
        const manifestByPath = new Map(analysis.filesManifest.map((m) => [m.path, m]));
        const prioritized = [
          ...source.files.filter((f) => !manifestByPath.get(f.path)?.isDemo),
          ...source.files.filter((f) => manifestByPath.get(f.path)?.isDemo),
        ];
        selectedFiles = [];
        let usedChars = 0;
        for (const f of prioritized) {
          if (usedChars + f.content.length <= args.maxChars) {
            selectedFiles.push(f);
            usedChars += f.content.length;
          }
        }
        if (selectedFiles.length === 0 && prioritized[0]) {
          selectedFiles = [truncateFileAtLineBoundary(prioritized[0], args.maxChars, c.id)];
        }
        const includedPaths = new Set(selectedFiles.map((f) => f.path));
        omittedFiles = source.files.filter((f) => !includedPaths.has(f.path)).map((f) => f.path);
      } else {
        selectedFiles = source.files;
      }

      const bundled = args.includeCredit
        ? bundleSource(credit, selectedFiles, site.siteName, lang)
        : null;
      const fence = lang === "html" ? "html" : "tsx";
      const body =
        bundled ?? selectedFiles.map((f) => `// ${f.path}\n${f.content.trim()}\n`).join("\n");
      const truncationNote = truncated
        ? omittedFiles.length
          ? `Truncated to fit ${args.maxChars} chars (${analysis.totalChars} chars total). Omitted: ${omittedFiles.map((p) => `\`${p}\``).join(", ")}. Fetch any omitted file with \`get_component_source({ id: "${c.id}", file: "<path>" })\`.`
          : `Truncated to fit ${args.maxChars} chars (${analysis.totalChars} chars total). Fetch full file with \`get_component_source({ id: "${c.id}", file: "${selectedFiles[0]?.path ?? ""}" })\`.`
        : null;
      const md = [
        `**${c.title}** — ${c.library} · ${kb(c.sizeKB)} · ${c.licence} (${meta.kesaiUrl})`,
        c.installCmd ? `Install: \`${c.installCmd}\`` : null,
        lintLine,
        `Files: ${selectedFiles.map((f) => f.path).join(", ")}`,
        truncationNote,
        "",
        `\`\`\`${fence}`,
        body.trimEnd(),
        "```",
        "",
        "Next: once wired into your page, run the audit runner and call `check_design` to verify contrast, hierarchy, and layout before finishing.",
      ]
        .filter((l) => l !== null)
        .join("\n");

      const commonSource = {
        filesManifest: analysis.filesManifest,
        totalChars: analysis.totalChars,
        truncated,
        ...(omittedFiles.length ? { omittedFiles } : {}),
        lintClean: analysis.lintClean,
        lintNotes: analysis.lintNotes,
      };
      const sourcePayload =
        args.format === "both"
          ? { ...commonSource, files: selectedFiles, bundled, creditIncluded: args.includeCredit }
          : args.format === "files" || !bundled
            ? {
                ...commonSource,
                files: selectedFiles,
                bundled: null,
                creditIncluded: args.includeCredit,
              }
            : {
                ...commonSource,
                filePaths: selectedFiles.map((f) => f.path),
                bundled,
                creditIncluded: args.includeCredit,
              };
      return {
        content: [{ type: "text", text: md }],
        structuredContent: {
          ...meta,
          source: sourcePayload,
        },
      };
    }),
  );

  // 4. list_libraries -------------------------------------------------------------------------
  server.registerTool(
    "list_libraries",
    {
      title: "List libraries",
      description:
        "Indexed UI component libraries with adapter, framework, licence, stars, item/preview counts and Kesai links. Featured and highest-ranked first.",
      inputSchema: {
        query: z.string().min(1).max(120).optional().describe("Match name, slug or description."),
        adapter: adapterSchema.optional(),
        framework: z.string().min(1).max(40).optional().describe("e.g. `react`, `vue`, `svelte`."),
        licenceClass: licenceClassSchema.optional(),
        featuredOnly: z.boolean().optional(),
        hasPreviews: z
          .boolean()
          .optional()
          .describe("Only return libraries that have live, measured previews."),
        limit: z.number().int().min(1).max(50).default(20),
      },
      annotations: { title: "List libraries", ...READ_ONLY, openWorldHint: false },
    },
    guard(async (args) => {
      const libs = await catalog.listLibraries({
        query: args.query?.trim() || undefined,
        adapter: args.adapter,
        framework: args.framework?.trim() || undefined,
        licenceClass: args.licenceClass,
        featuredOnly: args.featuredOnly,
        hasPreviews: args.hasPreviews,
        limit: args.limit,
      });
      const views = libs.map((l) => libraryView(l, site));
      const md = [
        `${views.length} librar${views.length === 1 ? "y" : "ies"}.`,
        ...views.map(
          (l) =>
            `- **${l.name}** (\`${l.slug}\`) · ${l.adapter}${l.framework ? ` · ${l.framework}` : ""} · ${l.licence}${l.stars !== null ? ` · ★${l.stars}` : ""} · ${l.previewCount} previews · ${l.kesaiUrl}`,
        ),
        "",
        "Next: search components with `search_components` or start a screen with `get_design_playbook` → `check_design`.",
      ].join("\n");
      return ok(md, { libraries: views }, catalog);
    }),
  );

  // 5. get_library ----------------------------------------------------------------------------
  server.registerTool(
    "get_library",
    {
      title: "Get library",
      description:
        "One library's metadata and its live, measured previews (optionally filtered by component type).",
      inputSchema: {
        slug: slugSchema.describe("Library slug, e.g. `shadcn`."),
        type: typeSchema.optional(),
        limit: z.number().int().min(1).max(50).default(25),
      },
      annotations: { title: "Get library", ...READ_ONLY, openWorldHint: false },
    },
    guard(async (args) => {
      const detail = await catalog.getLibrary(args.slug, {
        type: args.type ? typeSlug(args.type) : undefined,
        limit: args.limit,
      });
      if (!detail) {
        if (!catalog.configured)
          return ok(`Library \`${args.slug}\` not found.`, { slug: args.slug }, catalog);
        return fail(await unknownLibraryMessage(catalog, args.slug));
      }
      const library = {
        ...libraryView(detail.library, site),
        description: detail.library.description,
        repo: detail.library.repo,
        author: detail.library.author,
        archived: detail.library.archived,
      };
      const { withoutPreview = 0 } = detail;
      const items = detail.previews.map((p) => {
        const v = componentView(p, site);
        return {
          id: v.id,
          title: v.title,
          componentType: v.componentType,
          sizeKB: v.sizeKB,
          installCmd: v.installCmd,
          previewUrl: v.previewUrl,
          ...(v.imageLight ? { imageLight: v.imageLight } : {}),
          ...(v.imageDark ? { imageDark: v.imageDark } : {}),
          kesaiUrl: v.kesaiUrl,
        };
      });
      const md = [
        `**${library.name}** (\`${library.slug}\`) · ${library.adapter} · ${library.licence} · ${library.kesaiUrl}`,
        library.description ?? null,
        library.previewCount
          ? `${items.length} of ${library.previewCount} previews:`
          : "No previews to show yet.",
        ...items.map((i) => {
          const imgs = formatImageLinks(i);
          return `- ${i.title} (\`${i.id}\`) · ${i.componentType} · ${kb(i.sizeKB)}${imgs ? ` · ${imgs}` : ""}`;
        }),
        withoutPreview
          ? `${withoutPreview} ${library.previewCount ? "more " : ""}component${withoutPreview === 1 ? " installs but has no picture that shows it" : "s install but have no picture that shows them"}: \`search_components\` finds ${withoutPreview === 1 ? "it" : "them"} by name.`
          : null,
      ]
        .filter((l) => l !== null)
        .join("\n");
      return ok(
        md,
        { library, previews: items, ...(withoutPreview ? { withoutPreview } : {}) },
        catalog,
      );
    }),
  );

  // 6. get_shortlist --------------------------------------------------------------------------
  server.registerTool(
    "get_shortlist",
    {
      title: "Get public shortlist",
      description:
        "A public Kesai shortlist by slug: its title, canonical URL and ordered components. Private shortlists are never returned.",
      inputSchema: { slug: slugSchema.describe("Public shortlist slug.") },
      annotations: { title: "Get public shortlist", ...READ_ONLY, openWorldHint: false },
    },
    guard(async (args) => {
      const list = await catalog.getPublicShortlist(args.slug);
      if (!list) {
        if (!catalog.configured)
          return ok(`Shortlist \`${args.slug}\` not found.`, { slug: args.slug }, catalog);
        return fail(`Shortlist \`${args.slug}\` not found or not public.`);
      }
      const components = list.entries.map((e, i) => {
        const v = componentView(e, site);
        return {
          position: i + 1,
          id: v.id,
          title: v.title,
          library: v.library,
          componentType: v.componentType,
          licence: v.licence,
          sizeKB: v.sizeKB,
          installCmd: v.installCmd,
          previewUrl: v.previewUrl,
          ...(v.imageLight ? { imageLight: v.imageLight } : {}),
          ...(v.imageDark ? { imageDark: v.imageDark } : {}),
          kesaiUrl: v.kesaiUrl,
        };
      });
      const url = urls.shortlist(list.slug);
      const md = [
        `**${list.title}** — ${components.length} components (${url})`,
        ...components.map((c) => {
          const imgs = formatImageLinks(c);
          return `${c.position}. ${c.title} — ${c.library} (\`${c.id}\`) · ${c.licence}${c.installCmd ? ` · \`${c.installCmd}\`` : ""}${imgs ? ` · ${imgs}` : ""}`;
        }),
      ].join("\n");
      return ok(md, { slug: list.slug, title: list.title, url, components }, catalog);
    }),
  );

  // 7–8. get_site, find_components_like ----------------------------------------------------
  registerSiteTools(server, { sites: deps.sites ?? emptySites, catalog, site });
  registerReferences(server, {
    sites: deps.sites ?? emptySites,
    catalog,
    site,
    ...(deps.fetch ? { fetch: deps.fetch as typeof fetch } : {}),
  });
  registerSectionTools(server, {
    site,
    recentLooks: deps.recentLooks,
    ...(deps.fetch ? { fetch: deps.fetch as typeof fetch } : {}),
  });

  // Resources ---------------------------------------------------------------------------------
  const json = (uri: string, data: unknown) => ({
    contents: [{ uri, mimeType: "application/json", text: JSON.stringify(data) }],
  });
  const one = (v: string | string[] | undefined) => {
    const raw = Array.isArray(v) ? v.join("/") : (v ?? "");
    try {
      return decodeURIComponent(raw);
    } catch {
      return raw;
    }
  };
  const notFound = (uri: string) =>
    Object.assign(new Error(`Resource not found: ${uri}`), { code: -32002 });

  server.registerResource(
    "types",
    "kesai://types",
    {
      title: "Component types",
      description: "Every component type with preview/library counts and compare availability.",
      mimeType: "application/json",
    },
    async (uri) => {
      const types = await catalog.listTypes();
      return json(uri.href, {
        dbConfigured: catalog.configured,
        types: types.map((t) => ({
          ...t,
          compareResource: `kesai://compare/${encodeURIComponent(t.type)}`,
          kesaiUrl: urls.compare(t.type),
        })),
      });
    },
  );

  server.registerResource(
    "compare",
    new ResourceTemplate("kesai://compare/{type}", {
      list: async () => {
        const types = await catalog.listTypes();
        return {
          resources: types
            .filter((t) => t.hasCompareSet)
            .map((t) => ({
              uri: `kesai://compare/${encodeURIComponent(t.type)}`,
              name: `Compare ${t.label}`,
              mimeType: "application/json",
            })),
        };
      },
    }),
    {
      title: "Component comparison",
      description: "Structured comparison JSON for one component type.",
      mimeType: "application/json",
    },
    async (uri, vars) => {
      const type = typeSlug(one(vars.type));
      const record = type ? await catalog.compare(type, { limit: 25 }) : null;
      if (!record) throw notFound(uri.href);
      return json(uri.href, compareData(record, site));
    },
  );

  server.registerResource(
    "component",
    new ResourceTemplate("kesai://component/{lib}/{item}", { list: undefined }),
    {
      title: "Component",
      description: "Metadata, measured facts, install command and links for one component.",
      mimeType: "application/json",
    },
    async (uri, vars) => {
      const id = `${one(vars.lib)}/${one(vars.item)}`;
      const c = parseComponentId(id) ? await catalog.getComponent(id) : null;
      if (!c) throw notFound(uri.href);
      return json(uri.href, componentResourceData(c, site));
    },
  );

  // Prompt ------------------------------------------------------------------------------------
  server.registerPrompt(
    "pick_component",
    {
      title: "Pick a component",
      description:
        "Agent workflow: compare a component type on Kesai, filter by constraints, recommend the top 2 and fetch the chosen source.",
      argsSchema: {
        componentType: z.string().min(1).max(64).describe("e.g. `date-picker`"),
        requirements: z.string().max(500).optional().describe("Free-text needs (a11y, styling…)."),
        maxSizeKb: z.string().max(10).optional().describe("Max gzip size in KB."),
        primitive: z.string().max(60).optional().describe("Preferred primitive, e.g. `Radix`."),
      },
    },
    (args) => {
      const type = typeSlug(args.componentType) || args.componentType;
      const constraints = [
        args.maxSizeKb ? `- gzip size ≤ ${args.maxSizeKb} KB` : null,
        args.primitive ? `- built on ${args.primitive}` : null,
        args.requirements ? `- requirements: ${args.requirements}` : null,
      ].filter(Boolean);
      const text = [
        `Pick the best ${midSentence(typeLabel(type))} (\`${type}\`) for this project using Kesai.`,
        "",
        "Constraints:",
        ...(constraints.length ? constraints : ["- none beyond fitting the existing stack"]),
        "",
        "Steps:",
        `1. Call \`compare_components\` with \`{ "type": "${type}" }\`.`,
        "2. Drop candidates that break a constraint (size, primitive, licence, framework).",
        "3. Recommend the top 2 with concrete trade-offs (size, primitives, deps, licence) and each one's kesaiUrl.",
        "4. For the chosen pick, call `get_component_source` with its `id` and keep the credit header.",
      ].join("\n");
      return {
        description: `Pick ${withArticle(midSentence(typeLabel(type)))} on Kesai`,
        messages: [{ role: "user", content: { type: "text", text } }],
      };
    },
  );

  // Design workflow: get_design_playbook, check_design, design_ui (design/tools.ts) -----------
  registerDesignTools(server, {
    auditUrl: deps.auditUrl,
    runnerUrl: deps.runnerUrl,
    uploadUrl: deps.uploadUrl,
    sites: deps.sites ?? emptySites,
    siteUrl: site.siteUrl,
    designState: deps.designState,
    authConfigured: deps.authConfigured,
    principalId: deps.principalId,
  });

  // Agent feedback & bottleneck reporting (feedback.ts) ---------------------------------------
  registerFeedbackTools(server, {
    feedback: deps.feedback,
    authConfigured: deps.authConfigured,
    principalId: deps.principalId,
    clientId: deps.clientId,
    userAgent: deps.userAgent,
    onFeedback: deps.onFeedback,
  });
  registerTeardownTools(server, {
    sites: deps.sites ?? emptySites,
    catalog,
    site,
    ...(deps.fetch ? { fetch: deps.fetch as typeof fetch } : {}),
  });

  return server;
}
