// Sites: teardowns of real product UI. Shared by the content tools (tools/sites), the database
// schema (@cc/db), the web app and the MCP server, so a part means the same thing everywhere.
import { z } from "zod";
import { copyVerdict } from "./licence.ts";
import { isComponentType } from "./taxonomy.ts";
import { typeLabel } from "./text.ts";

export const SITE_CATEGORIES = [
  "analytics",
  "observability",
  "developer-tools",
  "productivity",
  "scheduling",
  "design",
  "content",
  "government",
  "cloud",
  "social",
] as const;
export type SiteCategory = (typeof SITE_CATEGORIES)[number];

const CATEGORY_LABELS: Record<SiteCategory, string> = {
  analytics: "Analytics",
  observability: "Observability",
  "developer-tools": "Developer tools",
  productivity: "Productivity",
  scheduling: "Scheduling",
  design: "Design and whiteboards",
  content: "Reference and content",
  government: "Public services",
  cloud: "Cloud platforms",
  social: "Social",
};

export function siteCategoryLabel(category: string): string {
  return CATEGORY_LABELS[category as SiteCategory] ?? typeLabel(category);
}

/**
 * How the screenshots were taken: `public` pages captured as any visitor sees them, or
 * `self-hosted`: the product's own open source, run locally at a pinned version (`version`) with
 * seeded data, so every state can be reached and every part traced to its source.
 */
export const CAPTURE_METHODS = ["public", "self-hosted"] as const;
export type CaptureMethod = (typeof CAPTURE_METHODS)[number];

/**
 * How sure we are about what a part is built with.
 * - confirmed: a primary source (the product's own open code, design system docs or blog).
 * - likely: indirect evidence (class prefixes in served HTML, older open code, job posts).
 * - own: designed in house with no public code.
 */
export const BUILT_WITH_TAGS = ["confirmed", "likely", "own"] as const;
export type BuiltWithTag = (typeof BUILT_WITH_TAGS)[number];

export const BUILT_WITH_LABELS: Record<BuiltWithTag, string> = {
  confirmed: "Confirmed",
  likely: "Likely",
  own: "Own design",
};

/** Only approved parts are public. Drafts wait for review; hidden parts were judged too weak. */
export const PART_STATUSES = ["draft", "approved", "hidden"] as const;
export type PartStatus = (typeof PART_STATUSES)[number];

export const SCREEN_VARIANTS = ["light", "dark", "phone"] as const;
export type ScreenVariant = (typeof SCREEN_VARIANTS)[number];

/**
 * A box in relative coordinates (0–1) of the screenshot it sits on. A captured box already
 * includes the part's `pad` (default 4 px on every side, clamped to the viewport): compare it
 * with the element's own size only after taking the pad off.
 */
export interface PartBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * A part cut out of its screenshot with a little context, as its own image (light, and dark when
 * the site has one). `tone` is the colour at the crop's edges, so the stage it sits on can match
 * and the crop blends in instead of ending in a hard cut.
 */
export interface PartCrop {
  light: string;
  dark: string | null;
  width: number;
  height: number;
  tone: { light: string; dark: string | null };
}

/**
 * A product's own icon (R2 key). `tone` is set for transparent icons: a "dark" mark needs a light
 * tile on dark pages, a "light" mark a dark tile on light pages; opaque icons need neither.
 */
export interface SiteLogo {
  key: string;
  tone: "dark" | "light" | null;
}

export interface BuiltWithClaim {
  /** What it is built with, e.g. "@grafana/ui TimeRangePicker" or "Radix UI". */
  name: string;
  tag: BuiltWithTag;
  /** Required for confirmed and likely: where the evidence is. */
  url: string | null;
  note: string | null;
}

export interface PartMatch {
  /** `app.previews.id` (`<lib>/<item>`). */
  id: string;
  /** Visual similarity, 0–1 (higher is closer). Only comparable within one part. */
  score: number;
  /** A reviewer's verdict (Sites v2). Ungraded matches are machine suggestions only. */
  grade?: MatchGrade;
  /** What the component has in common with the part, lacks, and does differently. */
  diff?: MatchDiff;
}

const httpsUrl = z
  .string()
  .url()
  .refine((value) => value.startsWith("https://"), "Use an https:// URL");

/**
 * How good a reviewed match is.
 * - exact: drop it in; nothing the part does is missing (styling aside).
 * - close: the same component with a gap or two you will fill (listed in `diff.missing`).
 * - adapt: a starting point that needs real work (a different structure or behaviour).
 */
export const MATCH_GRADES = ["exact", "close", "adapt"] as const;
export type MatchGrade = (typeof MATCH_GRADES)[number];

const diffItem = z.string().trim().min(3).max(160);
export const matchDiffSchema = z
  .object({
    same: z.array(diffItem).max(12).default([]),
    missing: z.array(diffItem).max(12).default([]),
    differs: z.array(diffItem).max(12).default([]),
  })
  .strict();
export type MatchDiff = z.output<typeof matchDiffSchema>;

export const builtWithClaimSchema = z
  .object({
    name: z.string().trim().min(1).max(120),
    tag: z.enum(BUILT_WITH_TAGS),
    url: httpsUrl.nullable().default(null),
    note: z.string().trim().min(1).max(400).nullable().default(null),
  })
  .refine((claim) => claim.tag === "own" || claim.url !== null, {
    message: "Confirmed and likely claims need a source URL",
    path: ["url"],
  });

const unit = z.number().min(0).max(1);

export const partBoxSchema = z
  .object({ x: unit, y: unit, w: unit.positive(), h: unit.positive() })
  .refine((box) => box.x + box.w <= 1.0001 && box.y + box.h <= 1.0001, {
    message: "Box must stay inside the screenshot",
  });

export const partMatchSchema = z
  .object({
    id: z
      .string()
      .min(3)
      .max(200)
      .regex(/^[^/\s]+\/\S+$/),
    score: z.number().min(0).max(1),
    grade: z.enum(MATCH_GRADES).optional(),
    diff: matchDiffSchema.optional(),
  })
  .strict()
  .superRefine((m, ctx) => {
    if (m.grade && !m.diff) {
      ctx.addIssue({ code: "custom", path: ["diff"], message: "A graded match needs a diff" });
    }
    if (m.diff && !m.grade) {
      ctx.addIssue({ code: "custom", path: ["grade"], message: "A diff needs a grade" });
    }
    if (!m.grade || !m.diff) return;
    const { same, missing, differs } = m.diff;
    if (same.length + missing.length + differs.length === 0) {
      ctx.addIssue({ code: "custom", path: ["diff"], message: "A diff must name something" });
    }
    if (m.grade === "exact" && missing.length) {
      ctx.addIssue({
        code: "custom",
        path: ["grade"],
        message: "An exact match cannot be missing anything (grade it close)",
      });
    }
    if (m.grade !== "exact" && !missing.length && !differs.length) {
      ctx.addIssue({
        code: "custom",
        path: ["diff"],
        message: "A close or adapt match must say what is missing or differs",
      });
    }
    if (!same.length) {
      ctx.addIssue({
        code: "custom",
        path: ["diff", "same"],
        message: "Say what the match gets right (same), or it is not a match",
      });
    }
  });

export const componentTypeSchema = z
  .string()
  .refine(isComponentType, { message: "Not a component type in @cc/core TYPES" });

export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const slugSchema = z.string().min(1).max(60).regex(SLUG_RE, "lower-case-kebab slugs only");

/** Clamp, round to 4 decimals and keep the box inside the image. */
export function normalizeBox(box: PartBox): PartBox {
  const r = (n: number) => Math.round(Math.min(1, Math.max(0, n)) * 10_000) / 10_000;
  const x = r(box.x);
  const y = r(box.y);
  return { x, y, w: r(Math.min(box.w, 1 - x)), h: r(Math.min(box.h, 1 - y)) };
}

/** Pixel rect of a relative box on an image of the given size (at least 1×1, inside the image). */
export function boxToPixels(
  box: PartBox,
  width: number,
  height: number,
): { left: number; top: number; width: number; height: number } {
  const left = Math.min(width - 1, Math.max(0, Math.round(box.x * width)));
  const top = Math.min(height - 1, Math.max(0, Math.round(box.y * height)));
  return {
    left,
    top,
    width: Math.max(1, Math.min(width - left, Math.round(box.w * width))),
    height: Math.max(1, Math.min(height - top, Math.round(box.h * height))),
  };
}

/**
 * Matches that point at previews that still exist, best first, at most `max`. Reviewed grades
 * outrank similarity (exact, close, adapt, then ungraded suggestions); score breaks ties.
 */
export function liveMatches<M extends PartMatch>(
  matches: readonly M[],
  exists: (id: string) => boolean,
  max = 3,
): M[] {
  const rank = (m: PartMatch) => (m.grade ? MATCH_GRADES.indexOf(m.grade) : MATCH_GRADES.length);
  return [...matches]
    .filter((m) => exists(m.id))
    .sort((a, b) => rank(a) - rank(b) || b.score - a.score || a.id.localeCompare(b.id))
    .slice(0, max);
}

export interface PromptMatch {
  library: string;
  title: string;
  install: string | null;
  licence: string | null;
  url?: string | null;
  /** Reviewed grade and diff (Sites v2), when the match was graded. */
  grade?: MatchGrade | null;
  diff?: MatchDiff | null;
}

export interface PromptInput {
  site: string;
  siteUrl: string;
  label: string;
  componentType: string;
  notes: string | null;
  builtWith: BuiltWithClaim | null;
  matches: readonly PromptMatch[];
  /** Absolute link back to the part on Kesai, if known. */
  kesaiUrl?: string | null;
  /** The product's own licence (SPDX), repo and captured version, for source-traced sites. */
  licence?: string | null;
  version?: SiteVersion | null;
  /** Where the part lives in the product's source, at that version. */
  source?: PartSource | null;
  /** States the part was captured in. */
  states?: readonly PartStateCapture[] | null;
  /** Why no installable component is close enough, when a reviewer said so. */
  noMatch?: NoMatch | null;
}

const GRADE_WORDS: Record<MatchGrade, string> = {
  exact: "an exact match",
  close: "a close match",
  adapt: "a starting point that needs adapting",
};

/**
 * The "Build it like this" prompt for Claude, Cursor and friends: what the part is, where it lives
 * in the product's own source (and whether its licence lets you copy it), the states to support,
 * the closest installable component with its grade, gaps and install command, and the style
 * visible in the screenshot. Plain text, so it pastes cleanly into any agent.
 */
export function buildPartPrompt(input: PromptInput): string {
  const type = typeLabel(input.componentType).toLowerCase();
  const article = /^[aeiou]/.test(type) ? "an" : "a";
  const [best, ...rest] = input.noMatch ? [] : input.matches;
  const lines = [
    `Build ${article} ${type} component like the "${input.label}" in ${input.site} (${input.siteUrl}).`,
    "",
  ];
  if (input.source) {
    const at = input.version ? ` at ${input.version.tag}` : "";
    lines.push(
      `${input.site} renders it with ${input.source.component} in ${input.source.path}:${input.source.line}${at} (${input.source.url}).`,
    );
  }
  if (input.licence) {
    const verdict = copyVerdict(input.licence);
    lines.push(
      verdict.canCopyIntoClosedSource
        ? `${input.site} is ${input.licence}: you may reuse its code if you keep the copyright and licence notice.`
        : `${input.site} is ${input.licence}: read its source for behaviour, but do not copy its code into a closed-source project. ${verdict.reason}`,
    );
  }
  if (input.source || input.licence) lines.push("");
  if (input.states?.length) {
    lines.push(
      `States to support: ${input.states
        .map((s) => (s.note ? `${s.state} (${s.note})` : s.state))
        .join("; ")}.`,
      "",
    );
  }
  if (input.noMatch) {
    lines.push(
      `No installable component is close enough: ${input.noMatch.reason} Build it yourself from your project's primitives.`,
      "",
    );
  } else if (best) {
    const graded = best.grade ? `, ${GRADE_WORDS[best.grade]}` : "";
    lines.push(
      `Start from ${best.library} ${best.title}${best.licence ? ` (${best.licence}${graded})` : graded ? ` (${graded.slice(2)})` : ""}.`,
    );
    if (best.install) lines.push(`Install: ${best.install}`);
    if (best.diff?.missing.length) {
      lines.push(`It lacks, so add: ${best.diff.missing.join("; ")}.`);
    }
    if (best.diff?.differs.length) {
      lines.push(`Change: ${best.diff.differs.join("; ")}.`);
    }
    if (rest.length) {
      lines.push(
        `Alternatives if it does not fit: ${rest
          .map(
            (m) =>
              `${m.library} ${m.title}${m.grade ? ` [${m.grade}]` : ""}${m.install ? ` (${m.install})` : ""}`,
          )
          .join("; ")}.`,
      );
    }
    lines.push("");
  }
  if (input.notes) lines.push(`Visible style: ${input.notes}`, "");
  if (input.builtWith && input.builtWith.tag !== "own") {
    lines.push(
      `${input.site} builds it with ${input.builtWith.name} (${BUILT_WITH_LABELS[input.builtWith.tag].toLowerCase()}${input.builtWith.url ? `, ${input.builtWith.url}` : ""}).`,
      "",
    );
  }
  lines.push(
    "Match my project's existing stack, tokens and conventions instead of copying the original pixel for pixel. Keep it accessible: keyboard support, visible focus and proper labels.",
  );
  if (input.kesaiUrl) lines.push("", `Reference: ${input.kesaiUrl}`);
  return lines.join("\n");
}

// ---------------------------------------------------------------------------------------------
// References: whole screens as design references, by screen pattern (`find_references`).

/**
 * A small, fixed taxonomy of screen patterns. A screen carries one to three, most fitting first;
 * agents ask for references by pattern ("an analytics dashboard", "a settings form").
 */
export const SCREEN_PATTERNS = [
  "dashboard",
  "analytics",
  "table",
  "detail",
  "settings",
  "search",
  "editor",
  "calendar",
  "docs",
  "form",
  "auth",
  "pricing",
  "landing",
  "empty-state",
  "chat",
  "feed",
  "gallery",
  "navigation",
] as const;
export type ScreenPattern = (typeof SCREEN_PATTERNS)[number];

export const PATTERN_LABELS: Record<ScreenPattern, string> = {
  dashboard: "Dashboard",
  analytics: "Analytics",
  table: "Table or list",
  detail: "Detail page",
  settings: "Settings",
  search: "Search and command",
  editor: "Editor or canvas",
  calendar: "Calendar and scheduling",
  docs: "Docs and articles",
  form: "Form or flow",
  auth: "Sign in",
  pricing: "Pricing",
  landing: "Landing hero",
  "empty-state": "Empty state",
  chat: "Chat",
  feed: "Feed",
  gallery: "Gallery or catalog",
  navigation: "Navigation and menus",
};

/** Words agents use for a pattern, mapped to the canonical slug. */
const PATTERN_ALIASES: Record<string, ScreenPattern> = {
  overview: "dashboard",
  metrics: "dashboard",
  monitoring: "dashboard",
  charts: "analytics",
  reports: "analytics",
  report: "analytics",
  list: "table",
  "data-table": "table",
  grid: "gallery",
  record: "detail",
  profile: "detail",
  item: "detail",
  preferences: "settings",
  config: "settings",
  command: "search",
  "command-palette": "search",
  "command-menu": "search",
  results: "search",
  canvas: "editor",
  builder: "editor",
  whiteboard: "editor",
  scheduling: "calendar",
  booking: "calendar",
  schedule: "calendar",
  article: "docs",
  documentation: "docs",
  reading: "docs",
  flow: "form",
  wizard: "form",
  checkout: "form",
  onboarding: "form",
  login: "auth",
  signin: "auth",
  "sign-in": "auth",
  signup: "auth",
  plans: "pricing",
  hero: "landing",
  marketing: "landing",
  homepage: "landing",
  home: "landing",
  empty: "empty-state",
  blank: "empty-state",
  "zero-state": "empty-state",
  messages: "chat",
  conversation: "chat",
  assistant: "chat",
  composer: "chat",
  timeline: "feed",
  social: "feed",
  catalog: "gallery",
  store: "gallery",
  browse: "gallery",
  cards: "gallery",
  nav: "navigation",
  menu: "navigation",
  sidebar: "navigation",
};

/** "Table/list", "data table", "Command palette" → a canonical pattern, or null. */
export function resolvePattern(input: string): ScreenPattern | null {
  const words = input
    .trim()
    .toLowerCase()
    .replace(/[_\s]+/g, "-")
    .replace(/[^a-z0-9/-]/g, "");
  if (!words) return null;
  const parts = words.split("/");
  const candidates = [words, ...parts, ...parts.map((w) => w.replace(/s$/, ""))];
  // Last resort, word by word: "landing-hero" → landing, "settings-form" → settings.
  candidates.push(...parts.flatMap((w) => w.split("-")));
  for (const candidate of candidates) {
    if ((SCREEN_PATTERNS as readonly string[]).includes(candidate))
      return candidate as ScreenPattern;
    const alias = PATTERN_ALIASES[candidate];
    if (alias) return alias;
  }
  return null;
}

export function patternLabel(pattern: string): string {
  return PATTERN_LABELS[pattern as ScreenPattern] ?? typeLabel(pattern);
}

/** A product screen (signed-in tool) or a website page (marketing, docs, public service). */
export const SCREEN_MODES = ["platform", "website"] as const;
export type ScreenMode = (typeof SCREEN_MODES)[number];

export const SCREEN_DENSITIES = ["dense", "balanced", "airy"] as const;
export type ScreenDensity = (typeof SCREEN_DENSITIES)[number];

export const SCREEN_THEMES = ["light", "dark"] as const;
export type ScreenTheme = (typeof SCREEN_THEMES)[number];

/** How a measured value was obtained. */
export const SPEC_METHODS = ["dom", "screenshot", "manual"] as const;
export type SpecMethod = (typeof SPEC_METHODS)[number];

/**
 * Measurable facts about a screen, usable as a starting spec. `dom` values are computed styles
 * read at capture time (visible elements only), `screenshot` values come from the image.
 */
export interface ScreenSpecs {
  /** Font sizes in CSS px, by share of visible text, most used first. */
  typeSizes?: number[];
  /** Most used font families (first family of each stack). */
  fonts?: string[];
  /** Padding and gap values in CSS px that recur, ascending. */
  spacing?: number[];
  /** 4 or 8 when nearly every spacing value is a multiple of it. */
  grid?: 4 | 8;
  /** Corner radii in CSS px that recur, most used first (pills excluded). */
  radius?: number[];
  /** Distinct saturated hues used by the interface itself (charts and images excluded). */
  accentCount?: number;
  accents?: string[];
  /** Median height of buttons, inputs and tabs, CSS px. */
  controlHeight?: number;
  /** Key colours as tokens (#rrggbb). */
  palette?: {
    background: string;
    surface?: string;
    text: string;
    mutedText?: string;
    border?: string;
    accent?: string;
  };
  /** How each value was obtained. */
  method: Partial<Record<SpecKey, SpecMethod>>;
  /**
   * Why a value that looks wrong is right ("59px is the fixed sidebar gutter"). A noted value
   * passes the sanity check; reviewers read every note.
   */
  notes?: Partial<Record<SpecKey, string>>;
}

/** A measured value in `ScreenSpecs` (everything except `method` and `notes`). */
export type SpecKey = Exclude<keyof ScreenSpecs, "method" | "notes">;

const px = z.number().min(0).max(400);
const hexColor = z.string().regex(/^#[0-9a-f]{6}$/, "Use #rrggbb (lower case)");
export const screenSpecsSchema = z
  .object({
    typeSizes: z.array(px).max(8).optional(),
    fonts: z.array(z.string().trim().min(1).max(60)).max(3).optional(),
    spacing: z.array(px).max(8).optional(),
    grid: z.union([z.literal(4), z.literal(8)]).optional(),
    radius: z.array(px).max(4).optional(),
    accentCount: z.number().int().min(0).max(12).optional(),
    accents: z.array(hexColor).max(6).optional(),
    controlHeight: px.optional(),
    palette: z
      .object({
        background: hexColor,
        surface: hexColor.optional(),
        text: hexColor,
        mutedText: hexColor.optional(),
        border: hexColor.optional(),
        accent: hexColor.optional(),
      })
      .strict()
      .optional(),
    method: z.record(z.string(), z.enum(SPEC_METHODS)).default({}),
    notes: z.record(z.string(), z.string().trim().min(8).max(200)).optional(),
  })
  .strict();

/** Words that praise without saying how: a "why it works" note names the mechanism instead. */
export const GENERIC_PRAISE =
  /\b(clean|modern|sleek|beautiful|stunning|intuitive|user[- ]friendly|elegant|nice|great|polished|seamless|delightful|gorgeous|slick|best[- ]in[- ]class|stylish|premium|professional|aesthetic(ally)?|visually appealing|pleasing|pleasant|awesome|amazing|perfect(ly)?|fresh|crisp|minimalist(ic)?|well[- ](designed|crafted|organi[sz]ed|structured|thought[- ]out)|thoughtful(ly)?|easy to (use|read|scan|navigate|understand)|looks? (good|great|nice)|feels? (natural|right|good|light|fast|smooth|clean|modern|professional|premium|polished)|smooth(ly)?|good (ux|ui|design)|great (ux|ui)|user experience)\b/i;

/** One transferable, mechanism-level observation about why a screen works. */
export const whyNoteSchema = z
  .string()
  .trim()
  .min(24)
  .max(200)
  .refine((note) => !GENERIC_PRAISE.test(note), {
    message: "Name the mechanism, not praise (no clean, modern, intuitive…)",
  });

/**
 * A few-line, DESIGN.md-style digest of measured specs, for agents and for the page:
 * "Type 13/12/20px (Inter) · spacing 4/8/16 on a 4px grid · radius 4px · 1 accent #3d71d9 ·
 * 32px controls · on #ffffff, text #1f2328".
 */
export function specsDigest(specs: ScreenSpecs | null | undefined): string | null {
  if (!specs) return null;
  const bits: string[] = [];
  const list = (values: readonly number[]) => values.map((v) => `${v}`).join("/");
  if (specs.typeSizes?.length) {
    bits.push(
      `type ${list(specs.typeSizes)}px${specs.fonts?.length ? ` (${specs.fonts.join(", ")})` : ""}`,
    );
  }
  if (specs.spacing?.length) {
    bits.push(`spacing ${list(specs.spacing)}${specs.grid ? ` on a ${specs.grid}px grid` : "px"}`);
  }
  if (specs.radius?.length) bits.push(`radius ${list(specs.radius)}px`);
  if (specs.accentCount !== undefined) {
    const shown = specs.accents?.slice(0, 2).join(", ");
    bits.push(
      specs.accentCount === 0
        ? "no accent colour"
        : `${specs.accentCount} accent${specs.accentCount === 1 ? "" : "s"}${shown ? ` (${shown})` : ""}`,
    );
  }
  if (specs.controlHeight) bits.push(`${specs.controlHeight}px controls`);
  if (specs.palette) {
    bits.push(`text ${specs.palette.text} on ${specs.palette.background}`);
  }
  if (!bits.length) return null;
  const text = bits.join(" · ");
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// ---------------------------------------------------------------------------------------------
// Sites v2: source-traced teardowns of open-source products. Every field is optional on old
// content; `tools/sites` enforces them through the quality gate (CHECKLIST.md) for approved parts
// of source-traced sites.

/** A commit SHA: 40 lower-case hex characters, never a branch or a tag. */
export const COMMIT_SHA_RE = /^[0-9a-f]{40}$/;

/** `https://github.com/<owner>/<repo>`, no trailing slash, no `.git`. */
export const GITHUB_REPO_RE = /^https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/;

/** `https://github.com/<owner>/<repo>/blob/<40-hex sha>/<path>[#L<line>[-L<line>]]` */
export const GITHUB_BLOB_RE =
  /^https:\/\/github\.com\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)\/blob\/([0-9a-f]{40})\/([^#?\s]+)(?:#L(\d+)(?:-L(\d+))?)?$/;

export interface GithubBlob {
  repo: string;
  commit: string;
  path: string;
  line: number | null;
}

/** Parse a GitHub blob link pinned to a commit; null for branches, tags or other hosts. */
export function parseGithubBlob(url: string): GithubBlob | null {
  const m = GITHUB_BLOB_RE.exec(url);
  if (!m) return null;
  const [, owner, repo, commit, path, line] = m;
  if (!owner || !repo || !commit || !path) return null;
  return {
    repo: `https://github.com/${owner}/${repo}`,
    commit,
    path: decodeURIComponent(path),
    line: line ? Number(line) : null,
  };
}

/** An SPDX licence id or simple expression (`AGPL-3.0`, `MIT OR Apache-2.0`). */
export const spdxSchema = z
  .string()
  .trim()
  .min(2)
  .max(80)
  .regex(
    /^\(?[A-Za-z0-9.+-]+(?:\s+(?:AND|OR|WITH)\s+[A-Za-z0-9.+-]+)*\)?$/,
    "Use an SPDX id, e.g. AGPL-3.0 or MIT",
  );

export const repoUrlSchema = z
  .string()
  .regex(GITHUB_REPO_RE, "Use https://github.com/<owner>/<repo>");

/** The exact build that was captured: a release tag (or `main`) and the commit it pointed at. */
export const siteVersionSchema = z
  .object({
    tag: z.string().trim().min(1).max(80),
    commit: z.string().regex(COMMIT_SHA_RE, "Use the full 40-character commit SHA"),
  })
  .strict();
export type SiteVersion = z.output<typeof siteVersionSchema>;

/** Where a part lives in the product's own source, at the captured commit. */
export const partSourceSchema = z
  .object({
    /** Repo-relative file path, e.g. `packages/twenty-front/src/.../RecordTable.tsx`. */
    path: z
      .string()
      .trim()
      .min(1)
      .max(300)
      .refine((p) => !p.startsWith("/") && !p.includes(".."), "Use a repo-relative path"),
    /** 1-based line where the component is defined (or rendered, for an inline part). */
    line: z.number().int().positive(),
    /** The component's own name in that file, e.g. `RecordTableHeaderCell`. */
    component: z.string().trim().min(1).max(120),
    /** GitHub blob link pinned to a commit SHA (never a branch), ideally with `#L<line>`. */
    url: z.string(),
  })
  .strict()
  .superRefine((s, ctx) => {
    const blob = parseGithubBlob(s.url);
    if (!blob) {
      ctx.addIssue({
        code: "custom",
        path: ["url"],
        message: "Use https://github.com/<owner>/<repo>/blob/<40-char commit SHA>/<path>#L<line>",
      });
      return;
    }
    if (blob.path !== s.path) {
      ctx.addIssue({
        code: "custom",
        path: ["url"],
        message: `URL points at ${blob.path}, not ${s.path}`,
      });
    }
    if (blob.line !== null && blob.line !== s.line) {
      ctx.addIssue({
        code: "custom",
        path: ["url"],
        message: `URL anchors line ${blob.line}, not ${s.line}`,
      });
    }
  });
export type PartSource = z.output<typeof partSourceSchema>;

/** Interaction states a part can be captured in. */
export const PART_STATES = [
  "default",
  "hover",
  "focus",
  "open",
  "filled",
  "empty",
  "loading",
  "error",
  "disabled",
  "selected",
] as const;
export type PartState = (typeof PART_STATES)[number];

/** States reached by a person acting on the part (the gate wants at least one besides default). */
export const INTERACTIVE_STATES: readonly PartState[] = [
  "hover",
  "focus",
  "open",
  "filled",
  "selected",
];

export const partStateSchema = z
  .object({
    state: z.enum(PART_STATES),
    /** Screenshot variants the state was captured in. */
    variants: z
      .array(z.enum(SCREEN_VARIANTS))
      .min(1)
      .max(3)
      .refine((v) => new Set(v).size === v.length, "Repeated variant"),
    /** What changes in this state, or how it was reached. */
    note: z.string().trim().min(3).max(200).optional(),
    /**
     * The part's box in this state's screenshot, when it differs from the part's own (an open
     * menu is taller than its trigger). Relative 0–1, like `PartBox`; capture measures it.
     */
    box: partBoxSchema.optional(),
    boxPhone: partBoxSchema.optional(),
  })
  .strict();
export type PartStateCapture = z.output<typeof partStateSchema>;

/**
 * One state of a part cut out of its screenshot in one variant, written by build-sites the same
 * way as the part's own crop. Screenshots live in git as
 * `content/<site>/<screen>.<part>.<state>.<variant>.webp`; `default` falls back to the screen's.
 */
export interface StateCrop {
  /** R2 key under `sites/`. */
  key: string;
  width: number;
  height: number;
  /** Colour at the crop's edges, for a matching stage. */
  tone: string;
}

/** A captured state as published: the capture record plus a crop per captured variant. */
export interface PublishedPartState extends PartStateCapture {
  crops: Partial<Record<ScreenVariant, StateCrop>>;
}

export const partStatesSchema = z
  .array(partStateSchema)
  .max(PART_STATES.length)
  .refine((s) => new Set(s.map((x) => x.state)).size === s.length, "Each state once");

/** A stable, kebab-case check id shared by a11y records and verification (`escape-closes`). */
export const CHECK_ID_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const keyboardCheckSchema = z
  .object({
    /** Stable id, so verification can run the same check on the original and the kit. */
    id: z.string().regex(CHECK_ID_RE, "Use a kebab-case check id, e.g. escape-closes").optional(),
    /** What was tried, e.g. "Tab reaches the trigger", "Escape closes and returns focus". */
    check: z.string().trim().min(6).max(160),
    pass: z.boolean(),
    note: z.string().trim().min(3).max(200).optional(),
  })
  .strict()
  .refine((k) => k.pass || k.note, {
    message: "A failed keyboard check needs a note saying what happened",
    path: ["note"],
  });

/** axe-core impact levels, least to most serious. */
export const AXE_IMPACTS = ["minor", "moderate", "serious", "critical"] as const;
export type AxeImpact = (typeof AXE_IMPACTS)[number];

export const axeRuleSchema = z
  .object({
    /** axe rule id, e.g. `color-contrast`, `button-name`. */
    id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Use the axe rule id, e.g. color-contrast"),
    impact: z.enum(AXE_IMPACTS),
    /** How many elements in the part violate it. */
    nodes: z.number().int().min(1).max(1000),
    /** axe's one-line help text. */
    help: z.string().trim().min(3).max(200).optional(),
  })
  .strict();
export type AxeRule = z.output<typeof axeRuleSchema>;

/** What a screen reader says after each key. `spoken: []` means it said nothing. */
export const screenReaderSchema = z
  .object({
    /** The reader and its version (`@guidepup/virtual-screen-reader@0.33.0`). */
    tool: z.string().trim().min(1).max(120),
    flow: z.string().trim().min(1).max(60),
    steps: z
      .array(z.object({ key: z.string(), spoken: z.array(z.string()).max(20) }).strip())
      .max(40),
    checkedAt: z.string().datetime(),
  })
  .strip();
export type ScreenReaderRun = z.infer<typeof screenReaderSchema>;

export const partA11ySchema = z
  .object({
    /** The ARIA role the part exposes (computed), e.g. `combobox`, `grid`, `tablist`. */
    role: z.string().trim().min(2).max(40),
    keyboard: z.array(keyboardCheckSchema).max(12).default([]),
    /**
     * axe-core run scoped to the part: how many rules were violated, which, and when. The capture
     * runs it once, on the open part in the light desktop variant; it does not cover phone or
     * dark (tools/verify runs axe per state and variant on the kit and the original).
     */
    axe: z
      .object({
        violations: z.number().int().min(0).max(500),
        /** One entry per violated rule (axe `results.violations`), most serious first. */
        rules: z.array(axeRuleSchema).max(100).optional(),
        checkedAt: z.string().datetime(),
      })
      .strict()
      .refine((a) => !a.rules || a.rules.length === a.violations, {
        message: "violations must equal the number of rules listed",
        path: ["rules"],
      })
      .refine((a) => !a.rules || new Set(a.rules.map((r) => r.id)).size === a.rules.length, {
        message: "Each axe rule once",
        path: ["rules"],
      })
      .optional(),
    /**
     * A virtual screen reader run through a keyboard flow: what it said after each key. Folded in
     * at build from A's evidence file (`content/<site>/evidence/<part>.json`).
     */
    screenReader: screenReaderSchema.optional(),
  })
  .strict();
export type PartA11y = z.output<typeof partA11ySchema>;

/** Said honestly instead of a weak match: why no installable component is close enough. */
export const noMatchSchema = z.object({ reason: z.string().trim().min(20).max(300) }).strict();
export type NoMatch = z.output<typeof noMatchSchema>;

/**
 * What a human reviewer ticks before approving a part (tools/sites/CHECKLIST.md explains each).
 * Every key must be true for the quality gate; unknown keys are rejected (typos would pass).
 */
export const REVIEW_CHECKLIST = {
  "type-correct": "The component type is what the part is, not what it looks like.",
  "box-tight": "The box hugs the part in every captured variant, with nothing of its neighbours.",
  "no-personal-data": "No real names, avatars, emails or customer data are readable in any crop.",
  "source-opened":
    "The source link opens at the pinned commit on the component that renders the part.",
  "states-seen": "Every listed state is visible in its screenshot in every listed variant.",
  "a11y-tried": "Keyboard checks were done by hand; role is the computed role, not a guess.",
  "grades-honest": "Each grade fits its definition; a stretch is adapt or no match, never close.",
  "diff-concrete": "Every diff line names a prop, behaviour or measurement, not a feeling.",
  "licence-right": "Site licence, version and repo are correct and the copy verdict reads right.",
  "built-with-sourced": "Built-with claims open on evidence that says what they claim.",
  "specs-sane": "Measured specs agree with the screenshot (theme, spacing, sizes).",
  "seed-fictional":
    "Self-hosted seed data is fictional: no real companies, brands, logos or people as records.",
  "notes-mechanism": "Style notes and why notes name mechanisms an agent can reproduce.",
} as const;
export type ReviewChecklistKey = keyof typeof REVIEW_CHECKLIST;
export const REVIEW_CHECKLIST_KEYS = Object.keys(REVIEW_CHECKLIST) as ReviewChecklistKey[];

const partReviewObject = z
  .object({
    /** Why a part is hidden or still a draft, for whoever reviews it next. */
    note: z.string().trim().max(300).optional(),
    checklist: z
      .record(z.string(), z.boolean())
      .superRefine((c, ctx) => {
        for (const key of Object.keys(c)) {
          if (!(key in REVIEW_CHECKLIST)) {
            ctx.addIssue({
              code: "custom",
              path: [key],
              message: `Unknown checklist item "${key}"`,
            });
          }
        }
      })
      .optional(),
    /** Who reviewed it: a GitHub handle or a name. */
    by: z.string().trim().min(2).max(60).optional(),
    at: z.string().datetime().optional(),
  })
  .strict()
  .refine(
    (r) => [r.checklist, r.by, r.at].every((v) => v === undefined) || (r.checklist && r.by && r.at),
    {
      message: "A review needs checklist, by and at together",
    },
  );

/**
 * A part's review. Old content stored only a note (`"review": "too generic"`): a string still
 * parses, as `{ note }`, and `check --fix` writes it back in the object form.
 */
export const partReviewSchema = z.preprocess(
  (v) => (typeof v === "string" ? { note: v } : v),
  partReviewObject,
);
export type PartReview = z.output<typeof partReviewObject>;

/**
 * What a self-hosted capture was seeded with. `fictional` is an attestation that can only be true:
 * real companies, brands, logos or people as records read as customer data and use their marks.
 */
export const siteSeedSchema = z
  .object({
    /** The dataset, e.g. "Twenty dev seed, company names and logos replaced with fictional ones". */
    description: z.string().trim().min(10).max(300),
    fictional: z.literal(true),
  })
  .strict();
export type SiteSeed = z.output<typeof siteSeedSchema>;

/**
 * Well-known real brands that must not appear as records in seed data (Twenty's stock seed uses
 * several). Case-sensitive, so UI words ("linear progress") pass. A guard for the text we can
 * read (labels, notes); screenshots still need the human check.
 */
export const REAL_BRANDS =
  /\b(Airbnb|Anthropic|Linear|Stripe|Vercel|Google|Alphabet|Apple|Microsoft|Amazon|Facebook|Instagram|WhatsApp|Netflix|Spotify|Uber|Lyft|Slack|Notion|Figma|GitHub|GitLab|OpenAI|Salesforce|HubSpot|Shopify|Twitter|Tesla|Nvidia|NVIDIA|Dropbox|Atlassian|Intercom|Qonto|Sequoia|Y Combinator)\b/;

/** The stored outcome of the quality gate (per part, and rolled up per site), written by build. */
export interface GateOutcome {
  pass: boolean;
  /** `rule: message`, e.g. "source: self-hosted part without source". Empty when it passes. */
  failures: string[];
  checkedAt: string;
}

/** Checklist items not ticked (missing or false). Empty means the checklist passes. */
export function checklistGaps(review: PartReview | null | undefined): ReviewChecklistKey[] {
  return REVIEW_CHECKLIST_KEYS.filter((k) => review?.checklist?.[k] !== true);
}

// --- Spec sanity -------------------------------------------------------------------------------

/** sRGB relative luminance (WCAG), 0–1. */
export function relativeLuminance(hex: string): number {
  const n = Number.parseInt(hex.replace("#", ""), 16);
  const channel = (v: number) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return (
    0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255)
  );
}

/** WCAG contrast ratio between two #rrggbb colours (1–21). */
export function contrastRatio(a: string, b: string): number {
  const [hi, lo] = [relativeLuminance(a), relativeLuminance(b)].sort((x, y) => y - x) as [
    number,
    number,
  ];
  return (hi + 0.05) / (lo + 0.05);
}

/** Theme a background colour implies: dark below the luminance of mid grey (#777). */
export function themeOfBackground(hex: string): ScreenTheme {
  return relativeLuminance(hex) < 0.18 ? "dark" : "light";
}

/**
 * Measured specs that contradict the screenshot or themselves, as reviewer-facing sentences.
 * `theme` is the theme the specs were measured on (the light capture's measured theme). A value
 * explained in `specs.notes[key]` is accepted as is.
 */
export function specsSanity(specs: ScreenSpecs, theme: ScreenTheme | null): string[] {
  const problems: string[] = [];
  const noted = (key: keyof ScreenSpecs) => Boolean(specs.notes?.[key as SpecKey]);
  const palette = specs.palette;
  if (palette && theme && !noted("palette")) {
    const implied = themeOfBackground(palette.background);
    if (implied !== theme) {
      problems.push(
        `palette.background ${palette.background} reads ${implied}, but the capture is ${theme}`,
      );
    }
  }
  if (palette && !noted("palette")) {
    const ratio = contrastRatio(palette.text, palette.background);
    if (ratio < 3) {
      problems.push(
        `palette.text ${palette.text} on ${palette.background} is ${ratio.toFixed(1)}:1; body text was probably mis-measured`,
      );
    }
  }
  if (specs.spacing?.length && !noted("spacing")) {
    const values = [...specs.spacing].sort((a, b) => a - b);
    for (const v of values) {
      if (!Number.isInteger(v)) problems.push(`spacing ${v}px is fractional`);
      else if (specs.grid && v % specs.grid !== 0 && v > specs.grid) {
        problems.push(`spacing ${v}px is off the declared ${specs.grid}px grid`);
      } else if (!specs.grid && v > 16 && v % 4 !== 0) {
        problems.push(`spacing ${v}px is not a multiple of 4: a one-off offset, not a step`);
      }
    }
    const [second, largest] = values.slice(-2);
    if (largest !== undefined && second !== undefined && largest > 32 && largest > second * 2.5) {
      problems.push(
        `spacing ${largest}px is ${(largest / second).toFixed(1)}× the next step: a layout gutter, not a spacing step`,
      );
    }
  }
  if (specs.typeSizes?.length && !noted("typeSizes")) {
    for (const v of specs.typeSizes) {
      if (v < 9 || v > 72) problems.push(`type size ${v}px is outside 9–72px`);
    }
  }
  if (specs.controlHeight !== undefined && !noted("controlHeight")) {
    if (specs.controlHeight < 16 || specs.controlHeight > 64) {
      problems.push(`control height ${specs.controlHeight}px is outside 16–64px`);
    }
  }
  if (specs.radius?.length && !noted("radius")) {
    for (const v of specs.radius) if (v > 32) problems.push(`radius ${v}px is outside 0–32px`);
  }
  return problems;
}

export {
  baseSpdx,
  type CopyVerdict,
  canCopyIntoClosedSource,
  copyVerdict,
} from "./licence.ts";

// ---------------------------------------------------------------------------------------------
// Teardowns phase 0: kits (installable code), verification (behaviour + visual results against
// the kit), DESIGN.md per site, and the legacy flag for public captures without source.

/** How a kit came to be: the product's own code made standalone, or a clean-room rebuild. */
/** A one-line kit instruction (wiring, theme): plain text, no line breaks. */
const kitLine = z
  .string()
  .trim()
  .min(10)
  .max(200)
  .refine((v) => !v.includes("\n"), "One line");

export const KIT_KINDS = ["extracted", "rebuild"] as const;
export type KitKind = (typeof KIT_KINDS)[number];

/** A registry item URL: https, or http on localhost for local development. */
const registryUrl = z
  .string()
  .url()
  .refine(
    (u) => u.startsWith("https://") || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//.test(u),
    "Use an https URL (http only on localhost)",
  );

const repoRelative = z
  .string()
  .trim()
  .min(1)
  .max(300)
  .refine((p) => !p.startsWith("/") && !p.split("/").includes(".."), "Use a relative path");

/** One layout of a kit's poster: where the preview looks in the demo, and its two pictures. */
const kitPosterSchema = z
  .object({
    vw: z.number().int().min(1).max(4000),
    vh: z.number().int().min(1).max(4000),
    x: z.number().int().min(0),
    y: z.number().int().min(0),
    w: z.number().int().min(1),
    h: z.number().int().min(1),
    width: z.number().int().min(1),
    clipped: z.boolean(),
    /** Repo-relative file in records, stored image key once built. */
    light: repoRelative,
    dark: repoRelative,
  })
  .strict();

/** Screenshots of the running kit, shown until the live demo is ready (tools/kits/posters). */
export const kitPreviewSchema = z
  .object({ desktop: kitPosterSchema, phone: kitPosterSchema })
  .strict();
export type KitPreview = z.infer<typeof kitPreviewSchema>;

/**
 * The installable version of a part (a shadcn registry item). An `extracted` kit is the
 * product's own code, so the product's licence must allow it and the kit keeps that licence.
 * A `rebuild` is written clean-room from a spec by someone who never saw the source; it carries
 * Kesai's own licence and may build on a catalogue component (`basis`).
 */
export const partKitSchema = z
  .object({
    kind: z.enum(KIT_KINDS),
    /** The kit's own licence (SPDX). */
    licence: spdxSchema,
    /** For a rebuild: the catalogue component it builds on (`app.previews` `<lib>/<item>`). */
    basis: z
      .object({ library: slugSchema, item: z.string().trim().min(1).max(120) })
      .strict()
      .optional(),
    /** The shadcn registry item JSON. */
    registryUrl,
    /**
     * The item's path on any registry host, `r/<site>/<part>.json`: compose it with another
     * origin (a mirror, a local registry) instead of parsing `registryUrl`.
     */
    registryPath: z
      .string()
      .regex(/^r\/[a-z0-9][a-z0-9-]*\/[a-z0-9][a-z0-9-]*\.json$/, "Use r/<site>/<part>.json")
      .optional(),
    /** e.g. `npx shadcn@latest add https://kits.kesai.dev/twenty/command-menu.json` */
    installCmd: z.string().trim().min(8).max(300),
    /** Files the item installs, relative to the consuming project. */
    files: z.array(repoRelative).min(1).max(40),
    /** Original failures the kit fixes: `check` is a verification check id. */
    fixes: z
      .array(
        z
          .object({
            check: z.string().trim().min(2).max(80),
            note: z.string().trim().min(6).max(200),
          })
          .strict(),
      )
      .max(30)
      .default([]),
    /** Credit line shipped with the kit ("Based on Twenty (AGPL-3.0) …" / "From Excalidraw …"). */
    credit: z.string().trim().min(10).max(300),
    /** One line on hooking it up: "Pass onRun to CommandMenu; items dispatch kesai:run by default". */
    wiring: kitLine.optional(),
    /** One line on theming: "Twenty's look scoped to the part; set data-kesai-theme="host" …". */
    theme: kitLine.optional(),
    /** Clean-room evidence: the spec the builder worked from, and that they never saw the source. */
    cleanRoom: z
      .object({ specPath: repoRelative, builderSawSource: z.literal(false) })
      .strict()
      .optional(),
    /**
     * The product's files the kit was extracted from (extracted kits), repo-relative at the
     * site's pinned commit. The per-file licence check reads these.
     */
    sourceFiles: z.array(repoRelative).max(60).optional(),
    /**
     * Code from outside the product's repo that the kit copies or adapts (e.g. a design-system
     * package's calendar styles), with its own licence. The site's licence scan cannot see it, so
     * it is declared here and the gate checks each licence.
     */
    thirdParty: z
      .array(
        z
          .object({
            /** npm package name, e.g. `@umami/react-zen`. */
            package: z.string().trim().min(1).max(214),
            /** The exact version copied from. */
            version: z.string().trim().min(1).max(60),
            licence: spdxSchema,
            /** What was taken: "Calendar, CalendarDayButton, button and toggle styles". */
            note: z.string().trim().min(6).max(200).optional(),
          })
          .strict(),
      )
      .max(20)
      .optional(),
    /**
     * The kit's hash (`@cc/core/kit-hash`, recipe kh1), computed by build-sites from the current
     * item files; never authored. The gate compares it with the verification's `kitHash`.
     */
    hash: z
      .string()
      .regex(/^kh1:sha256:[0-9a-f]{64}$/)
      .optional(),
    /** Added by build-sites from the kit's captured posters; never authored. */
    preview: kitPreviewSchema.optional(),
  })
  .strict()
  .superRefine((k, ctx) => {
    if (k.kind === "rebuild" && !k.cleanRoom) {
      ctx.addIssue({
        code: "custom",
        path: ["cleanRoom"],
        message: "A rebuild needs clean-room evidence (specPath, builderSawSource: false)",
      });
    }
    if (k.kind === "extracted" && k.cleanRoom) {
      ctx.addIssue({
        code: "custom",
        path: ["cleanRoom"],
        message: "An extracted kit is the original code, not a clean-room rebuild",
      });
    }
    if (k.kind === "extracted" && !k.sourceFiles?.length) {
      ctx.addIssue({
        code: "custom",
        path: ["sourceFiles"],
        message: "An extracted kit lists the product files it came from",
      });
    }
    if (k.kind === "rebuild" && k.sourceFiles?.length) {
      ctx.addIssue({
        code: "custom",
        path: ["sourceFiles"],
        message: "A clean-room rebuild contains none of the product's files",
      });
    }
    if (k.kind === "extracted" && k.basis) {
      ctx.addIssue({ code: "custom", path: ["basis"], message: "Only a rebuild has a basis" });
    }
    if (!copyVerdict(k.licence).canCopyIntoClosedSource) {
      ctx.addIssue({
        code: "custom",
        path: ["licence"],
        message: `A kit must be usable in closed-source apps; ${k.licence} is not`,
      });
    }
    if (new Set(k.fixes.map((f) => f.check)).size !== k.fixes.length) {
      ctx.addIssue({ code: "custom", path: ["fixes"], message: "Each check once" });
    }
  });
export type PartKit = z.output<typeof partKitSchema>;

const checkId = z.string().regex(CHECK_ID_RE, "Use a kebab-case check id, e.g. escape-closes");

/** How a run's results were obtained: run now, or transcribed from an earlier capture. */
export const VERIFICATION_ORIGINS = ["live", "recorded"] as const;

/** One kit render per state and variant (E's `kit-<state>-<variant>.webp`); `key` once stored. */
export const kitRenderSchema = z
  .object({
    state: z.enum(PART_STATES),
    variant: z.enum(SCREEN_VARIANTS),
    key: z.string().trim().min(1),
    /** The render's size in px, set by build-sites from the file so a page lays it out as is. */
    width: z.number().int().positive().optional(),
    height: z.number().int().positive().optional(),
  })
  .strict();
export type KitRender = z.output<typeof kitRenderSchema>;

/** What a verification run was against: the kit, or the original product (same checks). */
export const VERIFICATION_TARGETS = ["kit", "original"] as const;

/** How a behaviour check ran. */
export const CHECK_KINDS = ["keyboard", "axe"] as const;
/** The lowest size score a kit may have and still count as a match for the original. */
export const KIT_SIZE_MIN = 0.95;
const cssSize = z.object({ w: z.number().positive(), h: z.number().positive() }).strict();

const verificationRunSchema = z
  .object({
    behaviour: z
      .object({
        passed: z.number().int().min(0),
        total: z.number().int().min(0),
        checks: z
          .array(
            z
              .object({
                id: checkId,
                pass: z.boolean(),
                note: z.string().trim().min(3).max(300).optional(),
                /** How the check ran: a keyboard script, or an axe rule. */
                kind: z.enum(CHECK_KINDS).optional(),
              })
              .strict(),
          )
          .max(200),
      })
      .strict()
      .superRefine((b, ctx) => {
        if (b.total !== b.checks.length) {
          ctx.addIssue({ code: "custom", path: ["total"], message: "total must equal checks" });
        }
        if (b.passed !== b.checks.filter((c) => c.pass).length) {
          ctx.addIssue({ code: "custom", path: ["passed"], message: "passed must count passes" });
        }
        if (new Set(b.checks.map((c) => c.id)).size !== b.checks.length) {
          ctx.addIssue({ code: "custom", path: ["checks"], message: "Each check id once" });
        }
        for (const [i, c] of b.checks.entries()) {
          if (!c.pass && !c.note) {
            ctx.addIssue({
              code: "custom",
              path: ["checks", i, "note"],
              message: "A failed check needs a note",
            });
          }
        }
      }),
    visual: z
      .object({
        /** 0–1 similarity of the kit to the original, over all states and variants. */
        score: z.number().min(0).max(1),
        perState: z
          .array(
            z
              .object({
                state: z.enum(PART_STATES),
                variant: z.enum(SCREEN_VARIANTS),
                score: z.number().min(0).max(1),
                /**
                 * `false`: the kit could not be driven into this state. It scores 0 (and stays in
                 * the mean), and `note` says why, so a page can say "Not reached".
                 */
                reached: z.literal(false).optional(),
                note: z.string().trim().min(3).max(300).optional(),
              })
              .strict()
              .superRefine((x, ctx) => {
                if (x.reached === false && !x.note) {
                  ctx.addIssue({
                    code: "custom",
                    path: ["note"],
                    message: "Say why it was not reached",
                  });
                }
                if (x.reached === false && x.score !== 0) {
                  ctx.addIssue({
                    code: "custom",
                    path: ["score"],
                    message: "An unreached state scores 0",
                  });
                }
              }),
          )
          .max(40)
          .refine(
            (s) => new Set(s.map((x) => `${x.state}.${x.variant}`)).size === s.length,
            "Each state and variant once",
          ),
        /** States the capture lists that have no original screenshot to compare against. */
        missing: z
          .array(
            z
              .object({
                state: z.enum(PART_STATES),
                variant: z.enum(SCREEN_VARIANTS),
                why: z.string().trim().min(3).max(300),
              })
              .strict(),
          )
          .max(40)
          .optional(),
        /**
         * How close the kit's rendered size is to the original's, in CSS px; separate from the
         * look score. The gate fails a score under KIT_SIZE_MIN.
         */
        size: z
          .object({
            score: z.number().min(0).max(1),
            perState: z
              .array(
                z
                  .object({
                    state: z.enum(PART_STATES),
                    variant: z.enum(SCREEN_VARIANTS),
                    kit: cssSize,
                    original: cssSize,
                  })
                  .strict(),
              )
              .max(40),
          })
          .strict()
          .optional(),
      })
      .strict()
      .optional(),
    against: z.enum(VERIFICATION_TARGETS),
    /**
     * `live` (or absent): the checks were run by tools/verify. `recorded`: transcribed from a capture (the
     * keyboard checks in site.json), not re-run; pages say which.
     */
    origin: z.enum(VERIFICATION_ORIGINS).optional(),
    checkedAt: z.string().datetime(),
  })
  .strict();
export type VerificationRun = z.output<typeof verificationRunSchema>;

/**
 * Results of the behaviour checks and the visual comparison against the kit, written by
 * tools/verify to `tools/verify/results/<site>/<part>.json` and merged in by build-sites.
 * `original` is the same checks run on the product itself ("Original 7/9 · Kit 9/9").
 */
export const partVerificationSchema = verificationRunSchema
  .extend({
    against: z.literal("kit"),
    original: verificationRunSchema.extend({ against: z.literal("original") }).optional(),
    /** The hash of the kit that was measured (`@cc/core/kit-hash`); the gate compares it. */
    kitHash: z
      .string()
      .regex(/^kh1:sha256:[0-9a-f]{64}$/)
      .optional(),
    /**
     * Kit renders per state and variant. Build stores each under a content-hashed key, like crops,
     * so production shows the kit beside the original.
     */
    renders: z.array(kitRenderSchema).max(60).optional(),
  })
  .superRefine((v, ctx) => {
    if (!v.visual) {
      ctx.addIssue({ code: "custom", path: ["visual"], message: "A kit run needs a visual score" });
    }
  });
export type PartVerification = z.output<typeof partVerificationSchema>;

/** The file tools/verify writes: the verification plus its raw `runs`, which build ignores. */
export const verificationFileSchema = z
  .object({ runs: z.array(z.unknown()).optional() })
  .passthrough()
  .transform(({ runs, ...rest }) => {
    // Until tools/verify writes `origin`, a raw original run whose url says "recorded in …" was
    // transcribed from the capture, not run.
    const original = rest.original as Record<string, unknown> | undefined;
    const recorded = (runs ?? []).some(
      (r) =>
        typeof r === "object" &&
        r !== null &&
        (r as { against?: unknown }).against === "original" &&
        /^recorded\b/i.test(String((r as { url?: unknown }).url ?? "")),
    );
    if (original && original.origin === undefined && recorded) {
      return { ...rest, original: { ...original, origin: "recorded" } };
    }
    return rest;
  })
  .pipe(partVerificationSchema);

/** `DESIGN.md` path for a site, relative to its content folder (`DESIGN.md`, `design/DESIGN.md`). */
export const designMdPathSchema = repoRelative.refine(
  (p) => p.endsWith(".md"),
  "DESIGN.md must be a .md file",
);

/**
 * One plain-language sentence saying what the part is and where it sits, for cards and MCP:
 * "A search-and-run panel docked to the right edge." No trailing period required.
 */
export const PART_SUMMARY_MAX = 90;
export const partSummarySchema = z
  .string()
  .trim()
  .min(10)
  .max(PART_SUMMARY_MAX)
  .refine((s) => !s.includes("\n"), "A summary is one line");

// ---------------------------------------------------------------------------------------------
// Deep capture (A): measured values with their source and keyboard recordings (the screen-reader
// transcript lives on `a11y.screenReader`). Captured into `content/<site>/evidence/<part>.json`;
// build-sites attaches it to the part as `deep` and stores the recordings (webm + frames) under
// content-hashed keys.
// ---------------------------------------------------------------------------------------------

const isoDateTime = z.string().datetime();

const sourceLineSchema = z
  .object({
    path: z.string().trim().min(1),
    line: z.number().int().positive(),
    url: z.string().url().optional(),
  })
  .strip();

/** One computed value on one element ("panel-wrapper fontSize 13px"), linked to its source. */
export const measuredValueSchema = z
  .object({
    element: z.string().trim().min(1).max(80),
    property: z.string().trim().min(1).max(80),
    /** Computed value as read; layered shadows and font stacks run long. */
    value: z.string().trim().min(1).max(1000),
    /** The part state it was read in (`open`, `hover`), when not the default. */
    state: z.string().trim().min(1).max(40).optional(),
    variant: z.enum(SCREEN_VARIANTS).optional(),
    source: sourceLineSchema.optional(),
    /** The design token it comes from (`--tw-list-item-color`). */
    token: z.string().trim().min(1).max(120).optional(),
  })
  .strip();
export type MeasuredValue = z.infer<typeof measuredValueSchema>;

/** A transition or animation: what moves, for how long, with which easing, on what trigger. */
export const measuredMotionSchema = z
  .object({
    element: z.string().trim().min(1).max(80),
    property: z.string().trim().min(1).max(120),
    durationMs: z.number().min(0).max(10_000),
    easing: z.string().trim().min(1).max(120),
    delayMs: z.number().min(0).max(10_000).optional(),
    trigger: z.string().trim().min(1).max(40),
    source: sourceLineSchema.optional(),
  })
  .strip();

/**
 * Where a measured element sits on the part's capture: its box inside the part's crop in the
 * default state, 0–1 of that crop image (`PartBox` on the crop, not on the screenshot). It is the
 * element the values were read from, so a value can be drawn where it applies. Elements the crop
 * does not show are left out.
 */
export const measuredElementSchema = z
  .object({
    element: z.string().trim().min(1).max(80),
    rect: partBoxSchema,
    variant: z.enum(SCREEN_VARIANTS),
  })
  .strip();
export type MeasuredElement = z.infer<typeof measuredElementSchema>;

export const measuredSchema = z
  .object({
    values: z.array(measuredValueSchema).max(400),
    motion: z.array(measuredMotionSchema).max(60).default([]),
    /** Optional: captures taken before element boxes were recorded have none. */
    elements: z.array(measuredElementSchema).max(240).optional(),
    checkedAt: isoDateTime,
  })
  .strip();

/** A keyboard flow recorded as video: the keys pressed, in order, each with what it shows. */
export const recordingSchema = z
  .object({
    flow: z.string().trim().min(1).max(60),
    /** The webm, relative to the site's content folder (published: its storage key). */
    file: z.string().trim().min(1),
    /** Still frames of the flow, same convention as `file`. */
    frames: z.array(z.string().trim().min(1)).max(40).default([]),
    steps: z
      .array(z.object({ key: z.string(), note: z.string().trim().max(200).optional() }).strip())
      .max(40),
    variant: z.enum(SCREEN_VARIANTS),
    durationMs: z.number().min(0).max(120_000).optional(),
  })
  .strip();
export type Recording = z.infer<typeof recordingSchema>;

export const partDeepSchema = z
  .object({
    capturedAt: isoDateTime.optional(),
    measured: measuredSchema.optional(),
    recordings: z.array(recordingSchema).max(10).default([]),
  })
  .strip();
/** Deep capture on a part. In the database `file` and `frames` are storage keys. */
export type PartDeep = z.infer<typeof partDeepSchema>;

export interface PartEvidence {
  /** Measured values and recordings; null when the file has none. */
  deep: PartDeep | null;
  /** Goes on the part's `a11y.screenReader`; null when the file has none. */
  screenReader: ScreenReaderRun | null;
}

/**
 * A's evidence file (`content/<site>/evidence/<part>.json`) → what the contract keeps of it. The
 * file carries more (states, keyboard, axe) that already has its own fields.
 */
export function evidenceOf(raw: unknown): PartEvidence {
  if (typeof raw !== "object" || raw === null) return { deep: null, screenReader: null };
  const e = raw as Record<string, unknown>;
  const hasDeep = Boolean(e.measured) || (Array.isArray(e.recordings) && e.recordings.length > 0);
  return {
    deep: hasDeep
      ? partDeepSchema.parse({
          capturedAt: e.deepCapturedAt ?? e.capturedAt,
          measured: e.measured,
          recordings: e.recordings ?? [],
        })
      : null,
    screenReader: e.screenReader ? screenReaderSchema.parse(e.screenReader) : null,
  };
}

/** Screen-reader steps that do not say which key was pressed (their transcript is unreadable). */
export function unnamedScreenReaderSteps(a11y: PartA11y | null | undefined): number[] {
  return (a11y?.screenReader?.steps ?? []).flatMap((s, i) => (s.key.trim() ? [] : [i + 1]));
}

/**
 * A part captured the old way: a public page with no source, no states or no accessibility
 * record. Pages and MCP hide legacy parts unless asked; they are not teardowns.
 */
export function isLegacyPart(part: {
  source?: unknown;
  states?: readonly unknown[] | null;
  a11y?: unknown;
}): boolean {
  return !part.source || !part.states?.length || !part.a11y;
}
