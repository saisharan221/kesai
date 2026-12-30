// Design workflow on MCP: get_design_playbook, check_design, the design_ui prompt and two
// resources. Registered from server.ts with one call so it stays independent of other tool
// modules. Stateless: check_design only reads find_references records to resolve the references
// the agent names, so it can compare the rendered page with their measured specs.

import {
  AGGRESSIVENESS_LEVELS,
  type Aggressiveness,
  MODES,
  PATTERN_GUIDES,
  PATTERNS,
  type Pattern,
  PLAYBOOK_VERSION,
} from "@cc/core/design-playbook";
import {
  getProductScreen,
  PRODUCT_SCREENS,
  productScreenPatternFor,
} from "@cc/core/product-screens";
import { getSection, SECTIONS as LANDING_SECTIONS } from "@cc/core/sections";
import { resolvePattern, type ScreenPattern } from "@cc/core/sites";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";
import type { ReferenceRecord, SitesProvider } from "../sites.ts";
import { AUDIT_PATH, AUDIT_SCRIPT, AUDIT_VERSION } from "./audit.ts";
import {
  type CheckInput,
  checkDesign,
  parseAudit,
  type ResolvedRef,
  renderCheckResult,
  type Specs,
} from "./checks.ts";
import { renderPlaybook, SECTIONS } from "./render.ts";
import {
  AUDIT_ID_RE,
  type DesignSessionState,
  type DesignStateProvider,
  MAX_AUDITS_PER_CHECK,
  MAX_AUDITS_PER_UPLOAD,
  MAX_EXCEPTIONS,
  type MintUploadTokenResult,
  mergeSessionState,
  SESSION_ID_RE,
  safeErrorTag,
  stripUrlQueryAndFragment,
} from "./state.ts";

export const DESIGN_TOOL_NAMES = ["get_design_playbook", "check_design"] as const;
export const DESIGN_PROMPT_NAMES = ["design_ui"] as const;
export const DESIGN_RESOURCE_URIS = ["kesai://design/playbook", "kesai://design/audit.js"] as const;

export const DEFAULT_AUDIT_URL = `https://mcp.kesai.dev${AUDIT_PATH}`;
export const DEFAULT_RUNNER_URL = "https://mcp.kesai.dev/design/run.mjs";
export const DEFAULT_UPLOAD_URL = "https://mcp.kesai.dev/design/audits";

/** Connect-time instruction line for UI work (covers find_references too). */
export const DESIGN_INSTRUCTIONS =
  'Before building or redesigning UI (a screen, page or layout), call get_design_playbook with its pattern and `aggressiveness` (`subtle` | `bold` [default] | `overhaul` — default to `bold` so redesigns make unmistakable structural de-slop upgrades, not timid CSS tweaks). Follow every step: audit Before on existing UIs, find_references for shipped screens, commit to bold specs + real components, render every state, and run check_design until both failures and non-excepted warnings are resolved. If the user names a style direction ("sharp, dense, technical", "soft, very rounded, calm"), pass it as `direction`.';

/**
 * Resolve a curated landing-section slug from a `references` entry: accepts `<slug>`,
 * `sections/<slug>`, `<site>/<slug>` (as returned by `find_references`), or a `/sections/<slug>` URL.
 */
export function sectionSlugOf(raw: string): string | null {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\/[^/]+/, "")
    .replace(/[?#].*$/, "")
    .replace(/^\/+|\/+$/g, "");
  if (!cleaned) return null;
  if (getSection(cleaned)) return cleaned;
  const parts = cleaned.split(/[/:\s]+/).filter(Boolean);
  const tail = parts[parts.length - 1];
  return tail && getSection(tail) ? tail : null;
}

/**
 * Resolve a curated product-screen slug from a `references` entry: accepts `<slug>`,
 * `screens/<slug>`, `<product>/<slug>`, or a `/screens/<slug>` URL.
 */
export function productScreenSlugOf(raw: string): string | null {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\/[^/]+/, "")
    .replace(/[?#].*$/, "")
    .replace(/^\/+|\/+$/g, "");
  if (!cleaned) return null;
  if (getProductScreen(cleaned)) return cleaned;
  const parts = cleaned.split(/[/:\s]+/).filter(Boolean);
  const tail = parts[parts.length - 1];
  return tail && getProductScreen(tail) ? tail : null;
}

/** Find the find_references, curated product screen, or curated section records an agent named. */
export async function resolveReferences(
  provider: SitesProvider | undefined,
  names: readonly string[],
  siteUrl: string,
  pattern?: string,
  preloadedAll?: readonly ReferenceRecord[],
): Promise<{
  resolved: ResolvedRef[];
  unknown: string[];
  exactPatternCount?: number;
  totalRefCount?: number;
}> {
  if (!names.length) {
    return { resolved: [], unknown: [] };
  }
  const hasDb = Boolean(preloadedAll || provider?.configured);
  const all: readonly ReferenceRecord[] =
    preloadedAll ?? (provider?.configured ? await provider.listReferences() : []);
  const resolvedPat = pattern ? resolvePattern(pattern) : null;
  const curatedPat = resolvedPat ? productScreenPatternFor(resolvedPat) : null;
  const curatedPatternCount = !hasDb
    ? 0
    : resolvedPat === "landing"
      ? LANDING_SECTIONS.length
      : curatedPat
        ? PRODUCT_SCREENS.filter((s) => s.pattern === curatedPat).length
        : 0;
  const dbPatternCount =
    hasDb && resolvedPat ? all.filter((r) => r.screen.patterns.includes(resolvedPat)).length : 0;
  const exactPatternCount = hasDb && pattern ? dbPatternCount + curatedPatternCount : undefined;
  const resolved: ResolvedRef[] = [];
  const unknown: string[] = [];
  const base = siteUrl.replace(/\/+$/, "");
  for (const raw of names) {
    const key = raw
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\/[^/]+\/sites\//, "");
    const [siteKey, screenKey] = key.split(/[/\s:]+/);
    const hit =
      all.find((r) => r.site.slug === siteKey && r.screen.slug === screenKey) ??
      (screenKey ? undefined : all.find((r) => r.site.slug === siteKey)) ??
      all.find((r) => `${r.site.name} ${r.screen.title}`.toLowerCase() === key);
    if (hit) {
      const s = hit.screen.specs;
      const specs: Specs | null = s
        ? {
            typeSizes: s.typeSizes,
            spacing: s.spacing,
            radius: s.radius,
            accentCount: s.accentCount,
            fontFamilies: s.fonts,
            density: hit.screen.density ?? undefined,
          }
        : null;
      resolved.push({
        id: `${hit.site.slug}/${hit.screen.slug}`,
        name: `${hit.site.name} ${hit.screen.title}`,
        url: `${base}/sites/${encodeURIComponent(hit.site.slug)}`,
        specs,
      });
      continue;
    }
    const screenSlug = productScreenSlugOf(raw);
    const prodScreen = screenSlug ? getProductScreen(screenSlug) : undefined;
    if (prodScreen) {
      if (!resolved.some((r) => r.id === `screens/${prodScreen.slug}`)) {
        resolved.push({
          id: `screens/${prodScreen.slug}`,
          name: `${prodScreen.product.name} ${prodScreen.name}`,
          url: `${base}/screens/${encodeURIComponent(prodScreen.slug)}`,
          specs: { density: prodScreen.density },
        });
      }
      continue;
    }
    const secSlug = sectionSlugOf(raw);
    const sec = secSlug ? getSection(secSlug) : undefined;
    if (sec) {
      if (!resolved.some((r) => r.id === `sections/${sec.slug}`)) {
        resolved.push({
          id: `sections/${sec.slug}`,
          name: `${sec.site.name} ${sec.name}`,
          url: `${base}/sections/${encodeURIComponent(sec.slug)}`,
          specs: null,
        });
      }
      continue;
    }
    if (hasDb) {
      unknown.push(raw);
    }
  }
  return {
    resolved,
    unknown,
    ...(exactPatternCount !== undefined ? { exactPatternCount } : {}),
    ...(hasDb
      ? { totalRefCount: all.length + PRODUCT_SCREENS.length + LANDING_SECTIONS.length }
      : {}),
  };
}

const SCREEN_TO_PLAYBOOK_PATTERN: Record<ScreenPattern, Pattern> = {
  dashboard: "dashboard",
  analytics: "dashboard",
  table: "table",
  detail: "detail",
  settings: "settings",
  search: "search",
  editor: "detail",
  calendar: "dashboard",
  docs: "docs",
  form: "onboarding",
  auth: "auth",
  pricing: "pricing",
  landing: "landing",
  "empty-state": "empty-state",
  chat: "chat",
  feed: "table",
  gallery: "table",
  navigation: "settings",
};

function resolvePlaybookPattern(input: string): Pattern | null {
  const normalized = input
    .trim()
    .toLowerCase()
    .replace(/[_\s]+/g, "-");
  if ((PATTERNS as readonly string[]).includes(normalized)) return normalized as Pattern;
  const screen = resolvePattern(input);
  return screen ? SCREEN_TO_PLAYBOOK_PATTERN[screen] : null;
}

const UNKNOWN_PATTERN_HINT = `Expected one of: ${PATTERNS.join(", ")} (also accepts find_references patterns/aliases like analytics, form, list, homepage, login).`;

const patternSchema = z
  .string()
  .min(1)
  .max(60)
  .describe(
    `Screen pattern: ${PATTERNS.join(", ")} (also accepts find_references patterns/aliases like analytics, form, list, homepage, login).`,
  );
const aggressivenessSchema = z
  .enum(AGGRESSIVENESS_LEVELS)
  .describe(
    "How aggressively to refactor/de-slop the UI: `subtle` (surgical polish keeping layout), `bold` (default — structural de-slop across hierarchy, scale, surfaces & components), `overhaul` (first-principles redesign replacing layout, tokens & components wholesale).",
  );
const modeSchema = z
  .enum(MODES)
  .describe(
    "`platform` = in-product UI people work in; `website` = pages that explain and convince.",
  );

const dialsSchema = z
  .object({
    density: z.enum(["dense", "balanced", "airy"]).optional(),
    expression: z.enum(["quiet", "balanced", "expressive"]).optional(),
    theme: z.enum(["light", "dark", "both"]).optional(),
    shape: z.enum(["sharp", "soft", "middle", "round"]).optional(),
  })
  .describe("Style dials you set from the brief.");

const characterSchema = z
  .object({
    decision: z
      .string()
      .min(8)
      .max(300)
      .describe("The one distinctive decision for this screen, from the domain or a reference."),
    reason: z.string().max(300).optional(),
    hero: z
      .string()
      .max(80)
      .optional()
      .describe(
        "Text of the figure that should be the largest type, if the decision is about scale.",
      ),
    accent: z
      .string()
      .regex(/^#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/)
      .optional()
      .describe("#rrggbb (or #rgb) the decision relies on, if it is about colour."),
  })
  .describe("The Character step: one distinctive decision, checked for being visible.");

const shapeSchema = z
  .object({
    style: z
      .enum(["sharp", "middle", "soft", "round"])
      .describe(
        "The one shape style for every control and container: sharp (0–2px), middle/soft (a crisp, visibly rounded middle), round (pill actions, soft ≥12px containers).",
      ),
    radii: z
      .array(z.number().nonnegative().max(99999))
      .max(8)
      .optional()
      .describe(
        "The radii the style uses (px, including pill values like 999/9999), largest first, e.g. outer and nested.",
      ),
    controlRadii: z
      .array(z.number().nonnegative().max(99999))
      .max(8)
      .optional()
      .describe(
        "Optional per-role radii (px) for controls (buttons, inputs, tabs), e.g. [10] or [9999] for pills paired with containerRadii: [16].",
      ),
    containerRadii: z
      .array(z.number().nonnegative().max(99999))
      .max(8)
      .optional()
      .describe(
        "Optional per-role radii (px) for containers (cards, panels, dialogs), e.g. [16] paired with controlRadii: [10].",
      ),
    from: z
      .string()
      .max(160)
      .optional()
      .describe(
        "Where the style comes from: a reference (`site/screen`), the user's direction or a product trait. Not density.",
      ),
    reason: z.string().max(300).optional(),
  })
  .describe("The Shape step: one shape style, applied throughout, never mixed.");

const compositionSchema = z
  .array(
    z.object({
      decision: z
        .string()
        .min(8)
        .max(240)
        .describe(
          "Where something sits or what leads, e.g. `Reassign sits on the overloaded agent's row`.",
        ),
      from: z.string().max(160).optional().describe("The reference it comes from (`site/screen`)."),
    }),
  )
  .max(4)
  .describe("The Composition step: 2–3 placement decisions, each from a reference.");

const protectedBrandSchema = z
  .object({
    palette: z
      .union([z.array(z.string().min(1).max(40)).max(6), z.string().min(1).max(240)])
      .optional()
      .describe(
        'Brand colors to preserve, e.g. ["#0f172a", "#f97316"] (or a comma-separated string).',
      ),
    imagery: z.string().min(1).max(200).optional(),
    radius: z
      .union([
        z.array(z.number().nonnegative().max(99999)).max(8),
        z.number().nonnegative().max(99999),
        z.string().min(1).max(160),
      ])
      .optional()
      .describe(
        "Brand corner radii in px, e.g. [8, 16] (also accepts a single number or string like '8px / 16px').",
      ),
    surface: z.string().min(1).max(200).optional(),
    reason: z.string().min(1).max(300).optional(),
  })
  .describe(
    "Existing brand tokens to preserve during bold/overhaul redesigns so real palette, imagery, warmth, or radius are not stripped.",
  );

type RawProtectedBrand = z.infer<typeof protectedBrandSchema>;

function normalizeProtectedBrand(raw: RawProtectedBrand): NonNullable<Specs["protectedBrand"]> {
  const { palette: rawPalette, radius: rawRadius, ...rest } = raw;
  let palette: string[] | undefined;
  if (Array.isArray(rawPalette)) {
    palette = rawPalette;
  } else if (typeof rawPalette === "string") {
    const parts = rawPalette
      .split(/[,;|\n]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const [only] = parts;
    if (parts.length === 1 && only && only.length > 40) {
      const hexes = only.match(/#(?:[0-9a-fA-F]{6}|[0-9a-fA-F]{3})\b/g);
      palette = hexes?.length ? hexes.slice(0, 6) : [only.slice(0, 40)];
    } else {
      palette = parts.slice(0, 6).map((s) => s.slice(0, 40));
    }
    if (!palette.length) palette = undefined;
  }

  let radius: number[] | undefined;
  if (Array.isArray(rawRadius)) {
    radius = rawRadius;
  } else if (typeof rawRadius === "number") {
    radius = [rawRadius];
  } else if (typeof rawRadius === "string") {
    const nums = [...rawRadius.matchAll(/\d+(?:\.\d+)?/g)]
      .map((m) => Number(m[0]))
      .filter((n) => Number.isFinite(n) && n >= 0 && n <= 99999);
    const deduped = [...new Set(nums)].slice(0, 8);
    if (deduped.length) {
      radius = deduped;
    } else if (/\bpill\b/i.test(rawRadius)) {
      radius = [9999];
    }
  }

  return {
    ...rest,
    ...(palette ? { palette } : {}),
    ...(radius ? { radius } : {}),
  };
}

const specsSchema = z
  .object({
    character: characterSchema.optional(),
    shape: shapeSchema.optional(),
    composition: compositionSchema.optional(),
    protectedBrand: protectedBrandSchema.optional(),
    typeSizes: z.array(z.number().positive().max(200)).max(16).optional(),
    spacing: z.array(z.number().nonnegative().max(400)).max(24).optional(),
    radius: z.array(z.number().nonnegative().max(99999)).max(8).optional(),
    accentCount: z.number().int().min(0).max(6).optional(),
    fontFamilies: z.array(z.string().min(1).max(60)).max(3).optional(),
    fonts: z
      .array(z.string().min(1).max(60))
      .max(3)
      .optional()
      .describe("Same as fontFamilies (find_references spelling)."),
    density: z.enum(["dense", "balanced", "airy"]).optional(),
  })
  .describe(
    "`character`, `shape` and `composition` (always): your Character decision, shape style and placement decisions. Size values only if you changed them from your main reference: committed specs in px (find_references `specs` format); without them the first reference's measured specs are used.",
  );

const selfReportSchema = z
  .object({
    viewport: z.enum(["desktop", "tablet", "phone"]).optional(),
    theme: z.enum(["light", "dark"]).optional(),
    distinctFontSizes: z.number().int().min(0).max(40).optional(),
    smallestTextPx: z.number().positive().max(100).optional(),
    accentColors: z.number().int().min(0).max(20).optional(),
    nestedFrames: z.number().int().min(0).max(100).optional(),
    dotSeparators: z.number().int().min(0).max(500).optional(),
    accentStripes: z.number().int().min(0).max(100).optional(),
    iconTiles: z.number().int().min(0).max(100).optional(),
    sameSizeCardRows: z.number().int().min(0).max(20).optional(),
    eyebrows: z.number().int().min(0).max(100).optional(),
    gradients: z.enum(["none", "subtle", "purple", "text"]).optional(),
    glows: z.number().int().min(0).max(100).optional(),
    maxButtonWords: z.number().int().min(0).max(40).optional(),
    numericTabular: z.boolean().optional(),
    primaryActionVisible: z.boolean().optional(),
    contrastFails: z.number().int().min(0).max(1000).optional(),
    overlaps: z
      .number()
      .int()
      .min(0)
      .max(100)
      .optional()
      .describe("Text or cards covered by / colliding with another element."),
    clippedText: z
      .number()
      .int()
      .min(0)
      .max(100)
      .optional()
      .describe("Text cut off by its container, or tables scrolling with no visible cue."),
  })
  .describe(
    "Only when no browser can run the audit: what you counted from screenshots/code. Scored at lower confidence.",
  );

function result(text: string, data: Record<string, unknown>): CallToolResult {
  return {
    content: [
      { type: "text", text },
      { type: "text", text: JSON.stringify(data) },
    ],
    structuredContent: data,
  };
}

export interface RegisterDesignDeps {
  auditUrl?: string;
  runnerUrl?: string;
  uploadUrl?: string;
  sites?: SitesProvider;
  siteUrl?: string;
  designState?: DesignStateProvider;
  authConfigured?: boolean;
  principalId?: string;
}

async function tryMintUploadToken(
  stateProvider: DesignStateProvider | undefined,
  principalId: string | undefined,
): Promise<MintUploadTokenResult | null> {
  if (!stateProvider?.configured || !principalId?.trim()) return null;
  try {
    const minted = await stateProvider.mintUploadToken(principalId);
    if (minted && typeof minted.token === "string" && minted.token) {
      return minted;
    }
  } catch (err) {
    console.error("[mcp] design upload token mint failed", safeErrorTag(err));
  }
  return null;
}

function normalizeStates(
  raw: string[] | Record<string, string | boolean> | undefined,
): string[] | undefined {
  if (raw === undefined) return undefined;
  if (Array.isArray(raw)) return raw;
  const out: string[] = [];
  for (const [k, v] of Object.entries(raw)) {
    const key = k.trim();
    if (!key || v === false) continue;
    if (v === true) {
      out.push(key.slice(0, 120));
    } else {
      const val = v.trim();
      out.push((val ? `${key}: ${val}` : key).slice(0, 120));
    }
  }
  return out;
}

function extractSessionPatch(
  input: CheckInput & { specs?: Specs & { fonts?: string[] } },
): Partial<DesignSessionState> {
  const patch: Partial<DesignSessionState> = {};
  if (input.pattern !== undefined) patch.pattern = input.pattern;
  if (input.mode !== undefined) patch.mode = input.mode;
  if (input.aggressiveness !== undefined) patch.aggressiveness = input.aggressiveness;
  if (input.dials !== undefined) patch.dials = input.dials;
  if (input.specs !== undefined) patch.specs = input.specs;
  if (input.primaryAction !== undefined) patch.primaryAction = input.primaryAction;
  if (input.references !== undefined) patch.references = input.references;
  if (input.states !== undefined) patch.states = input.states;
  if (input.screens !== undefined) patch.screens = input.screens;
  if (input.decisions !== undefined) patch.decisions = input.decisions;
  if (input.exceptions !== undefined) patch.exceptions = input.exceptions;
  if (input.approvedBy !== undefined) patch.approvedBy = input.approvedBy;
  return patch;
}

export function registerDesignTools(server: McpServer, deps: RegisterDesignDeps = {}): void {
  const auditUrl = deps.auditUrl ?? DEFAULT_AUDIT_URL;
  const runnerUrl = deps.runnerUrl ?? DEFAULT_RUNNER_URL;
  const uploadUrl = deps.uploadUrl ?? DEFAULT_UPLOAD_URL;
  const siteUrl = deps.siteUrl ?? "https://kesai.dev";

  server.registerTool(
    "get_design_playbook",
    {
      title: "Get design playbook",
      description:
        "Kesai's anti-slop UI workflow. Call before building or redesigning UI. Supports `aggressiveness` (`subtle` | `bold` [default] | `overhaul`) so you match how bold the structural refactor should be. Default returns the step workflow, aggressiveness rules, style dials, pattern guidance and tells to avoid. `section` returns more: tells, patterns, checks, audit, calibration, full.",
      inputSchema: {
        pattern: patternSchema.optional(),
        mode: modeSchema.optional(),
        aggressiveness: aggressivenessSchema.default("bold"),
        section: z.enum(SECTIONS).default("start").describe("Which part to return."),
        direction: z
          .string()
          .max(120)
          .optional()
          .describe(
            "The user's style direction, if they gave one, e.g. `sharp, dense, technical`, `soft, very rounded, calm` or free text. Omit it to pick from the brief and references.",
          ),
      },
      annotations: {
        title: "Get design playbook",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: false,
        openWorldHint: false,
      },
    },
    async (args) => {
      const resolvedPattern =
        args.pattern !== undefined ? resolvePlaybookPattern(args.pattern) : undefined;
      if (resolvedPattern === null) {
        return {
          content: [
            {
              type: "text",
              text: `Unknown pattern "${args.pattern}". ${UNKNOWN_PATTERN_HINT}`,
            },
          ],
          isError: true,
        };
      }
      const shouldMintToken =
        args.section === "start" || args.section === "audit" || args.section === "full";
      const minted = shouldMintToken
        ? await tryMintUploadToken(deps.designState, deps.principalId)
        : null;
      const isAnonymousOnAuthedServer = Boolean(deps.authConfigured && !deps.principalId?.trim());
      const text = renderPlaybook({
        pattern: resolvedPattern,
        mode: args.mode,
        aggressiveness: args.aggressiveness,
        section: args.section,
        auditUrl,
        runnerUrl,
        uploadUrl,
        uploadToken: minted?.token,
        anonymousMode: isAnonymousOnAuthedServer,
        direction: args.direction,
      });
      return {
        content: [{ type: "text", text }],
        structuredContent: {
          version: PLAYBOOK_VERSION,
          section: args.section,
          pattern: resolvedPattern ?? null,
          mode: args.mode ?? (resolvedPattern ? PATTERN_GUIDES[resolvedPattern].refs.mode : null),
          aggressiveness: args.aggressiveness,
          auditUrl,
          runnerUrl,
          uploadUrl,
          ...(minted ? { uploadToken: minted.token, uploadTokenExpiresAt: minted.expiresAt } : {}),
          auditVersion: AUDIT_VERSION,
          direction: args.direction ?? null,
          // Include full Markdown inside structuredContent too, since clients like Claude Code
          // prefer structuredContent over content[0].text when both are returned.
          playbook: text,
        },
      };
    },
  );

  server.registerTool(
    "check_design",
    {
      title: "Check rendered design",
      description:
        "Scores a rendered UI for AI-slop tells, task priority, accessibility basics and drift from your committed specs. Pass uploaded `auditIds` from `POST /design/audits` / `@kesai/audit --upload` (or raw `audits` JSON strings, or `selfReport` without a browser), plus `console` errors. Pass `sessionId` from an earlier round so pattern, dials, specs, references, states, decisions and exceptions carry forward automatically.",
      inputSchema: {
        review: z
          .enum(["design", "page"])
          .optional()
          .describe(
            "`design` (default) while you design a screen: references, character, shape, composition and decisions are required for a pass. `page` to audit an existing page: only the measurements decide.",
          ),
        sessionId: z
          .string()
          .regex(SESSION_ID_RE, "Expected a sessionId returned by check_design (`ds_<24hex>`).")
          .optional()
          .describe(
            "Server-side design session ID returned by an earlier check_design call (`ds_...`). Carries forward pattern, dials, specs, references, states, screens, decisions and exceptions; any fields you pass now merge on top.",
          ),
        auditIds: z
          .array(z.string().regex(AUDIT_ID_RE, "Expected an auditId (`aud_<24hex>`)."))
          .max(MAX_AUDITS_PER_CHECK)
          .optional()
          .describe(
            `Short IDs returned by POST /design/audits or \`@kesai/audit --upload\` (\`aud_...\`, up to ${MAX_AUDITS_PER_CHECK} across multi-screen/state uploads). Avoids re-typing large audit JSON payloads.`,
          ),
        audits: z
          .array(z.string().min(2).max(40_000))
          .max(MAX_AUDITS_PER_UPLOAD)
          .optional()
          .describe(
            "Audit script results, unchanged, one per viewport × theme (desktop, tablet, phone; light/dark).",
          ),
        selfReport: selfReportSchema.optional(),
        pattern: patternSchema.optional(),
        mode: modeSchema.optional(),
        aggressiveness: aggressivenessSchema.optional(),
        dials: dialsSchema.optional(),
        specs: specsSchema.optional(),
        primaryAction: z
          .union([z.string().min(1).max(60), z.array(z.string().min(1).max(60)).min(1).max(8)])
          .optional()
          .describe(
            'Label of the screen\'s main action from your brief, e.g. `New invoice`, or an array of translated/i18n labels such as `["Rent a GPU", "Hyr en GPU"]` (passes if any matches).',
          ),
        references: z
          .array(z.string().min(1).max(120))
          .max(8)
          .optional()
          .describe(
            "find_references results you used, as `site/screen` (e.g. `grafana/dashboard`), or curated landing section slugs from find_sections / get_section (e.g. `ghostty-terminal-hero`).",
          ),
        states: z
          .union([
            z.array(z.string().min(1).max(120)).max(24),
            z
              .record(z.string().min(1).max(40), z.union([z.string().max(100), z.boolean()]))
              .refine((obj) => Object.keys(obj).length <= 24, "At most 24 states allowed."),
          ])
          .optional()
          .describe(
            'States you rendered and checked (up to 24), as an array (`["empty", "loading", "yearly: n/a - no yearly billing"]`) or an object map (`{ empty: true, yearly: "n/a - no yearly billing" }`).',
          ),
        screens: z
          .array(z.string().min(1).max(200))
          .max(6)
          .optional()
          .describe("URLs/paths of every screen you changed; each needs an audit."),
        decisions: z
          .array(z.string().min(1).max(300))
          .max(3)
          .optional()
          .describe("Your 3 most visible decisions: 'decision → mechanism → what the user gets'."),
        exceptions: z
          .array(
            z.union([
              z.string().min(1).max(300),
              z.object({
                id: z.string().min(1).max(60).optional(),
                check: z.string().min(1).max(60).optional(),
                rule: z.string().min(1).max(60).optional(),
                reason: z.string().min(1).max(240),
              }),
            ]),
          )
          .max(MAX_EXCEPTIONS)
          .optional()
          .describe(
            `Deliberate keeps as \`"check-id: reason"\` (or \`{ check, reason }\`, reason ≥3 words, max ${MAX_EXCEPTIONS}).`,
          ),
        approvedBy: z
          .enum(["user", "none"])
          .optional()
          .describe(
            'Set `"user"` once the human has approved the visual direction before coding (clears the bold/overhaul direction-checkpoint note).',
          ),
        console: z
          .array(
            z.union([
              z.string().max(500),
              z.object({
                type: z.string().max(20).optional(),
                level: z.string().max(20).optional(),
                text: z.string().max(500).optional(),
                message: z.string().max(500).optional(),
                url: z.string().max(300).optional(),
              }),
            ]),
          )
          .max(10)
          .optional()
          .describe(
            "Console errors captured while rendering (page.on('console') of type error + page.on('pageerror')), as plain strings (`{ type, text }` also accepted). Up to 10; errors fail `console-errors`.",
          ),
        textFloorPx: z
          .number()
          .min(9)
          .max(16)
          .optional()
          .describe(
            "The project's smallest allowed text size, px (default 13 on websites and Kesai's own UI, 12 in apps). Recorded in the result.",
          ),
        house: z
          .boolean()
          .optional()
          .describe(
            "Kesai's own UI: house rules (13px floor, section headings ≥1.25× body) fail instead of warn.",
          ),
        verbose: z.boolean().default(false).describe("Include passing checks."),
      },
      annotations: {
        title: "Check rendered design",
        readOnlyHint: false,
        destructiveHint: false,
        idempotentHint: false,
        openWorldHint: false,
      },
    },
    async (args) => {
      const resolvedPattern =
        args.pattern !== undefined ? resolvePlaybookPattern(args.pattern) : undefined;
      if (resolvedPattern === null) {
        return {
          content: [
            {
              type: "text",
              text: `Unknown pattern "${args.pattern}". ${UNKNOWN_PATTERN_HINT}`,
            },
          ],
          isError: true,
        };
      }
      const {
        sessionId: requestedSessionId,
        auditIds,
        states: rawStates,
        exceptions: rawExceptions,
        pattern: _rawPattern,
        ...restArgs
      } = args;
      const normalizedExceptions = rawExceptions?.map((item) => {
        if (typeof item === "string") return item;
        const key = (item.id ?? item.check ?? item.rule)?.trim();
        const reason = item.reason.trim();
        return key ? `${key}: ${reason}` : reason;
      });
      const normalizedDials = restArgs.dials
        ? {
            ...restArgs.dials,
            ...(restArgs.dials.shape === "middle" ? { shape: "soft" as const } : {}),
          }
        : undefined;
      const expandHex = (hex: string) =>
        hex.length === 4 ? `#${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}` : hex;
      const normalizedSpecs = restArgs.specs
        ? {
            ...restArgs.specs,
            ...(restArgs.specs.character?.accent
              ? {
                  character: {
                    ...restArgs.specs.character,
                    accent: expandHex(restArgs.specs.character.accent),
                  },
                }
              : {}),
            ...(restArgs.specs.shape
              ? {
                  shape: {
                    ...restArgs.specs.shape,
                    style:
                      restArgs.specs.shape.style === "soft"
                        ? ("middle" as const)
                        : restArgs.specs.shape.style,
                  },
                }
              : {}),
          }
        : undefined;
      const input = {
        ...restArgs,
        ...(resolvedPattern ? { pattern: resolvedPattern } : {}),
        ...(normalizedDials ? { dials: normalizedDials } : {}),
        ...(normalizedSpecs ? { specs: normalizedSpecs } : {}),
        ...(rawStates !== undefined ? { states: normalizeStates(rawStates) } : {}),
        ...(normalizedExceptions !== undefined ? { exceptions: normalizedExceptions } : {}),
      } as CheckInput & { specs?: Specs & { fonts?: string[] } };
      if (input.specs?.fonts && !input.specs.fontFamilies) {
        const { fonts, ...rest } = input.specs;
        input.specs = { ...rest, fontFamilies: fonts };
      }
      if (restArgs.specs?.protectedBrand) {
        input.specs = {
          ...input.specs,
          protectedBrand: normalizeProtectedBrand(restArgs.specs.protectedBrand),
        };
      }

      const combinedAuditCount = (auditIds?.length ?? 0) + (input.audits?.length ?? 0);
      if (combinedAuditCount > MAX_AUDITS_PER_CHECK) {
        return {
          content: [
            {
              type: "text",
              text: `Too many audits: combined auditIds (${auditIds?.length ?? 0}) and audits (${input.audits?.length ?? 0}) total ${combinedAuditCount}, exceeding the limit of ${MAX_AUDITS_PER_CHECK} per check_design call.`,
            },
          ],
          isError: true,
        };
      }

      const stateProvider = deps.designState;
      const extraMissing: string[] = [];

      // Overlap reference list preload with audit/session DB round-trips whenever references
      // are passed now or could be carried forward from an existing session.
      const refsPreload =
        deps.sites?.configured && (input.references?.length || requestedSessionId)
          ? deps.sites.listReferences().catch(() => null)
          : null;

      // 1. Resolve uploaded auditIds (if provided) and combine with any inline audits.
      const isAnonymousOnAuthedServer = Boolean(deps.authConfigured && !deps.principalId?.trim());
      const canUseStateStorage = Boolean(stateProvider?.configured && !isAnonymousOnAuthedServer);
      const resolvedAudits: string[] = [];
      if (auditIds?.length) {
        if (isAnonymousOnAuthedServer) {
          extraMissing.push(
            "Uploaded `auditIds` require signing in via OAuth 2.1; pass `audits` JSON strings inline for zero-auth checks.",
          );
        } else if (!stateProvider?.configured) {
          extraMissing.push(
            "`auditIds` requires server storage; pass inline `audits` JSON strings on this instance.",
          );
        } else {
          try {
            const loaded = await stateProvider.getAudits(auditIds, deps.principalId);
            for (const id of auditIds) {
              const raw = loaded.audits.get(id);
              if (raw) resolvedAudits.push(raw);
            }
            if (loaded.missing.length) {
              extraMissing.push(
                `auditIds not found or expired: ${loaded.missing.join(", ")} (re-upload via POST /design/audits or pass inline audits).`,
              );
            }
          } catch (err) {
            console.error("[mcp] design audit fetch failed", safeErrorTag(err));
            extraMissing.push(
              "Could not load uploaded `auditIds`; retry or pass inline `audits` JSON strings.",
            );
          }
        }
      }

      const combinedAudits = [...resolvedAudits, ...(input.audits ?? [])];
      const currentAuditedScreens: string[] = [];
      for (const raw of combinedAudits) {
        const parsedAudit = parseAudit(raw).audit;
        if (!parsedAudit) continue;
        const cleanUrl =
          typeof parsedAudit.url === "string" ? stripUrlQueryAndFragment(parsedAudit.url) : "";
        const title = typeof parsedAudit.title === "string" ? parsedAudit.title.trim() : "";
        const descriptor = `${cleanUrl} ${title}`.trim().slice(0, 240);
        if (descriptor) currentAuditedScreens.push(descriptor);
      }

      const patch = extractSessionPatch(input);
      if (currentAuditedScreens.length) {
        patch.auditedScreens = [...new Set(currentAuditedScreens)];
      }
      const hasSessionPatch = Object.keys(patch).length > 0;

      // 2. Resolve & persist server-side design session state concurrently with upload token
      // minting (when no audits were supplied) so independent DB writes overlap.
      let effectiveState: DesignSessionState = patch;
      let activeSessionId: string | undefined;
      let sessionExpiresAt: string | undefined;
      let sessionReset = false;

      const sessionWork = (async () => {
        if (canUseStateStorage && stateProvider && (requestedSessionId || hasSessionPatch)) {
          try {
            const saved = await stateProvider.upsertSession(
              requestedSessionId,
              patch,
              deps.principalId,
            );
            effectiveState = saved.state;
            activeSessionId = saved.sessionId;
            sessionExpiresAt = saved.expiresAt;
            sessionReset = Boolean(saved.sessionReset);
            if (sessionReset && requestedSessionId) {
              extraMissing.push(
                `sessionId \`${requestedSessionId}\` was not found or expired; started fresh session \`${saved.sessionId}\` (resend pattern/specs/references/decisions).`,
              );
            }
          } catch (err) {
            console.error("[mcp] design session persistence failed", safeErrorTag(err));
            if (requestedSessionId) {
              extraMissing.push(
                `Could not load sessionId \`${requestedSessionId}\`; pass pattern/specs/references inline.`,
              );
            }
          }
        } else if (requestedSessionId && isAnonymousOnAuthedServer) {
          extraMissing.push(
            `sessionId \`${requestedSessionId}\` requires signing in via OAuth 2.1; pass pattern/specs/references inline for zero-auth checks.`,
          );
        } else if (requestedSessionId && !stateProvider?.configured) {
          extraMissing.push(
            `sessionId \`${requestedSessionId}\` requires server storage; pass pattern/specs/references inline on this instance.`,
          );
        }
      })();

      const [, initialMintedUpload, preloadedRefs] = await Promise.all([
        sessionWork,
        combinedAudits.length === 0
          ? tryMintUploadToken(stateProvider, deps.principalId)
          : Promise.resolve(null),
        refsPreload ?? Promise.resolve(null),
      ]);

      const mergedInput: CheckInput = {
        ...mergeSessionState(null, effectiveState),
        audits: combinedAudits.length ? combinedAudits : input.audits,
        selfReport: input.selfReport,
        console: input.console,
        verbose: input.verbose,
      };

      let refs: Awaited<ReturnType<typeof resolveReferences>> = { resolved: [], unknown: [] };
      try {
        refs = await resolveReferences(
          deps.sites,
          mergedInput.references ?? [],
          siteUrl,
          mergedInput.pattern,
          preloadedRefs ?? undefined,
        );
      } catch {
        // References are optional context: a database hiccup must not block the check.
      }
      const sparsePatternRefs =
        refs.totalRefCount !== undefined &&
        refs.totalRefCount >= 3 &&
        refs.exactPatternCount !== undefined &&
        refs.exactPatternCount < 3
          ? refs.exactPatternCount
          : undefined;
      const out = checkDesign({
        ...mergedInput,
        resolvedRefs: refs.resolved,
        unknownRefs: refs.unknown,
        ...(sparsePatternRefs !== undefined ? { sparsePatternRefs } : {}),
      });

      if (extraMissing.length) {
        out.missing = [...extraMissing, ...out.missing];
        if (out.verdict === "pass") out.verdict = "incomplete";
      }

      // Mint a fresh scoped upload token whenever another audit round is needed (fix/incomplete)
      // so long-running sessions never retry an expired kdu_ token.
      const mintedUpload =
        initialMintedUpload ??
        (out.verdict !== "pass" ? await tryMintUploadToken(stateProvider, deps.principalId) : null);

      const payload: Record<string, unknown> = {
        ...(out as unknown as Record<string, unknown>),
        ...(activeSessionId ? { sessionId: activeSessionId } : {}),
        ...(sessionExpiresAt ? { sessionExpiresAt } : {}),
        ...(sessionReset ? { sessionReset: true } : {}),
        ...(mintedUpload
          ? { uploadToken: mintedUpload.token, uploadTokenExpiresAt: mintedUpload.expiresAt }
          : {}),
      };
      const baseText = renderCheckResult(out);
      const extraLines: string[] = [];
      if (activeSessionId) {
        extraLines.push(
          `Session: \`${activeSessionId}\` (pass \`sessionId\` next round so pattern, specs, references, states, decisions & exceptions carry forward; expires ${sessionExpiresAt}).`,
        );
      }
      if (mintedUpload) {
        extraLines.push(
          `Upload audits with: \`curl -fsSL ${runnerUrl} | node - http://localhost:5173 --theme both --upload --token ${mintedUpload.token}\` (scoped upload token, valid 8h until ${mintedUpload.expiresAt}).`,
        );
      }
      const text = extraLines.length ? `${baseText}\n\n${extraLines.join("\n\n")}` : baseText;
      return result(text, payload);
    },
  );

  server.registerResource(
    "design-playbook",
    "kesai://design/playbook",
    {
      title: "Design playbook (full)",
      description:
        "The whole Kesai design playbook: workflow, dials, tells, context rules, patterns and checks.",
      mimeType: "text/markdown",
    },
    async (uri) => ({
      contents: [
        {
          uri: uri.href,
          mimeType: "text/markdown",
          text: renderPlaybook({ section: "full", auditUrl }),
        },
      ],
    }),
  );

  server.registerResource(
    "design-audit",
    "kesai://design/audit.js",
    {
      title: "Design audit script",
      description:
        "Dependency-free DOM audit to run on a rendered page; returns the JSON check_design scores.",
      mimeType: "text/javascript",
    },
    async (uri) => ({
      contents: [{ uri: uri.href, mimeType: "text/javascript", text: AUDIT_SCRIPT }],
    }),
  );

  server.registerPrompt(
    "design_ui",
    {
      title: "Design UI without slop",
      description:
        "Kick off Kesai's design workflow for a screen: brief, references, specs, build, states, check.",
      argsSchema: {
        brief: z
          .string()
          .min(1)
          .max(1000)
          .describe("What to build, e.g. `analytics dashboard for a support team`."),
        pattern: z
          .string()
          .max(20)
          .optional()
          .describe(`One of: ${PATTERNS.join(", ")}.`),
        mode: z.string().max(10).optional().describe("`platform` or `website`."),
        direction: z
          .string()
          .max(120)
          .optional()
          .describe("Style direction, e.g. `soft, very rounded, calm`. Optional."),
        aggressiveness: z
          .string()
          .max(20)
          .optional()
          .describe("Refactor level: `subtle`, `bold` (default), or `overhaul`."),
      },
    },
    (args) => {
      const pattern = args.pattern
        ? (resolvePlaybookPattern(args.pattern) ?? undefined)
        : undefined;
      const mode = args.mode === "website" || args.mode === "platform" ? args.mode : undefined;
      const direction = args.direction?.trim() || undefined;
      const explicitAgg = (AGGRESSIVENESS_LEVELS as readonly string[]).includes(
        args.aggressiveness ?? "",
      )
        ? (args.aggressiveness as Aggressiveness)
        : undefined;
      const aggressiveness: Aggressiveness = explicitAgg ?? "bold";
      const call = JSON.stringify({
        ...(pattern ? { pattern } : {}),
        ...(mode ? { mode } : {}),
        ...(direction ? { direction } : {}),
        ...(explicitAgg ? { aggressiveness: explicitAgg } : {}),
      });
      const text = [
        `Build or redesign this UI so it doesn't look generated (aggressiveness: \`${aggressiveness}\`): ${args.brief}`,
        "",
        `1. Call \`get_design_playbook(${call === "{}" ? "" : call})\`${pattern ? "" : " with the closest pattern"} and follow its steps and aggressiveness rules in order.`,
        "2. Write the brief (who, the one job, frequency, mode, what only this product does) and set the dials with a reason each. On an existing UI, audit the BEFORE state first so you have a concrete slop hit-list.",
        "3. Call `find_references` (`get_site` / `find_components_like` only if it returns none), pick 2–3 different references, and start your specs from their measured specs, with a reason per value.",
        "4. Build structurally (composition, hierarchy, scale contrast, surface & shape discipline before polish) and replace weak blocks with real catalog components via `find_components_like` / `compare_components` / `get_component_source`; render every state.",
        `5. Screenshot desktop, tablet and phone (light/dark if shipped), run the audit script on each, and call \`check_design\` with \`aggressiveness: "${aggressiveness}"\` and your references as \`site/screen\` until both failures and non-excepted warnings are resolved.`,
        "6. Report the references used, your 3 most visible structural decisions with their mechanism, the check result, and what you couldn't verify. If you hit any Kesai bottleneck or weak guidance, call `send_feedback`.",
      ].join("\n");
      return {
        description: "Kesai design workflow",
        messages: [{ role: "user", content: { type: "text", text } }],
      };
    },
  );
}

/** Response for GET /design/audit.js on the MCP origin (Playwright scripts fetch it directly). */
export function auditScriptResponse(): Response {
  return new Response(AUDIT_SCRIPT, {
    status: 200,
    headers: {
      "content-type": "text/javascript; charset=utf-8",
      "access-control-allow-origin": "*",
      "cache-control": "public, max-age=300",
      "x-kesai-audit-version": AUDIT_VERSION,
    },
  });
}
