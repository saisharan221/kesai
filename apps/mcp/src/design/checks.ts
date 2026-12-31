// check_design scoring: pure functions over the audit JSON (audit.ts) or an agent self-report.
// No I/O, no clock: the same input always gives the same findings, so it is unit-testable and
// cheap enough to run on every call inside the Worker.

import {
  type Aggressiveness,
  type Mode,
  PATTERN_GUIDES,
  type Pattern,
  PLAYBOOK_VERSION,
  SELF_CHECK,
} from "@cc/core/design-playbook";
import { AUDIT_VERSION } from "./audit.ts";

// ---------------------------------------------------------------------------------------------
// Inputs

type Pair = [number, number];

/** Shape of the JSON string returned by AUDIT_SCRIPT. Every field may be missing (self-report). */
export interface AuditReport {
  v: string;
  /** Reproduction surfaces ([data-kesai-reproduction]) the audit left out; share in ‰ of text. */
  scope?: { reproduction?: { regions: number; names: string[]; share: number } };
  url: string;
  title: string;
  vp: { w: number; h: number };
  theme: "light" | "dark";
  textChars: number;
  truncated: boolean;
  type: {
    sizes: Pair[];
    weights: Pair[];
    families: [string, number][];
    bodyPx: number | null;
    h1Px: number | null;
    small: number;
    smallExamples: string[];
    upper: number;
    mono: number;
    serifHeadings: number;
    italicDisplay: number;
    tightBody: number;
    tightLeading: number;
    twoTone: number;
    accentWord: number;
    h1Share: number;
    titleCase: number;
    /** The five largest text sizes on the page with their text (audit v3). */
    largest: [number, string][];
    /** Self-reported counts when no DOM audit was run. */
    reportedDistinctSizes?: number;
    reportedSmallestPx?: number;
  };
  text: {
    centered: number;
    flush: number;
    slogans: number;
    arrowLinks: number;
    heroPill: string | null;
    eyebrows: number;
    eyebrowExamples: string[];
    indices: number;
    /** Section headings (h2/h3) with a one-sentence explainer under them. */
    explainers?: number;
    explainerExamples?: string[];
    subStacks: number;
    subExamples: string[];
    echoes: number;
    paragraphs: number;
    longLines: number;
    longLineExamples?: string[];
    hype: string[];
    fake: string[];
    emDash: number;
    words: number;
  };
  color: {
    families: { f: string; uses: number; area: number; text: number }[];
    reportedAccentCount?: number;
  };
  gradients: { n: number; area: number; text: number; purple: boolean; families: string[] };
  effects: {
    borderShadow: number;
    hardShadows: number;
    loops: number;
    shadows: number;
    distinctShadows: number;
    glows: number;
    glowExamples?: string[];
    glass: number;
    textGlow: number;
    blobs: number;
    patternBg: number;
    infinite: number;
    entrance: number;
    revealHidden: number;
    slowTransitions: number;
  };
  shape: {
    surfaces: number;
    pills: number;
    radius: Pair[];
    topRadiusShare: number;
    /** Radii of controls and containers; ctl/box: [count, pills]. */
    roles?: { controls: Pair[]; containers: Pair[]; ctl: Pair; box: Pair };
    /** Children in a parent's tight corner whose radius isn't concentric. */
    offCorner?: number;
    cornerEx?: string[];
    /** CSS-path examples keyed by rounded px radius. */
    radiusExamples?: Record<string, string[]>;
  };
  /** `off`: the most-used values off the 4px grid, [px, uses]; `total`: all uses (audit/10). */
  spacing: {
    values: Pair[];
    distinct: number;
    off4: number;
    off?: Pair[];
    total?: number;
    /** Every distinct value with its uses (audit/12). */
    all?: Pair[];
    off4Examples?: string[];
  };
  frames: {
    n: number;
    nested: number;
    nestedData: number;
    examples: string[];
    cardedShare: number;
    fieldCards: number;
  };
  marks: {
    sepDots: number;
    statusDots: number;
    bareDots: number;
    dotExamples: string[];
    stripes: number;
    stripeExamples: string[];
    hairlines: number;
    iconTiles: number;
    tileExamples: string[];
    bulletIcons: number;
    steppers: number;
    bareDeltas: number;
    deltaExamples: string[];
    emoji: number;
    emojiExamples: string[];
    sparkles: number;
  };
  badges: { n: number; hues: number; inRows: number; hype: number; examples: string[] };
  grids: { n: number; w: number; h: number; kind: "kpi" | "feature" | "card"; fold: boolean }[];
  deadBand: { share: number; px: number };
  buttons: { n: number; maxWords: number; long: string[]; unnamed: number; genericCtas: number };
  tables: { numeric: number; tabular: number; mixedCols: number };
  contrast: {
    checked: number;
    fails: number;
    greyOnTint: number;
    worst: { t: string; r: number; px: number }[];
    /** APCA (W3 0.0.98G): text under Lc 45 (body) / Lc 30 (large or bold); share in ‰ (audit/12). */
    apca?: { low: number; share: number; examples: string[] };
  };
  targets: {
    n: number;
    under24: number;
    under44: number;
    examples: string[];
    examples44?: string[];
  };
  focus: {
    tested: number;
    none: number;
    fv: boolean;
    examples: string[];
    unverified?: number;
    unverifiedExamples?: string[];
  };
  fold: {
    buttons: string[];
    /** First-viewport `#section` links: [label, buttons in the section it jumps to] (audit v8). */
    anchors: [string, string][];
    filled: number;
    headings: string[];
    firstControlY: number;
    summaryCardsH: number;
    gradientShare: number;
    /** Self-reported primary action visibility when no DOM audit was run. */
    primaryActionVisible?: boolean;
  };
  style: {
    warmNeutralBg: boolean;
    bigImages: number;
    lucide: number;
    svgIcons: number;
    landingTemplate: number;
    dashboardTemplate: number;
  };
  /** Visual focal points, canvas/video/SVG media, marquee tracks, and reduced-motion coverage (audit v8). */
  visuals?: {
    canvases: number;
    canvasArea: number;
    videos: number;
    largeSvgs: number;
    mediumImages?: number;
    mediaCount: number;
    marqueeTracks: number;
    reducedMotionSafe: boolean | null;
    totalSections: number;
    mediaSections: number;
  };
  layout: {
    overflowX: boolean;
    overflowXBy: number;
    overflowXExamples: string[];
    overflowText: number;
    overflowTextExamples: string[];
    flushCards: number;
    brokenImages: number;
    brokenImageExamples: string[];
    distorted: number;
    distortedExamples: string[];
    cropped: number;
    croppedExamples: string[];
    crushed: number;
    crushedExamples: string[];
  };
  /** Things drawn over other things (audit v2). Examples carry CSS paths and page rects. */
  overlap: {
    sampled: number;
    text: number;
    textExamples: string[];
    /** Fixed/sticky bars not anchored to a viewport edge that covered text (audit v3). */
    floatingBars: number;
    boxes: number;
    boxExamples: string[];
    seams: number;
    seamExamples: string[];
  };
  /** Content cut off by its container (audit v2). */
  clip: {
    text: number;
    textExamples: string[];
    scrollNoCue: number;
    scrollCued: number;
    scrollExamples: string[];
    /** SVG chart labels cut by the chart's bounds / within 2px of its edge (audit v3). */
    chartCut: number;
    chartEdge: number;
    /** Charts (SVG/canvas) drawn past the card that holds them. */
    chartSpill?: number;
    /** Chart labels overlapping each other; chart labels sitting on a plotted data line. */
    chartCollide?: number;
    chartOnLine?: number;
    chartExamples: string[];
  };
  /** Lists of entities (customers, channels, apps, people) with no visual mark on any row. */
  entities?: { unmarked: number; same?: number; colours?: number; examples: string[] };
  /** Price figures: [left, page top, font px, text] (audit v4). */
  prices: [number, number, number, string][];
  /** Ellipsis / line-clamp that cuts text with no title, tooltip or link to it (audit v3). */
  truncation: { n: number; identity: number; examples: string[] };
  resources: { failed: number; examples: string[] };
  headings: { skipped: number; rhythm: number; stragglers: number; examples?: string[] };
  /** Readability (audit v8): measure, label columns, repeats, empty-state truth, media, panels. */
  read: {
    measure: { over: number; max: number; examples: string[] };
    labelGap: { rows: number; wide: number; max: number; examples: string[] };
    repeats: { n: number; examples: string[] };
    emptyClaims: { n: number; examples: string[] };
    media: { bands: number; blur: number; examples: string[] };
    panels: { crammed: number; examples: string[] };
    disclosure: { n: number; vague: number; examples: string[] };
    commands: { n: number; wraps: number; noCopy: number; examples: string[] };
  };
  polish: {
    justified: number;
    cramped: number;
    crampedExamples?: string[];
    bounce: number;
    wideTrack: number;
    halos: number;
    blobShapes: number;
  };
  /** Visual quality (audit/12): borders, rhythm, image scale, alignment, heading breaks, DOM order. */
  quality?: {
    ghostBorders: number;
    ghostFields: number;
    ghostExamples: string[];
    rhythm: { gaps: number[]; near: number; examples: string[] };
    thumbs: number;
    thumbExamples: string[];
    align: { near: number; examples: string[] };
    headings: { widows: number; orphans: number; examples: string[] };
    focusDom: { positiveTabindex: number; reordered: number; examples: string[] };
  };
  /** The screenshot probe (tools/design --probe / --matrix): real input and pixels. */
  probe?: {
    v: string;
    reducedMotion: boolean;
    /** Share of the control's pixels that change from rest, per state. */
    states: {
      tested: number;
      deltas: {
        desc: string;
        kind: "button" | "link" | "field" | "tab";
        hover: number;
        focus: number;
        active: number;
      }[];
    };
    focusOrder: { stops: number; backward: number; examples: string[] };
    focal: { candidates: number; top: { desc: string; share: number }[]; ratio: number | null };
    blowout: { n: number; examples: string[] };
    /** Stills ≥200×120 that are ≥98.5% one flat colour: an off-frame or failed capture. */
    stills?: { checked: number; blank: number; examples: string[] };
    motion: { n: number; examples: string[] } | null;
  };
  /** The design-lead gate (audit/12): defects a reviewer caught that earlier rules passed. */
  gate?: {
    /** h2s under 1.25× body (or, when ≥600 weight, under body + 2px). */
    flatHeads: { n: number; same?: number; h2: number; body: number; examples: string[] };
    /** Characters under 13px, with `size selector "text"` examples. */
    sub13: { chars: number; examples: string[] };
    /** Copyable text (code, or beside a Copy control) cut by its box. */
    cutCopy: { n: number; examples: string[] };
    cutCaptions: { n: number; examples: string[] };
    /** Two images shown as a pair whose natural sizes differ by 1–30%. */
    pairs: { n: number; examples: string[] };
    /** Panels within 0.04 OKLCH L of what's behind them with no visible edge. */
    surfaces: { n: number; examples: string[] };
    /** First-viewport filled CTAs that are in-page anchors: [label, px to the target]. */
    jumps: [string, number][];
    /** First-viewport primary fills (an accent, or far from the page background). */
    filled: number;
    farControls: { n: number; examples: string[] };
    /** Label/value lists in one column; xs = where each list's values start. */
    labelCols: { lists: number; xs: number[] };
    twice: { n: number; examples: string[] };
    /** Filled CTAs under 44px tall. */
    primary44: { n: number; examples: string[] };
    /** What the page says about its own data, for the cross-page pass. */
    claims: { empty: string[]; counts: [number, string][]; items: number };
  };
  coverage?: { textElements: number; contrastChecked: number };
  shadowRoots?: number;
}

type DeepPartial<T> = T extends (infer U)[]
  ? DeepPartial<U>[]
  : T extends object
    ? { [K in keyof T]?: DeepPartial<T[K]> }
    : T;
export type Audit = DeepPartial<AuditReport>;

/** What an agent without a browser can still measure from screenshots and code. */
export interface SelfReport {
  viewport?: "desktop" | "tablet" | "phone";
  theme?: "light" | "dark";
  distinctFontSizes?: number;
  smallestTextPx?: number;
  accentColors?: number;
  nestedFrames?: number;
  dotSeparators?: number;
  accentStripes?: number;
  iconTiles?: number;
  sameSizeCardRows?: number;
  eyebrows?: number;
  gradients?: "none" | "subtle" | "purple" | "text";
  glows?: number;
  maxButtonWords?: number;
  numericTabular?: boolean;
  primaryActionVisible?: boolean;
  contrastFails?: number;
  /** Text or blocks covered by / colliding with other elements. */
  overlaps?: number;
  /** Text cut off by its container, or tables scrolling with no visible cue. */
  clippedText?: number;
}

/** One console message from the agent's browser (Playwright `page.on("console")`, DevTools). */
export type ConsoleEntry =
  | string
  | { type?: string; level?: string; text?: string; message?: string; url?: string };

/** The one distinctive decision for this screen (playbook v3, Character step). */
export interface CharacterSpec {
  /** What it is, in a sentence: from the domain or a reference's mechanism, not decoration. */
  decision: string;
  reason?: string;
  /** Text of the figure that should be the largest type, when the decision is about scale. */
  hero?: string;
  /** #rrggbb the decision relies on, when it is about colour. */
  accent?: string;
}

/** The design's one shape style (playbook v3.2, Shape step). */
export interface ShapeSpec {
  style: "sharp" | "middle" | "round";
  /** The radii the style uses, px (pills aside), largest first; checked by spec-radius. */
  radii?: number[];
  /** Optional per-role radii (px) for controls (buttons, inputs, tabs). */
  controlRadii?: number[];
  /** Optional per-role radii (px) for containers (cards, panels, dialogs). */
  containerRadii?: number[];
  /** Where the style comes from: a named reference (`site/screen`), the user's direction or a product trait. */
  from?: string;
  reason?: string;
}

/** One placement decision and the reference it comes from (playbook v3.4, Composition step). */
export interface CompositionDecision {
  decision: string;
  from?: string;
}

/** Brand tokens preserved across bold/overhaul redesigns so real identity is not stripped. */
export interface ProtectedBrand {
  palette?: string[];
  imagery?: string;
  radius?: number[];
  surface?: string;
  reason?: string;
}

export interface Specs {
  character?: CharacterSpec;
  shape?: ShapeSpec;
  composition?: CompositionDecision[];
  protectedBrand?: ProtectedBrand;
  typeSizes?: number[];
  spacing?: number[];
  radius?: number[];
  accentCount?: number;
  fontFamilies?: string[];
  density?: "dense" | "balanced" | "airy";
}

export interface Dials {
  density?: "dense" | "balanced" | "airy";
  expression?: "quiet" | "balanced" | "expressive";
  theme?: "light" | "dark" | "both";
  shape?: "sharp" | "soft" | "round";
}

export interface CheckInput {
  /**
   * `design` (default): an agent designing a screen, so the process inputs (references,
   * character, shape, composition, decisions) are required. `page`: auditing an existing page
   * (CI, a route sweep), where only the measurements decide the verdict.
   */
  review?: "design" | "page";
  audits?: string[];
  selfReport?: SelfReport;
  pattern?: Pattern;
  mode?: Mode;
  aggressiveness?: Aggressiveness;
  dials?: Dials;
  specs?: Specs;
  primaryAction?: string | string[];
  references?: string[];
  states?: string[];
  screens?: string[];
  /** Screen `url title` descriptors already audited in earlier calls of this session. */
  auditedScreens?: string[];
  decisions?: string[];
  exceptions?: string[];
  verbose?: boolean;
  /** Whether a human approved the visual direction before coding (`user` | `none`). */
  approvedBy?: "user" | "none";
  /** Console output the agent captured while rendering (errors, warnings, page errors). */
  console?: ConsoleEntry[];
  /**
   * The smallest text size allowed, px. Default: 13 on websites, 12 in apps; Kesai's own UI
   * (`--ui-tokens`) is 13. A declared type scale never lowers it.
   */
  textFloorPx?: number;
  /**
   * Kesai's own UI (`--ui-tokens`): the house rules are contracts. Text floor 13px and section
   * headings that sit level with body text fail instead of warn.
   */
  house?: boolean;
  /** References resolved from `references` by the tool (find_references records). */
  resolvedRefs?: ResolvedRef[];
  /** `references` entries that matched no find_references result. */
  unknownRefs?: string[];
  /** Exact catalog match count for `pattern` when sparse (<3), skipping reference spec-drift. */
  sparsePatternRefs?: number;
}

/** A find_references result named by the agent, with its measured specs. */
export interface ResolvedRef {
  id: string;
  name: string;
  url: string;
  specs: Specs | null;
}

/** What a reference measured for the dimension a check is about, for `lookAt`. */
const REF_DETAIL: Record<string, (s: Specs) => string | null> = {
  "type-scale": (s) =>
    s.typeSizes?.length
      ? `${s.typeSizes.length} sizes, ${[...s.typeSizes].sort((a, b) => a - b).join("/")}px`
      : null,
  "spec-type": (s) =>
    s.typeSizes?.length ? `type ${[...s.typeSizes].sort((a, b) => a - b).join("/")}px` : null,
  "min-text-size": (s) =>
    s.typeSizes?.length ? `smallest text ${Math.min(...s.typeSizes)}px` : null,
  "accent-count": (s) =>
    s.accentCount !== undefined ? `${s.accentCount} accent${s.accentCount === 1 ? "" : "s"}` : null,
  "spacing-scale": (s) => (s.spacing?.length ? `spacing ${s.spacing.join("/")}px` : null),
  "spec-spacing": (s) => (s.spacing?.length ? `spacing ${s.spacing.join("/")}px` : null),
  "uniform-shape": (s) => (s.radius?.length ? `radius ${s.radius.join("/")}px` : null),
  "spec-radius": (s) => (s.radius?.length ? `radius ${s.radius.join("/")}px` : null),
  "spec-fonts": (s) => (s.fontFamilies?.length ? `fonts ${s.fontFamilies.join(", ")}` : null),
  "tasteful-default": (s) => (s.fontFamilies?.length ? `fonts ${s.fontFamilies.join(", ")}` : null),
  "default-kit": (s) => (s.fontFamilies?.length ? `fonts ${s.fontFamilies.join(", ")}` : null),
  "spec-density": (s) => (s.density ? `${s.density}` : null),
};

// ---------------------------------------------------------------------------------------------
// Outputs

export type Status = "fail" | "warn" | "pass";

export interface Finding {
  id: string;
  status: Status;
  title: string;
  measured: string;
  fix: string;
  where?: string[];
  /** Measured evidence: selector, page rect [x,y w×h], what was found, prefixed by viewport. */
  evidence?: string[];
  lookAt?: string;
  swap?: string;
  exception?: string;
}

export interface CheckResult {
  playbook: string;
  audit: string;
  aggressiveness?: Aggressiveness;
  verdict: "fix" | "incomplete" | "pass";
  confidence: "measured" | "self-reported";
  summary: { fail: number; warn: number; pass: number; skipped: number; exitCode: 0 | 1 };
  /** Worth adding, but not withholding a pass (tablet audit; design inputs in a page review). */
  suggested?: string[];
  /** What the checks didn't judge, and why (reproduction surfaces). */
  scope?: string;
  /** The text floor the min-text-size rule used, and where it came from. */
  textFloor?: { px: number; from: "default" | "project" };
  findings: Finding[];
  /** One verdict per audited viewport and theme, when more than one was sent (breakpoint sweep). */
  byViewport?: {
    viewport: string;
    verdict: "fix" | "warn" | "pass";
    fail: string[];
    warn: string[];
  }[];
  missing: string[];
  next: string[];
  aggressivenessGuidance?: string;
  notes?: string[];
  selfCheck?: string[];
}

// ---------------------------------------------------------------------------------------------
// Context

interface Ctx {
  mode: Mode;
  pattern?: Pattern;
  dials: Dials;
  specs?: Specs;
  primaryAction?: string | string[];
  phone: boolean;
  /** Smallest allowed text, px (CheckInput.textFloorPx or the mode's default). */
  floor: number;
  /** Kesai's own UI: house rules fail. */
  house: boolean;
  /** Console entries; only set for the first audit so they're counted once. */
  console: ConsoleEntry[];
}

const STATUS_FAMILIES = new Set(["red", "green", "yellow"]);
const DEFAULT_KIT_FONTS =
  /^(inter|geist|system-ui|-apple-system|ui-sans-serif|segoe ui|roboto|helvetica|arial)$/i;

const fmt = (n: number | null | undefined, unit = ""): string =>
  n === null || n === undefined ? "n/a" : `${Math.round(n * 10) / 10}${unit}`;
const list = (xs: (string | number)[] | undefined, n = 3): string =>
  (xs ?? []).slice(0, n).join(", ");

/** Accent families that carry visible colour (not one-off specks), split into brand vs status. */
export function accentFamilies(a: Audit): { brand: string[]; status: string[] } {
  const brand: string[] = [];
  const status: string[] = [];
  for (const row of a.color?.families ?? []) {
    if (!row?.f) continue;
    const significant = (row.uses ?? 0) >= 3 || (row.area ?? 0) >= 5 || (row.text ?? 0) >= 20;
    if (!significant) continue;
    if (STATUS_FAMILIES.has(row.f) && (row.area ?? 0) < 3) status.push(row.f);
    else brand.push(row.f);
  }
  return { brand, status };
}

/** Font sizes that carry at least 1% of the text (ignores one-off glyphs). */
export function usedSizes(a: Audit): number[] {
  const total = Math.max(1, a.textChars ?? 0);
  return (a.type?.sizes ?? [])
    .filter((p): p is Pair => Array.isArray(p) && typeof p[0] === "number")
    .filter(([, chars]) => chars / total >= 0.01)
    .map(([size]) => size)
    .sort((x, y) => x - y);
}

/** The audit's colour family for a #rrggbb (same hue bands and thresholds), or null if neutral. */
export function hexFamily(hex: string): string | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m?.[1]) return null;
  const n = Number.parseInt(m[1], 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const mx = Math.max(r, g, b);
  const mn = Math.min(r, g, b);
  const l = (mx + mn) / 2;
  const d = mx - mn;
  if (!d) return null;
  let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h = (h * 60 + 360) % 360;
  const sat = d / (1 - Math.abs(2 * l - 1));
  if (d < 0.14 || sat < 0.22 || l < 0.1 || l > 0.93) return null;
  const bands: [number, string][] = [
    [15, "red"],
    [40, "orange"],
    [65, "yellow"],
    [90, "lime"],
    [165, "green"],
    [200, "teal"],
    [235, "blue"],
    [262, "indigo"],
    [300, "violet"],
    [345, "pink"],
    [361, "red"],
  ];
  return bands.find(([lim]) => h < lim)?.[1] ?? "red";
}

const squash = (t: string) => t.toLowerCase().replace(/[^a-z0-9%.]+/g, "");

type ShapeFamily = "sharp" | "middle" | "round";
const SHAPE_BAND: Record<ShapeFamily, string> = {
  sharp: "0–2px",
  middle: "3–11px",
  round: "≥12px or pill",
};
const radiusBand = (r: number): ShapeFamily => (r <= 2 ? "sharp" : r >= 12 ? "round" : "middle");
const radiiStyle = (rs: number[] | undefined): ShapeFamily | null => {
  if (!rs?.length) return null;
  const fams = new Set(rs.filter((r) => isNum(r) && r >= 0).map(radiusBand));
  return fams.size === 1 ? ([...fams][0] ?? null) : null;
};

/** Pick the spec's plausible body size (closest to 14–16px within 12–18px) for phone rem scaling. */
function pickSpecBody(spec: number[], mode: Mode): number | null {
  const candidates = [...new Set(spec.filter((x) => isNum(x) && x >= 12 && x <= 18))].sort(
    (a, b) => a - b,
  );
  if (!candidates.length) return null;
  const target = mode === "website" ? 16 : 14;
  const dist = (v: number) => (v >= 14 && v <= 16 ? 0 : v < 14 ? 14 - v : v - 16);
  return (
    candidates.reduce((best, x) => {
      const db = dist(best);
      const dx = dist(x);
      if (dx !== db) return dx < db ? x : best;
      return Math.abs(x - target) < Math.abs(best - target) ? x : best;
    }) ?? null
  );
}

// ---------------------------------------------------------------------------------------------
// Checks

interface Outcome {
  status: Status;
  measured: string;
  fix?: string;
  evidence?: string[];
}

interface CheckDef {
  id: string;
  title: string;
  /** What it measures, for docs and the playbook's check list. */
  measures: string;
  fix: string;
  lookFor?: string;
  swap?: string;
  /** null = no data in this audit (skipped). */
  run(a: Audit, c: Ctx): Outcome | null;
}

const pass = (measured: string): Outcome => ({ status: "pass", measured });
/** Px from a first-viewport anchor CTA to its target, when that's more than a screen; else 0. */
function farJump(a: Audit, label: string): number {
  const h = a.vp?.h ?? 900;
  const j = (a.gate?.jumps ?? []).find(
    (x) => String(x?.[0] ?? "").toLowerCase() === label.toLowerCase(),
  );
  return j && typeof j[1] === "number" && j[1] > h ? j[1] : 0;
}
const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const strs = (xs: unknown): string[] =>
  Array.isArray(xs) ? xs.filter((x): x is string => typeof x === "string").slice(0, 3) : [];

const CONSOLE_NOISE =
  /favicon\.ico|chrome-extension:|moz-extension:|safari-extension:|DevTools failed to load source map|source ?map|\[HMR\]|\[vite\]|webpack-dev-server|Download the React DevTools|React DevTools/i;
const CONSOLE_ERROR =
  /^\s*(\[?error\]?[:\s]|uncaught|pageerror)|\b(TypeError|ReferenceError|SyntaxError|RangeError|EvalError|URIError|DOMException)\b|Failed to load resource|Unhandled( promise)? rejection|ChunkLoadError|net::ERR_/i;

/** Console entries that are real errors, as short strings; noise and warnings dropped. */
export function consoleErrors(entries: ConsoleEntry[] | undefined): string[] {
  const out: string[] = [];
  for (const e of entries ?? []) {
    let level = "";
    let text = "";
    if (typeof e === "string") text = e;
    else if (e && typeof e === "object") {
      level = String(e.type ?? e.level ?? "").toLowerCase();
      text = String(e.text ?? e.message ?? "");
      if (e.url && !text.includes(e.url)) text += ` (${e.url})`;
    }
    text = text.replace(/\s+/g, " ").trim();
    if (!text || CONSOLE_NOISE.test(text)) continue;
    const isError = level
      ? /^(error|pageerror|exception|assert|fatal)$/.test(level)
      : CONSOLE_ERROR.test(text);
    if (isError) out.push(text.slice(0, 200));
  }
  return out;
}

export const CHECKS: CheckDef[] = [
  // Task priority ----------------------------------------------------------------------------
  {
    id: "primary-action",
    title: "Main job visible at rest",
    measures:
      "The brief's primary action is a visible button in the first viewport; otherwise any filled primary/working control above the fold.",
    fix: "Move the primary action into the first viewport, next to the object it acts on; give it the only filled style.",
    lookFor:
      "where the reference puts its primary action and how much of the first screen serves the job",
    run(a, c) {
      const wants = (
        c.primaryAction
          ? Array.isArray(c.primaryAction)
            ? c.primaryAction
            : [c.primaryAction]
          : []
      )
        .map((s) => s.trim())
        .filter(Boolean);
      const expected = wants.map((w) => `"${w}"`).join(" / ");
      if (a.fold?.primaryActionVisible !== undefined) {
        if (a.fold.primaryActionVisible) {
          return pass(
            expected
              ? `${expected} visible above the fold`
              : "primary action visible above the fold",
          );
        }
        return {
          status: "fail",
          measured: expected
            ? `${expected} not visible above the fold`
            : "primary action not visible above the fold",
        };
      }
      const labels = a.fold?.buttons;
      if (!labels) return null;
      if (wants.length) {
        const matched = wants.find((w) => {
          const lower = w.toLowerCase();
          return labels.some((l) => (l ?? "").toLowerCase().includes(lower));
        });
        if (matched) return pass(`"${matched}" visible above the fold`);
        // Anchor-to-action: a step-ordered page may put a jump link at the top instead.
        let anchor: readonly string[] | undefined;
        let target = wants[0] ?? "";
        for (const w of wants) {
          const lower = w.toLowerCase();
          anchor = (a.fold?.anchors ?? []).find(
            (x) =>
              (x?.[0] ?? "").toLowerCase().includes(lower) ||
              (x?.[1] ?? "").toLowerCase().includes(lower),
          );
          if (anchor) {
            target = w;
            break;
          }
        }
        // An anchor is a shortcut, not the action: it counts only when its target is on the next screen.
        const far = anchor && farJump(a, anchor[0] ?? "");
        return anchor && !far
          ? pass(`"${anchor[0]}" in the first viewport jumps to "${target}"`)
          : anchor
            ? {
                status: "fail",
                measured: `"${anchor[0]}" only jumps ${far}px down to "${target}"; the action itself isn't in the first viewport`,
                fix: "Put the action itself (the command, the install, the button) in the first viewport; a link to it further down is not the primary action.",
              }
            : {
                status: "fail",
                measured: `${expected} not among first-viewport buttons [${list(labels as string[], 6)}]`,
              };
      }
      // Every filled CTA in the first viewport only scrolls to content a screen or more below.
      const jumps = a.gate?.jumps ?? [];
      const h0 = a.vp?.h ?? 900;
      const farAll =
        jumps.length > 0 &&
        jumps.length >= (a.gate?.filled ?? jumps.length) &&
        jumps.every((j) => isNum(j?.[1]) && j[1] > h0);
      if (farAll)
        return {
          status: c.mode === "website" ? "fail" : "warn",
          measured: `the first viewport's filled action${jumps.length === 1 ? "" : "s"} only jump${jumps.length === 1 ? "s" : ""} down the page (${jumps.map((j) => `"${j?.[0]}" ${j?.[1]}px`).join(", ")})`,
          fix: "Put the action itself (the command, the install, the button) in the first viewport; a link to it further down is not the primary action.",
          evidence: jumps.map(
            (j) =>
              `"${j?.[0]}" is an in-page link to content ${j?.[1]}px below it (viewport ${h0}px)`,
          ),
        };
      if (c.mode === "website")
        return (a.fold?.filled ?? 0) >= 1
          ? pass(`${a.fold?.filled} filled CTA above the fold`)
          : { status: "warn", measured: "no filled call to action in the first viewport" };
      const y = a.fold?.firstControlY;
      const h = a.vp?.h ?? 900;
      if (!isNum(y)) return null;
      return y <= h
        ? pass(`first working control at ${y}px`)
        : { status: "warn", measured: `first working control at ${y}px, below the ${h}px fold` };
    },
  },
  {
    id: "summary-above-work",
    title: "Summaries don't push the work down",
    measures:
      "Height of KPI/feature card rows in the first viewport vs where the first working control starts (platform).",
    fix: "Make summaries a shallow strip (or move them into context) so the table/queue/form starts in the first viewport.",
    lookFor: "how tall the reference's summary strip is relative to its working area",
    run(a, c) {
      if (c.mode !== "platform" || !a.fold || !a.vp) return null;
      const h = a.vp.h ?? 900;
      const cards = a.fold.summaryCardsH ?? 0;
      const y = a.fold.firstControlY ?? 0;
      if (cards >= 0.3 * h && y > 0.75 * h)
        return {
          status: cards >= 0.45 * h ? "fail" : "warn",
          measured: `summary cards take ${cards}px of a ${h}px first viewport; work starts at ${y}px`,
        };
      return pass(`summary cards ${cards}px, work starts at ${y}px`);
    },
  },
  {
    id: "decorative-fold",
    title: "First viewport isn't decoration",
    measures: "Share of the first viewport covered by gradient backgrounds/banners.",
    fix: "Replace the banner with the product's real content or a made visual of the idea; keep the ground calm.",
    run(a, c) {
      const g = a.fold?.gradientShare;
      if (!isNum(g)) return null;
      const pb = c.specs?.protectedBrand;
      if (c.mode === "website" && (pb?.surface || pb?.palette?.length))
        return pass(`${fmt(g / 10)}% gradient in first viewport (protected brand surface)`);
      const limit = c.mode === "website" ? 600 : 150;
      return g > limit
        ? {
            status: c.mode === "website" ? "warn" : "fail",
            measured: `${fmt(g / 10)}% of the first viewport is gradient`,
          }
        : pass(`${fmt(g / 10)}% gradient in first viewport`);
    },
  },
  // Text & copy ------------------------------------------------------------------------------
  {
    id: "eyebrow",
    title: "No eyebrow labels",
    measures:
      "Short uppercase / wide-tracked / indexed ('01', '— ') labels directly above headings; '01/02' indices.",
    fix: "Delete the eyebrows and indices; let the heading stand alone in sentence case.",
    run(a, c) {
      const n = a.text?.eyebrows;
      if (!isNum(n)) return null;
      const idx = a.text?.indices ?? 0;
      const ex = list(a.text?.eyebrowExamples as string[]);
      if (n >= 3 || idx >= 3)
        return {
          status: "fail",
          measured: `${n} eyebrows, ${idx} index labels${ex ? ` (${ex})` : ""}`,
        };
      if (n >= 1 && !(c.mode === "website" && n === 1))
        return {
          status: "warn",
          measured: `${n} eyebrow${n > 1 ? "s" : ""}${ex ? ` (${ex})` : ""}`,
        };
      return pass(`${n} eyebrows`);
    },
  },
  {
    id: "explainers",
    title: "Sections don't explain themselves",
    measures:
      "App screens (platform mode): section headings (h2/h3) followed by a one-sentence explainer (5+ words). 2 or more warn.",
    fix: "Delete the explainer lines; let the heading, column headers and one legend carry the meaning. Keep a line only where it adds a fact the screen doesn't show (a target, a cut-off), and say it in the UI itself (a column, a marker), not under the title.",
    run(a, c) {
      const n = a.text?.explainers;
      if (!isNum(n) || c.mode !== "platform") return null;
      return n >= 2
        ? {
            status: "warn",
            measured: `${n} section headings with an explainer sentence (${list((a.text?.explainerExamples ?? []) as string[])})`,
          }
        : pass(`${n} explainer lines`);
    },
  },
  {
    id: "subtitle-stack",
    title: "One heading, at most one subtext",
    measures:
      "Headings followed by 2+ short text blocks; subtext that repeats ≥60% of the heading's words.",
    fix: "Keep one line of subtext only where it adds information; delete captions that restate the title.",
    run(a, c) {
      const s = a.text?.subStacks;
      if (!isNum(s)) return null;
      const e = a.text?.echoes ?? 0;
      if (e >= 2)
        return {
          status: "fail",
          measured: `${e} subtexts restate their heading (${list(a.text?.subExamples as string[])})`,
        };
      // Plan cards legitimately stack name, price and audience line.
      if (e >= 1 || (s >= 1 && c.pattern !== "pricing"))
        return {
          status: "warn",
          measured: `${s} headings with 2+ subtexts, ${e} restating (${list(a.text?.subExamples as string[])})`,
        };
      return pass("no subtitle stacks");
    },
  },
  {
    id: "text-economy",
    title: "Text earns its place",
    measures: "Explanatory paragraphs (≥20 words) in app UI; lines longer than ~90 characters.",
    fix: "App UI: replace explanations with labels + tooltips. Keep reading text at 60–80ch.",
    run(a, c) {
      const p = a.text?.paragraphs;
      if (!isNum(p)) return null;
      const long = a.text?.longLines ?? 0;
      if (c.mode === "platform" && c.pattern !== "docs" && p >= 3)
        return {
          status: "warn",
          measured: `${p} explanatory paragraphs${long ? `, ${long} over-long lines` : ""}`,
          evidence: strs(a.text?.longLineExamples),
        };
      if (long >= 1)
        return {
          status: "warn",
          measured: `${long} paragraphs wider than ~90 characters per line`,
          evidence: strs(a.text?.longLineExamples),
        };
      return pass(`${p} paragraphs, measure ok`);
    },
  },
  {
    id: "button-label",
    title: "Buttons name an action",
    measures:
      "Words per button label; labels ending in '.'/'!'; generic CTA pairs ('Get started' + 'Learn more').",
    fix: "1–3 words naming the action; explanation in a tooltip; one specific CTA instead of the generic pair.",
    run(a) {
      const m = a.buttons?.maxWords;
      if (!isNum(m)) return null;
      const long = (a.buttons?.long ?? []) as string[];
      if (m > 4 || long.length)
        return { status: "fail", measured: `${m}-word label: "${long[0] ?? ""}"` };
      if ((a.buttons?.genericCtas ?? 0) >= 2)
        return {
          status: "warn",
          measured: `${a.buttons?.genericCtas} generic CTAs (Get started / Learn more…)`,
        };
      return pass(`longest label ${m} words`);
    },
  },
  {
    id: "hype-copy",
    title: "No hype vocabulary",
    measures:
      "Known generated-marketing words and constructions; em dashes per 1000 words; aphoristic slogan pairs.",
    fix: "Say what it does, for whom, with a concrete noun and number. Cut the hype words and slogan pairs.",
    run(a) {
      const h = a.text?.hype as string[] | undefined;
      if (!h) return null;
      const em = a.text?.emDash ?? 0;
      const slogans = a.text?.slogans ?? 0;
      if (h.length >= 3 || slogans >= 2)
        return {
          status: "fail",
          measured: `hype: ${list(h, 6)}${slogans ? `; ${slogans} slogan pairs` : ""}`,
        };
      if (h.length || em > 8 || slogans)
        return {
          status: "warn",
          measured: [
            h.length ? `hype: ${list(h, 4)}` : "",
            em > 8 ? `${fmt(em)} em dashes/1000 words` : "",
            slogans ? `${slogans} slogan pair` : "",
          ]
            .filter(Boolean)
            .join("; "),
        };
      return pass("no hype words");
    },
  },
  {
    id: "fake-specificity",
    title: "No placeholder or invented proof",
    measures:
      "Placeholder people/companies (John Doe, Acme, lorem), unverifiable proof ('Trusted by 10,000+'), 'Welcome back'.",
    fix: "Use realistic sample data (labelled as sample) or real, permitted proof. Delete invented stats.",
    run(a) {
      const f = a.text?.fake as string[] | undefined;
      if (!f) return null;
      const hard = f.filter((x) =>
        /lorem|john doe|jane doe|acme|your company|company name|\$xx|xx%/.test(x),
      );
      if (hard.length) return { status: "fail", measured: `placeholder content: ${list(hard, 4)}` };
      if (f.length) return { status: "warn", measured: `check these are real: ${list(f, 4)}` };
      return pass("no placeholder content");
    },
  },
  // Marks ------------------------------------------------------------------------------------
  {
    id: "dots",
    title: "No dot separators or bare status dots",
    measures:
      "'·'/'•' separators in text; tiny filled circles; dots with no text label (colour-only status).",
    fix: "Use a word for status ('Live', 'Failed'), commas or aligned columns for metadata. Keep a dot only beside a text label.",
    swap: "badge",
    run(a) {
      const sep = a.marks?.sepDots;
      if (!isNum(sep)) return null;
      const dots = a.marks?.statusDots ?? 0;
      const bare = a.marks?.bareDots ?? 0;
      if (bare >= 1 || sep >= 4)
        return {
          status: "fail",
          measured: `${sep} '·' separators, ${dots} status dots, ${bare} without a label`,
        };
      if (sep >= 1 || dots >= 3)
        return { status: "warn", measured: `${sep} '·' separators, ${dots} status dots` };
      return pass("no dot marks");
    },
  },
  {
    id: "accent-stripe",
    title: "No thin accent lines",
    measures:
      "Boxes with one coloured 2–8px side (left/right/top stripe); coloured hairlines outside tabs/progress.",
    fix: "Remove the stripe. Show selection with fill or weight and status with a word. Keep a line only for a real sequence (timeline).",
    run(a) {
      const s = a.marks?.stripes;
      if (!isNum(s)) return null;
      const h = a.marks?.hairlines ?? 0;
      if (s >= 1)
        return {
          status: "fail",
          measured: `${s} accent stripes (${list(a.marks?.stripeExamples as string[])})`,
        };
      if (h >= 2) return { status: "warn", measured: `${h} coloured hairlines` };
      return pass("no accent stripes");
    },
  },
  {
    id: "icon-tiles",
    title: "No icon tiles, emoji or sparkles as decoration",
    measures:
      "Icons in tinted squares/ringed circles; check-circle bullets; emoji in headings/buttons/nav; sparkle icons.",
    fix: "Put the icon inline at text size or drop it; show the real object instead. No emoji in UI chrome; no ✨ for AI.",
    run(a, c) {
      const t = a.marks?.iconTiles;
      if (!isNum(t)) return null;
      const emoji = a.marks?.emoji ?? 0;
      const sp = a.marks?.sparkles ?? 0;
      const bullets = a.marks?.bulletIcons ?? 0;
      const parts = [
        `${t} icon tiles`,
        emoji ? `${emoji} emoji in UI labels` : "",
        sp ? `${sp} sparkle icons` : "",
        bullets >= 3 ? `${bullets} icon bullets` : "",
      ]
        .filter(Boolean)
        .join(", ");
      if (t >= 3 || (emoji >= 1 && c.mode === "platform"))
        return { status: "fail", measured: parts };
      if (t >= 1 || emoji >= 1 || sp >= 1 || bullets >= 3)
        return { status: "warn", measured: parts };
      return pass("no decorative icon tiles");
    },
  },
  {
    id: "bare-delta",
    title: "Deltas in a badge, not floating",
    measures: "Arrow/sign + coloured percentage text with no container.",
    fix: "One compact badge beside the value with the comparison period; amber for drops unless it's an error.",
    swap: "badge",
    run(a) {
      const d = a.marks?.bareDeltas;
      if (!isNum(d)) return null;
      if (d >= 3)
        return {
          status: "fail",
          measured: `${d} floating deltas (${list(a.marks?.deltaExamples as string[])})`,
        };
      if (d >= 1) return { status: "warn", measured: `${d} floating delta` };
      return pass("no floating deltas");
    },
  },
  // Structure --------------------------------------------------------------------------------
  {
    id: "nested-frames",
    title: "One frame per section",
    measures:
      "Bordered/ringed boxes inside another bordered box (tables/lists counted separately).",
    fix: "Remove the inner (or outer) frame; put the section title on the page above a single frame.",
    lookFor: "how the reference frames a table or list: one frame or none, title outside",
    swap: "data-table",
    run(a) {
      const n = a.frames?.nested;
      if (!isNum(n)) return null;
      const d = a.frames?.nestedData ?? 0;
      const ex = list(a.frames?.examples as string[], 2);
      if (d >= 1 || n >= 3)
        return {
          status: "fail",
          measured: `${n} frames inside frames, ${d} around tables/lists (${ex})`,
        };
      if (n >= 1) return { status: "warn", measured: `${n} frame inside a frame (${ex})` };
      return pass("no nested frames");
    },
  },
  {
    id: "carded",
    title: "Not everything in cards",
    measures:
      "Share of the main area covered by bordered top-level cards; border + wide soft shadow on the same card.",
    fix: "Uncard low-value blocks and group them with spacing and headings. Pick border OR shadow, not both.",
    run(a) {
      const s = a.frames?.cardedShare;
      if (!isNum(s)) return null;
      const bs = a.effects?.borderShadow ?? 0;
      if ((s > 800 && (a.frames?.n ?? 0) >= 6) || bs >= 3)
        return {
          status: "warn",
          measured: `${fmt(s / 10)}% of the main area in cards${bs ? `, ${bs} cards with border + wide shadow` : ""}`,
        };
      return pass(`${fmt(s / 10)}% carded`);
    },
  },
  {
    id: "card-row",
    title: "No row of identical cards",
    measures:
      "Rows of 3+ same-size cards, classified as feature (icon+text), KPI (big number) or plain.",
    fix: "Vary scale by importance (one large object), or merge into one container with rows. Keep a KPI row only if it is the job.",
    lookFor: "how the reference sizes its summary or feature blocks by importance",
    run(a, c) {
      const g = a.grids;
      if (!g) return null;
      const feature = g.filter((x) => x?.kind === "feature" && (x.n ?? 0) >= 3);
      const kpi = g.filter((x) => x?.kind === "kpi" && (x.n ?? 0) >= 3);
      if (feature.length)
        return {
          status: c.mode === "website" || c.pattern === "dashboard" ? "fail" : "warn",
          measured: `${feature.length} row(s) of ${feature[0]?.n} identical icon cards`,
        };
      if (kpi.length)
        return { status: "warn", measured: `${kpi.length} row(s) of ${kpi[0]?.n} equal KPI cards` };
      return pass("no identical card rows");
    },
  },
  {
    id: "stepper",
    title: "No numbered-circle steppers",
    measures: "Circles containing only a 1–2 digit number.",
    fix: "Use 'Step 2 of 4' text or a short labelled list; only show progress when the flow is truly linear.",
    swap: "progress",
    run(a) {
      const s = a.marks?.steppers;
      if (!isNum(s)) return null;
      return s >= 3
        ? { status: "warn", measured: `${s} numbered circles` }
        : pass(`${s} numbered circles`);
    },
  },
  {
    id: "badges",
    title: "Colour only for changing state",
    measures:
      "Distinct badge hues, badges inside rows, hype pills ('New', 'Beta', 'AI'), pill above the hero headline.",
    fix: "Plain text for static metadata; one hue per meaning; drop 'New/Beta/AI' pills unless the state matters to the task.",
    swap: "badge",
    run(a, c) {
      const n = a.badges?.n;
      if (!isNum(n)) return null;
      const hues = a.badges?.hues ?? 0;
      const rows = a.badges?.inRows ?? 0;
      const hype = a.badges?.hype ?? 0;
      const pill = a.text?.heroPill;
      if (hues >= 4)
        return { status: "fail", measured: `${hues} badge colours across ${n} badges` };
      if (hype >= 2 || (rows >= 8 && hues >= 2) || (pill && c.mode === "website"))
        return {
          status: "warn",
          measured: [
            hype >= 2 ? `${hype} hype pills` : "",
            rows >= 8 ? `${rows} badges in rows` : "",
            pill ? `pill above headline: "${pill}"` : "",
          ]
            .filter(Boolean)
            .join(", "),
        };
      return pass(`${n} badges, ${hues} hues`);
    },
  },
  {
    id: "dead-band",
    title: "No dead bands in tiles",
    measures: "Largest empty vertical band inside cards of a same-size row.",
    fix: "Size tiles to their content or give the visual the space; don't stretch to fill the grid.",
    run(a) {
      const d = a.deadBand;
      if (!d || !isNum(d.share)) return null;
      return d.share >= 0.3 && (d.px ?? 0) >= 80
        ? {
            status: "warn",
            measured: `${Math.round(d.share * 100)}% (${d.px}px) empty band inside a tile`,
          }
        : pass("no dead bands");
    },
  },
  {
    id: "field-cards",
    title: "Settings grouped, not one card per field",
    measures: "Cards that each wrap exactly one input/switch.",
    fix: "Group related settings in one section with aligned label/control rows.",
    run(a) {
      const f = a.frames?.fieldCards;
      if (!isNum(f)) return null;
      return f >= 3
        ? { status: "warn", measured: `${f} cards with a single field each` }
        : pass(`${f} single-field cards`);
    },
  },
  // Effects ----------------------------------------------------------------------------------
  {
    id: "purple-gradient",
    title: "No purple/blue gradient",
    measures: "Gradients mixing indigo/violet with another hue on large areas or text.",
    fix: "Flat surface with one deliberate accent; if depth is needed, a single neutral shadow or a real visual.",
    run(a) {
      const p = a.gradients?.purple;
      if (p === undefined) return null;
      return p
        ? {
            status: "fail",
            measured: `purple/blue gradient (${list(a.gradients?.families as string[], 4)})`,
          }
        : pass("no purple gradient");
    },
  },
  {
    id: "gradient-text",
    title: "No gradient or accented headline words",
    measures:
      "background-clip:text gradients; in platform mode any accented/two-tone headline word; in website mode 2+ accented headline words (a single brand-accented word or intentional two-tone headline passes).",
    fix: "Use a solid heading colour (in website mode at most one intentional brand-accented word or two-tone phrase); drop background-clip: text gradients.",
    run(a, c) {
      const g = a.gradients?.text;
      if (!isNum(g)) return null;
      const aw = a.type?.accentWord ?? 0;
      const tt = a.type?.twoTone ?? 0;
      if (g >= 1)
        return {
          status: c.mode === "website" && c.dials.expression === "expressive" ? "warn" : "fail",
          measured: `${g} gradient text`,
        };
      if (c.mode === "website") {
        if (aw >= 2)
          return {
            status: "warn",
            measured: `${aw} accented headline words${tt ? `, ${tt} two-tone headings` : ""}`,
          };
        if (aw === 1 || tt >= 1) return pass("intentional website headline emphasis");
        return pass("plain headings");
      }
      if (aw >= 1 || tt >= 1)
        return {
          status: "warn",
          measured: `${aw} accented headline words, ${tt} two-tone headings`,
        };
      return pass("plain headings");
    },
  },
  {
    id: "glow",
    title: "No glow",
    measures: "Coloured box/text shadows (glow), blurred colour blobs, neon-on-dark.",
    fix: "Remove glows; separate surfaces with fill steps or one soft neutral shadow.",
    run(a, c) {
      const g = a.effects?.glows;
      if (!isNum(g)) return null;
      const tg = a.effects?.textGlow ?? 0;
      const b = (a.effects?.blobs ?? 0) + (a.polish?.halos ?? 0);
      const ev = strs(a.effects?.glowExamples);
      if (g + tg >= 1 && (c.mode === "platform" || g + tg >= 3))
        return {
          status: "fail",
          measured: `${g} glowing boxes, ${tg} glowing text, ${b} halos/blobs`,
          evidence: ev,
        };
      if (g + tg + b >= 1)
        return {
          status: "warn",
          measured: `${g} glows, ${b} radial halos/blurred blobs`,
          evidence: ev,
        };
      return pass("no glow");
    },
  },
  {
    id: "glass",
    title: "Glass only with a reason",
    measures: "Elements with backdrop-filter blur.",
    fix: "Use a solid surface unless content really scrolls beneath (sticky header, overlay).",
    run(a) {
      const g = a.effects?.glass;
      if (!isNum(g)) return null;
      return g >= 3
        ? { status: "warn", measured: `${g} glass surfaces` }
        : pass(`${g} glass surfaces`);
    },
  },
  {
    id: "pattern-bg",
    title: "No decorative patterns or loops",
    measures:
      "Dot/grid pattern backgrounds; looping animations that aren't loaders (pulsing dots, beams, shimmer, marquees, blinking cursors).",
    fix: "Remove the pattern and the loop; motion only to orient, confirm or connect.",
    run(a) {
      const p = a.effects?.patternBg;
      if (!isNum(p)) return null;
      const loops = a.effects?.loops ?? 0;
      if (p + loops >= 1)
        return {
          status: loops >= 2 ? "fail" : "warn",
          measured: `${p} pattern backgrounds, ${loops} decorative loops`,
        };
      return pass("no patterns or loops");
    },
  },
  {
    id: "motion",
    title: "Content visible without scrolling animations",
    measures:
      "Text blocks stuck at opacity 0 (scroll-reveal), number of entrance animations, slow (>400ms) control transitions, and marquee/ticker reduced-motion safety.",
    fix: "Render content visible by default; animate only to orient/confirm/connect, 150–250ms, and respect prefers-reduced-motion.",
    run(a) {
      const r = a.effects?.revealHidden;
      if (!isNum(r)) return null;
      const e = a.effects?.entrance ?? 0;
      const slow = a.effects?.slowTransitions ?? 0;
      const marquees = a.visuals?.marqueeTracks ?? 0;
      const canvases = a.visuals?.canvases ?? 0;
      if (r >= 1)
        return { status: "fail", measured: `${r} text blocks invisible until scroll/animation` };
      const warns: string[] = [];
      if (marquees >= 1 && a.visuals?.reducedMotionSafe === false)
        warns.push("marquee/ticker motion with no prefers-reduced-motion rule");
      if (e >= 8 || slow >= 3) warns.push(`${e} entrance animations, ${slow} slow transitions`);
      if (warns.length) return { status: "warn", measured: warns.join("; ") };
      const notes: string[] = [];
      if (canvases) notes.push(`${canvases} canvas${canvases === 1 ? "" : "es"}`);
      if (marquees)
        notes.push(
          `${marquees} marquee${marquees === 1 ? "" : "s"}${
            a.visuals?.reducedMotionSafe === true
              ? " (reduced-motion safe)"
              : a.visuals?.reducedMotionSafe === null
                ? " (reduced-motion unverified)"
                : ""
          }`,
        );
      return pass(notes.length ? `motion ok (${notes.join(", ")})` : "motion ok");
    },
  },
  {
    id: "uniform-shape",
    title: "Radius and shadow by role",
    measures:
      "Share of surfaces using the single most common radius; distinct radii; hard offset (neo-brutalist) shadows.",
    fix: "2–3 radii tied to element size (controls smaller than panels); full radius only for avatars, switches, pills.",
    run(a, c) {
      const share = a.shape?.topRadiusShare;
      if (!isNum(share)) return null;
      const rs = (a.shape?.radius ?? []) as Pair[];
      const distinct = rs.filter(([r]) => r > 0).length;
      const top = rs[0]?.[0] ?? 0;
      const hard = a.effects?.hardShadows ?? 0;
      if (distinct > 5)
        return {
          status: "warn",
          measured: `${distinct} different radii (${rs.map(([r]) => r).join("/")}px)`,
        };
      if (share >= 850 && (a.shape?.surfaces ?? 0) >= 10 && top >= 12)
        return {
          status: "warn",
          measured: `${fmt(share / 10)}% of surfaces share ${top}px radius`,
        };
      if (hard >= 3 && c.dials.expression !== "expressive")
        return { status: "warn", measured: `${hard} hard offset shadows (neo-brutalist default)` };
      return pass(`${distinct} radii`);
    },
  },
  {
    id: "shape-system",
    title: "One shape style, chosen and applied throughout",
    measures:
      "Controls (buttons, fields, tabs) and containers (cards, panels; not full-width bars) by family: sharp (≤2px), middle (3–11px), round (pill or ≥12px). Warns on the two safe defaults unless specs.shape declares that style with `from` and a reason: timid (≥85% of 8+ rounded surfaces at 3–8px) and square (≥85% of 8+ controls/containers at ≤3px); on mixed families (2+ sharp and 2+ round, each ≥15%), on a declared specs.shape.style (or deliberate per-role controlRadii/containerRadii pair) the page doesn't show, and on 2+ children in a parent's corner whose radius isn't concentric (inner > outer − inset + 4px).",
    fix: "Commit to ONE shape style from the brief and references (very rounded: pill actions, soft cards; sharp: 0–2px everywhere; or a deliberate middle — or a deliberate middle+round control/container pair with controlRadii + containerRadii, from, and reason) and apply it to every control and container. Don't mix sharp and round families (pill buttons on square cards, rounded fields beside a square table). Nested corners may shrink to stay concentric (inner ≈ outer − padding) inside the same style. Record it as specs.shape.",
    run(a, c) {
      const r0 = a.shape?.roles;
      if (!r0) return null;
      const controls = (r0.controls ?? []) as Pair[];
      const containers = (r0.containers ?? []) as Pair[];
      const ctlPills = r0.ctl?.[1] ?? 0;
      const boxPills = r0.box?.[1] ?? 0;
      const pills = ctlPills + boxPills;
      const sum = (ps: Pair[]) => ps.reduce((n, [, k]) => n + k, 0);
      const countFamilies = (ps: Pair[], pillCount: number) => {
        const s = sum(ps.filter(([r]) => r <= 2));
        const rd = sum(ps.filter(([r]) => r >= 12)) + pillCount;
        const m = sum(ps.filter(([r]) => r > 2 && r < 12));
        return { sharp: s, middle: m, round: rd, total: s + m + rd };
      };
      const roleRadii = [...controls, ...containers];
      const sharp = sum(roleRadii.filter(([r]) => r <= 2));
      const round = sum(roleRadii.filter(([r]) => r >= 12)) + pills;
      const middle = sum(roleRadii.filter(([r]) => r > 2 && r < 12));
      const total = sharp + round + middle;
      const list = (ps: Pair[], p: number) =>
        [...ps.map(([r, n]) => `${r}px×${n}`), ...(p ? [`pill×${p}`] : [])].join(", ") || "none";
      const roles = `controls ${list(controls, ctlPills)}; containers ${list(containers, boxPills)}`;
      const sh = c.specs?.shape;
      const declared = sh?.style;
      const hasReasonAndFrom = (sh?.reason?.trim().length ?? 0) >= 12 && !!sh?.from?.trim();
      const declaredControlStyle =
        hasReasonAndFrom && sh?.controlRadii?.length ? radiiStyle(sh.controlRadii) : null;
      const declaredContainerStyle =
        hasReasonAndFrom && sh?.containerRadii?.length ? radiiStyle(sh.containerRadii) : null;
      const isAdjacentPair = (x: ShapeFamily, y: ShapeFamily) =>
        (x === "middle" && (y === "round" || y === "sharp")) ||
        (y === "middle" && (x === "round" || x === "sharp"));
      const isDeliberateRoleSplit =
        declaredControlStyle !== null &&
        declaredContainerStyle !== null &&
        declaredControlStyle !== declaredContainerStyle &&
        isAdjacentPair(declaredControlStyle, declaredContainerStyle);
      const validDeclaredRadii = (sh?.radii ?? []).filter((r) => isNum(r) && r >= 0);
      const declaredRadiiBands = new Set(validDeclaredRadii.map(radiusBand));
      const declaredSharpRoundClash =
        declaredRadiiBands.has("sharp") && declaredRadiiBands.has("round");
      const hasSharpRoundMix = sharp >= 2 && round >= 2 && Math.min(sharp, round) >= 0.15 * total;
      const declaredHasPill = validDeclaredRadii.some((d) => d >= 999);
      const matchedRoleRadiiN = validDeclaredRadii.length
        ? sum(roleRadii.filter(([r]) => validDeclaredRadii.some((d) => Math.abs(d - r) <= 1))) +
          (declaredHasPill ? pills : 0)
        : 0;
      const matchesDeclaredRadiiScale =
        hasReasonAndFrom &&
        validDeclaredRadii.length > 0 &&
        !declaredSharpRoundClash &&
        !hasSharpRoundMix &&
        total > 0 &&
        matchedRoleRadiiN >= 0.75 * total;
      // A default is fine when it is a decision: declared, with where it comes from and why.
      const deliberate = (style: ShapeFamily) =>
        hasReasonAndFrom &&
        (declared === style ||
          (isDeliberateRoleSplit &&
            (declaredControlStyle === style || declaredContainerStyle === style)));
      const issues: string[] = [];
      const evidence: string[] = [];
      // The timid default: (nearly) every rounded surface slightly rounded, no decision behind it.
      const rounded = ((a.shape?.radius ?? []) as Pair[]).filter(([r]) => r > 0);
      const roundedN = sum(rounded) + (a.shape?.pills ?? 0);
      const timidN = sum(rounded.filter(([r]) => r >= 3 && r <= 8));
      if (
        roundedN >= 8 &&
        timidN >= 0.85 * roundedN &&
        !deliberate("middle") &&
        !matchesDeclaredRadiiScale
      ) {
        issues.push(
          `${timidN} of ${roundedN} rounded surfaces at a timid 3–8px with no product-specific reason (middle band is 3–11px; use 9–11px, sharp 0–2px, round ≥12px, or record specs.shape.{style:"middle",from,reason})`,
        );
        evidence.push(roles);
      }
      // The other safe default: square (≤3px) on everything because it can't be wrong.
      const roleN = total;
      const squareN = sum(roleRadii.filter(([r]) => r <= 3));
      if (
        roleN >= 8 &&
        squareN >= 0.85 * roleN &&
        !deliberate("sharp") &&
        !matchesDeclaredRadiiScale
      ) {
        issues.push(
          `${squareN} of ${roleN} controls/containers square (≤3px) with no product-specific reason (sharp band is 0–2px; record specs.shape.{style:"sharp",from,reason} if intentional)`,
        );
        evidence.push(roles);
      }
      if (hasSharpRoundMix) {
        issues.push(
          `mixed shape families: ${sharp} sharp (0–2px) and ${round} round (≥12px/pill) controls/containers`,
        );
        evidence.push(roles);
      }
      if (isDeliberateRoleSplit && declaredControlStyle && declaredContainerStyle) {
        const ctlCounts = countFamilies(controls, ctlPills);
        const boxCounts = countFamilies(containers, boxPills);
        if (ctlCounts.total >= 2 && ctlCounts[declaredControlStyle] < 0.6 * ctlCounts.total) {
          issues.push(
            `declared ${declaredControlStyle} controls (${SHAPE_BAND[declaredControlStyle]}), but only ${ctlCounts[declaredControlStyle]} of ${ctlCounts.total} controls are ${declaredControlStyle}`,
          );
          evidence.push(roles);
        }
        if (boxCounts.total >= 2 && boxCounts[declaredContainerStyle] < 0.6 * boxCounts.total) {
          issues.push(
            `declared ${declaredContainerStyle} containers (${SHAPE_BAND[declaredContainerStyle]}), but only ${boxCounts[declaredContainerStyle]} of ${boxCounts.total} containers are ${declaredContainerStyle}`,
          );
          evidence.push(roles);
        }
      } else if (matchesDeclaredRadiiScale) {
        // Brand kit radii token scale matched within ±1px across ≥75% of controls/containers.
      } else if (declared && total >= 4) {
        const fam = { sharp, middle, round }[declared];
        const band = SHAPE_BAND[declared];
        if (fam < 0.6 * total) {
          issues.push(
            `declared ${declared} style (${band}), but only ${fam} of ${total} controls/containers are ${declared}`,
          );
          evidence.push(roles);
        }
      }
      const offCorner = a.shape?.offCorner ?? 0;
      if (offCorner >= 2) {
        issues.push(`${offCorner} corner-nested surfaces not concentric`);
        evidence.push(...((a.shape?.cornerEx ?? []) as string[]));
      }
      if (issues.length)
        return { status: "warn", measured: issues.join("; "), evidence: [...new Set(evidence)] };
      if (isDeliberateRoleSplit)
        return pass(
          `per-role shape style: ${declaredControlStyle} controls + ${declaredContainerStyle} containers (${roles})`,
        );
      if (matchesDeclaredRadiiScale)
        return pass(`declared token radii (${validDeclaredRadii.join("/")}px; ${roles})`);
      const style =
        round >= sharp && round >= middle ? "round" : sharp >= middle ? "sharp" : "middle";
      return pass(`one ${declared ?? style} shape style (${roles})`);
    },
  },
  {
    id: "spacing-scale",
    title: "Spacing has a scale and a rhythm",
    measures:
      "Distinct padding/margin/gap values (>16 warns; ≤3 on long pages warns; borders, sizes and sub-pixel values aren't spacing); share off a 4px grid (>60% warns), values on your declared `specs.spacing` exempt; the top 5 offenders.",
    fix: "Use a 4px-based scale with 5–8 steps: tight inside groups, looser between groups, headings closer to their section.",
    run(a, c) {
      const d = a.spacing?.distinct;
      if (!isNum(d)) return null;
      const declared = c.specs?.spacing ?? [];
      const all = (a.spacing?.all ?? []).filter(
        (p): p is Pair => !!p && isNum(p[0]) && isNum(p[1]) && p[0] > 2,
      );
      const total = a.spacing?.total;
      const uses = (ps: Pair[]) => ps.reduce((n, p) => n + p[1], 0);
      const fmtPairs = (ps: Pair[]) =>
        [...ps]
          .sort((x, y) => y[1] - x[1])
          .slice(0, 5)
          .map(([v, n]) => `${v}px ×${n}`)
          .join(", ");
      // A declared scale is the contract: only values outside it are strays.
      if (declared.length && all.length && isNum(total) && total > 0) {
        const strays = all.filter((p) => !declared.includes(p[0]));
        const share = Math.round((uses(strays) / total) * 1000);
        const m = `${d} values, ${strays.length} outside your scale (${fmt(share / 10)}% of uses)`;
        if (share > 100 || strays.length >= 4)
          return { status: "warn", measured: `${m}: ${fmtPairs(strays)}` };
        return pass(strays.length ? `${m}: ${fmtPairs(strays)}` : m);
      }
      // Older audits (no `all`): declared values are still exempt from the off-grid list.
      const offPairs = (a.spacing?.off ?? []).filter(
        (p): p is Pair => !!p && isNum(p[0]) && isNum(p[1]) && !declared.includes(p[0]),
      );
      const off =
        a.spacing?.off && isNum(total) && total > 0
          ? Math.round((uses(offPairs) / total) * 1000)
          : (a.spacing?.off4 ?? 0);
      const offText = offPairs.length ? `; top off-grid: ${fmtPairs(offPairs)}` : "";
      if (off > 600)
        return {
          status: "warn",
          measured: `${d} spacing values, ${fmt(off / 10)}% off the 4px grid${offText}`,
          evidence: strs(a.spacing?.off4Examples),
        };
      if (d > 16) {
        // Too many steps, on grid or not: name the ones to merge (used least, next to a neighbour).
        const steps = all.map((p) => p[0]).sort((x, y) => x - y);
        const rare = all.filter((p) => p[1] <= 2).map((p) => p[0]);
        return {
          status: "warn",
          measured: `${d} distinct steps (${steps.join("/")}px), more than a 5–8 step scale${rare.length ? `; used ≤2×: ${rare.sort((x, y) => x - y).join("/")}px` : ""}${offText}`,
          fix: "Merge to 5–8 steps: fold the rarely used values into their nearest neighbour, or declare your scale in specs.spacing.",
          evidence: strs(a.spacing?.off4Examples),
        };
      }
      if (d <= 3 && (a.textChars ?? 0) > 400)
        return {
          status: "warn",
          measured: `only ${d} spacing values: no rhythm between and within groups`,
        };
      return pass(`${d} spacing values, ${fmt(off / 10)}% off the 4px grid${offText}`);
    },
  },
  // Templates --------------------------------------------------------------------------------
  {
    id: "landing-template",
    title: "Not the template landing page",
    measures:
      "Signals of the stock AI landing: hero pill, CTA pair, logo strip, icon-card trio, 'Most popular' pricing, FAQ, testimonials, gradient headline.",
    fix: "Order sections by this product's visitor questions; show the product doing its job in the first viewport; cut sections that could be on any site.",
    run(a, c) {
      const n = a.style?.landingTemplate;
      if (!isNum(n) || c.mode !== "website") return null;
      return n >= 5
        ? { status: "fail", measured: `${n}/8 template landing signals` }
        : n >= 4
          ? { status: "warn", measured: `${n}/8 template landing signals` }
          : pass(`${n}/8 template signals`);
    },
  },
  {
    id: "visual-appeal",
    title: "Visual focal point and media balance",
    measures:
      "Website mode: presence of real visuals (images, canvases, videos, large SVGs/diagrams, tables) across sections, plus canvas/marquee/reduced-motion summary.",
    fix: "A marketing page with zero visuals and only grey text boxes passes anti-slop rules yet reads as flat. Add a real product preview, interactive canvas/SVG visual, or data chart — inspect imageLight/imageDark in compare_components (hero, text-effect, bento, chart) before building.",
    run(a, c) {
      if (c.mode !== "website" || !a.visuals) return null;
      const v = a.visuals;
      const canvases = v.canvases ?? 0;
      const videos = v.videos ?? 0;
      const largeSvgs = v.largeSvgs ?? 0;
      const bigImages = a.style?.bigImages ?? 0;
      const madeVisuals = bigImages + canvases + videos + largeSvgs;
      const totalSections = v.totalSections ?? 0;
      const mediaSections = v.mediaSections ?? 0;
      const marquees = v.marqueeTracks ?? 0;
      const parts: string[] = [];
      if (canvases) {
        const vpPct = v.canvasArea ? ` (${fmt(v.canvasArea / 10)}% vp)` : "";
        parts.push(`${canvases} canvas${canvases === 1 ? "" : "es"}${vpPct}`);
      }
      if (bigImages) parts.push(`${bigImages} hero image${bigImages === 1 ? "" : "s"}`);
      if (videos) parts.push(`${videos} video${videos === 1 ? "" : "s"}`);
      if (largeSvgs) parts.push(`${largeSvgs} large SVG${largeSvgs === 1 ? "" : "s"}`);
      if (marquees) {
        parts.push(
          `${marquees} marquee${marquees === 1 ? "" : "s"}${v.reducedMotionSafe ? " (reduced-motion safe)" : " (no reduced-motion rule)"}`,
        );
      }
      const secSummary =
        totalSections > 0 ? `${mediaSections}/${totalSections} sections visual` : "";
      const summary = [parts.join(", ") || "0 visuals", secSummary].filter(Boolean).join("; ");
      const textOnlyFlat = (a.textChars ?? 0) >= 400 && madeVisuals === 0 && mediaSections === 0;
      const monochromeFlat =
        totalSections >= 4 && mediaSections === 0 && accentFamilies(a).brand.length === 0;
      if (textOnlyFlat || monochromeFlat) return { status: "warn", measured: summary };
      return pass(summary);
    },
  },
  {
    id: "dashboard-template",
    title: "Not the template dashboard",
    measures:
      "'Welcome back', 4 KPI cards with icon tiles, arrow deltas, 'Recent activity', 'Upgrade to Pro', placeholder avatar.",
    fix: "Lead with the user's main job; summaries small and in context; no greeting header.",
    run(a, c) {
      const n = a.style?.dashboardTemplate;
      if (!isNum(n) || c.mode !== "platform") return null;
      return n >= 3
        ? { status: "fail", measured: `${n}/7 template dashboard signals` }
        : n >= 2
          ? { status: "warn", measured: `${n}/7 template dashboard signals` }
          : pass(`${n}/7 template signals`);
    },
  },
  {
    id: "tasteful-default",
    title: "Not the 'tasteful AI' default",
    measures:
      "Serif/italic display headings + warm cream background + big photos or orange/terracotta accent (the 2025–26 convergent look).",
    fix: "Keep it only if the brief and references chose it (name them in specs.fontFamilies); otherwise derive type and colour from the references.",
    run(a, c) {
      const serif = a.type?.serifHeadings;
      if (!isNum(serif)) return null;
      const pb = c.specs?.protectedBrand;
      if (pb?.palette?.length || pb?.surface || pb?.imagery)
        return pass("brand palette/surface protected in specs.protectedBrand");
      const chosen = (c.specs?.fontFamilies ?? []).some(
        (f) =>
          /serif|garamond|fraunces|playfair|instrument|newsreader|tiempos/i.test(f) &&
          !/sans/i.test(f),
      );
      const cream = !!a.style?.warmNeutralBg;
      const signals = [
        serif >= 500,
        cream,
        (a.style?.bigImages ?? 0) >= 1,
        accentFamilies(a).brand.includes("orange"),
        (a.type?.italicDisplay ?? 0) >= 1,
      ].filter(Boolean).length;
      if (signals >= 3 && !chosen)
        return {
          status: "warn",
          measured: `${signals}/5 convergence signals (serif display ${fmt(serif / 10)}%, cream bg ${cream})`,
        };
      return pass(`${signals}/5 convergence signals`);
    },
  },
  {
    id: "default-kit",
    title: "Defaults chosen, not inherited",
    measures:
      "Default UI font + stock icon set + one dominant radius, with no committed font spec.",
    fix: "Commit fonts, accent and radius in specs with a reason (from the brief/references). The default is fine only when chosen.",
    run(a, c) {
      const fam = (a.type?.families?.[0]?.[0] as string | undefined) ?? "";
      if (!fam) return null;
      const kit =
        DEFAULT_KIT_FONTS.test(fam) &&
        (a.style?.lucide ?? 0) >= 6 &&
        (a.shape?.topRadiusShare ?? 0) >= 700;
      if (kit && !c.specs?.fontFamilies?.length)
        return {
          status: "warn",
          measured: `${fam} + ${a.style?.lucide} stock icons + one radius, no font spec`,
        };
      return pass(fam);
    },
  },
  // Type & colour ----------------------------------------------------------------------------
  {
    id: "type-scale",
    title: "Type has roles",
    measures:
      "Font sizes carrying ≥1% of text (limit 6 app / 8 website, +1 dense), 3+ steps closer than 1.08× (steps on your declared `specs.typeSizes` scale are exempt; sizes off it count), weights, families (excl. mono).",
    fix: "4–6 sizes with named roles (≥1.125× apart), 2–3 weights, 1–2 families.",
    lookFor: "the reference's measured type sizes (specs.typeSizes)",
    run(a, c) {
      const limit = (c.mode === "website" ? 8 : 6) + (c.dials.density === "dense" ? 1 : 0);
      // A declared token scale (specs.typeSizes) is a decision: steps on it are never "near
      // duplicates" (e.g. 14 / 15 / 16 as text-sm, text-ui, body). Only off-scale sizes count.
      const declared = c.specs?.typeSizes ?? [];
      const onScale = (x: number) => declared.some((d) => Math.abs(d - x) <= 0.5);
      const sizes = usedSizes(a);
      if (!sizes.length) {
        const reported = a.type?.reportedDistinctSizes;
        if (!isNum(reported)) return null;
        const m = `${reported} distinct font size${reported === 1 ? "" : "s"}`;
        if (reported > limit + 2) return { status: "fail", measured: m };
        if (reported > limit) return { status: "warn", measured: m };
        return pass(m);
      }
      const close = sizes.filter(
        (s, i) =>
          i > 0 &&
          s / (sizes[i - 1] ?? s) < 1.08 &&
          s - (sizes[i - 1] ?? s) >= 0.5 &&
          !(onScale(s) && onScale(sizes[i - 1] ?? s)),
      );
      const off = declared.length ? sizes.filter((x) => !onScale(x)) : [];
      const weights = (a.type?.weights ?? []).filter(
        (w) => (w?.[1] ?? 0) / Math.max(1, a.textChars ?? 1) >= 0.01,
      ).length;
      const fams = (a.type?.families ?? []).filter(
        (f) =>
          f &&
          !/mono|menlo|consolas|courier/i.test(String(f[0])) &&
          (Number(f[1]) || 0) / Math.max(1, a.textChars ?? 1) >= 0.02,
      ).length;
      const m = `${sizes.length} sizes (${sizes.join("/")}px), ${weights} weights, ${fams} families${off.length ? `; off your scale: ${off.join("/")}px` : ""}`;
      const count = declared.length
        ? off.length + Math.min(sizes.length - off.length, limit)
        : sizes.length;
      if (count > limit + 2 || fams >= 4) return { status: "fail", measured: m };
      if (count > limit || off.length >= 2 || close.length >= 3 || weights >= 5 || fams >= 3)
        return {
          status: "warn",
          measured: close.length >= 3 ? `${m}; near-duplicate steps ${close.join("/")}px` : m,
        };
      return pass(m);
    },
  },
  {
    id: "min-text-size",
    title: "Readable sizes, nothing shrunk to fit",
    measures:
      "Any text under the floor (13px on websites and Kesai's own UI, 12px in other apps; a declared type scale doesn't lower it), with the selector of each run; share under 12px; body under 14px.",
    fix: "Body 14–15px; nothing under the floor (13px house rule), including kbd hints, chip counts and table metadata; reflow instead of shrinking.",
    run(a, c) {
      const small = a.type?.small;
      if (!isNum(small)) {
        const reportedMin = a.type?.reportedSmallestPx;
        if (!isNum(reportedMin)) return null;
        if (reportedMin < 11)
          return { status: "fail", measured: `smallest text ${fmt(reportedMin, "px")} (<11px)` };
        if (reportedMin < 12)
          return { status: "warn", measured: `smallest text ${fmt(reportedMin, "px")} (<12px)` };
        return pass(`smallest text ${fmt(reportedMin, "px")}`);
      }
      const sizes = usedSizes(a);
      const min = sizes[0];
      const body = a.type?.bodyPx;
      const ex = list(a.type?.smallExamples as string[], 2);
      // The floor wins over a declared scale: a token at 11px is still 11px text.
      const g = a.gate?.sub13;
      const under =
        c.floor === 13 && isNum(g?.chars)
          ? g.chars
          : (a.type?.sizes ?? [])
              .filter((p): p is Pair => Array.isArray(p) && isNum(p[0]) && p[0] < c.floor - 0.01)
              .reduce((n, [, chars]) => n + chars, 0);
      const where = strs((g?.examples ?? []).filter((e) => Number.parseFloat(e ?? "") < c.floor));
      if (under > 0)
        return {
          status: "fail",
          measured: `${under} characters under the ${c.floor}px floor${where.length ? ` (${where[0]})` : ex ? ` (${ex})` : ""}`,
          evidence: where.length
            ? (g?.examples ?? [])
                .filter((e): e is string => Number.parseFloat(e ?? "") < c.floor)
                .slice(0, 8)
            : undefined,
        };
      if ((isNum(min) && min < 11) || small > 100 || (c.phone && small > 40))
        return {
          status: "fail",
          measured: `${fmt(small / 10)}% of text under 12px, smallest ${fmt(min, "px")}${ex ? ` (${ex})` : ""}`,
        };
      // A body size the committed/reference specs chose is a decision, not a defect.
      const chosen =
        isNum(body) && (c.specs?.typeSizes ?? []).some((x) => Math.abs(x - body) <= 0.5);
      if (isNum(body) && !chosen && body < 14)
        return { status: "warn", measured: `body text ${body}px (house rule 14–15px)` };
      if (small > 30)
        return {
          status: "warn",
          measured: `${fmt(small / 10)}% of text under 12px${ex ? ` (${ex})` : ""}`,
        };
      return pass(`body ${fmt(body, "px")}, ${fmt(small / 10)}% under 12px`);
    },
  },
  {
    id: "accent-count",
    title: "Accent count fits the expression dial",
    measures:
      "Saturated colour families with real use (excluding small status colours and chart SVG).",
    fix: "One accent for primary action, selection and focus (2–3 on expressive websites); status colours only for status.",
    lookFor: "how many accents the reference uses and where",
    run(a, c) {
      const baseLimit =
        c.specs?.accentCount ??
        (c.dials.expression === "expressive" ? 3 : c.dials.expression === "quiet" ? 1 : 2);
      const protectedCount = c.specs?.protectedBrand?.palette?.length ?? 0;
      const limit = Math.max(baseLimit, protectedCount);
      if (!a.color?.families) {
        const reported = a.color?.reportedAccentCount;
        if (!isNum(reported)) return null;
        const m = `${reported} accent color${reported === 1 ? "" : "s"}`;
        if (reported > limit + 1) return { status: "fail", measured: m };
        if (reported > limit) return { status: "warn", measured: m };
        return pass(m);
      }
      const { brand, status } = accentFamilies(a);
      const m = `${brand.length} accents (${brand.join(", ") || "none"})${status.length ? ` + status ${status.join("/")}` : ""}`;
      if (brand.length > limit + 1) return { status: "fail", measured: m };
      if (brand.length > limit) return { status: "warn", measured: m };
      return pass(m);
    },
  },
  {
    id: "type-details",
    title: "Type details",
    measures:
      "Monospace outside code/tables, tight tracking on body text, tight leading, title case everywhere, oversized hero H1, centred text, decorative arrows on links.",
    fix: "Mono only for code and data; normal tracking on body; line-height ~1.5 for reading; sentence case; hero H1 under half the first screen; left-align reading text.",
    run(a, c) {
      const t = a.type;
      if (!t || !isNum(t.mono)) return null;
      const issues = [
        (t.mono ?? 0) > 150 ? `${fmt((t.mono ?? 0) / 10)}% monospace outside code` : "",
        (t.tightBody ?? 0) >= 3 ? `${t.tightBody} tight-tracked body blocks` : "",
        (t.tightLeading ?? 0) >= 2 ? `${t.tightLeading} paragraphs with leading <1.3` : "",
        (t.titleCase ?? 0) > 600 ? "Title Case on most headings/buttons" : "",
        (t.h1Share ?? 0) > 450
          ? `hero H1 fills ${fmt((t.h1Share ?? 0) / 10)}% of the first screen`
          : "",
        c.mode === "website" && (a.text?.centered ?? 0) > 700
          ? `${fmt((a.text?.centered ?? 0) / 10)}% of text centred`
          : "",
        (a.text?.arrowLinks ?? 0) >= 4 ? `${a.text?.arrowLinks} links/buttons ending in →` : "",
        (a.text?.flush ?? 0) >= 2 ? `${a.text?.flush} text blocks touching the viewport edge` : "",
      ].filter(Boolean);
      if (issues.length >= 3) return { status: "fail", measured: issues.join("; ") };
      if (issues.length) return { status: "warn", measured: issues.join("; ") };
      return pass("type details ok");
    },
  },
  // Accessibility & basics -------------------------------------------------------------------
  {
    id: "contrast",
    title: "Text contrast ≥ 4.5:1 (3:1 large)",
    measures:
      "WCAG contrast of every text node against its composited background; grey text on tinted backgrounds.",
    fix: "Raise text contrast with the theme's foreground tokens; on tinted surfaces use a darker tint of the same hue, not grey.",
    run(a) {
      const f = a.contrast?.fails;
      if (!isNum(f)) return null;
      const w = (a.contrast?.worst ?? [])
        .slice(0, 2)
        .map((x) => `"${x?.t}" ${x?.r}:1`)
        .join(", ");
      const checked = a.contrast?.checked ?? 0;
      const covTotal = a.coverage?.textElements;
      const covSuffix =
        isNum(covTotal) && covTotal > 0 ? ` (${checked}/${covTotal} text elements measured)` : "";
      if (f >= 1)
        return {
          status: "fail",
          measured: `${f} of ${checked} text nodes below contrast (${w})${covSuffix}`,
        };
      if ((a.contrast?.greyOnTint ?? 0) >= 3)
        return {
          status: "warn",
          measured: `${a.contrast?.greyOnTint} grey text on tinted backgrounds${covSuffix}`,
        };
      if (isNum(covTotal) && covTotal >= 10 && checked / covTotal < 0.5)
        return {
          status: "warn",
          measured: `only ${checked}/${covTotal} text elements measured (scroll or settle animations before auditing)`,
        };
      return pass(`${checked} text nodes pass${covSuffix}`);
    },
  },
  {
    id: "targets",
    title: "Tap targets",
    measures:
      "Interactive elements under 24×24px whose 24px circle hits another target (fail, WCAG 2.2 spacing exception applies), and controls (buttons, inputs, tabs) under 44×44px: at touch widths ≤768px, more than 5 or a small filled action fails; 3+ on phone widths ≤480px warns; inline text links and chips follow the 24px rule only.",
    fix: "Min 24×24px everywhere (WCAG 2.2), 44×44px on touch; grow the hit area with padding, not the icon.",
    run(a, c) {
      const u = a.targets?.under24;
      if (!isNum(u)) return null;
      if (u >= 1)
        return {
          status: "fail",
          measured: `${u} targets under 24px (${list(a.targets?.examples as string[], 2)})`,
        };
      // Touch widths (≤768): more than 5 small controls, or any small filled action, fails.
      const w = a.vp?.w ?? 1440;
      const u44 = a.targets?.under44 ?? 0;
      const p44 = a.gate?.primary44?.n ?? 0;
      if (w <= 768 && (u44 > 5 || p44 > 0))
        return {
          status: "fail",
          measured: [
            u44 > 5 ? `${u44} controls under 44px at ${w}px` : "",
            p44 ? `${p44} filled action${p44 === 1 ? "" : "s"} under 44px tall` : "",
          ]
            .filter(Boolean)
            .join("; "),
          fix: "At touch widths give every control a 44×44px hit area (padding or min-height), the primary action first; inline text links are exempt.",
          evidence: [...strs(a.gate?.primary44?.examples), ...strs(a.targets?.examples44)],
        };
      if (c.phone && u44 >= 3)
        return {
          status: "warn",
          measured: `${a.targets?.under44} controls under 44px on phone${a.targets?.examples44?.length ? ` (${list(a.targets.examples44 as string[], 3)})` : ""}`,
        };
      return pass(`${a.targets?.n} targets ok`);
    },
  },
  {
    id: "focus",
    title: "Visible keyboard focus",
    measures:
      "Focuses up to 40 controls and compares outline/ring/border/background before and after.",
    fix: "Add a :focus-visible ring (2px, offset, accent or foreground colour) to every control.",
    run(a) {
      const t = a.focus?.tested;
      if (!isNum(t) || t === 0) return null;
      const n = a.focus?.none ?? 0;
      if (n >= 1)
        return {
          status: "fail",
          measured: `${n} of ${t} controls show no focus change (${list(a.focus?.examples as string[], 2)})`,
          evidence: strs(a.focus?.examples),
        };
      const unv = a.focus?.unverified ?? 0;
      if (unv >= 1)
        return {
          status: "warn",
          measured: `${unv} of ${t} controls could not verify :focus-visible programmatically (tab through to confirm)`,
          evidence: strs(a.focus?.unverifiedExamples),
        };
      return pass(`${t} controls show focus`);
    },
  },
  // Visual quality (audit/12 + the screenshot probe) ------------------------------------------
  {
    id: "state-delta",
    title: "Hover, focus and press are visible",
    measures:
      "Screenshot probe: drives a real mouse hover, keyboard focus and mouse press on up to 12 first-viewport controls and measures the share of each control's pixels that change from rest.",
    fix: "Give every control a visible :hover (background or underline), a :focus-visible ring and a pressed state on buttons (a darker fill or 1px inset), all from theme tokens.",
    run(a) {
      const d = a.probe?.states?.deltas;
      if (!Array.isArray(d) || !d.length) return null;
      // Under 0.5% of the control's pixels is no visible change (a subtle #fff → #f4f5f7 hover moves 4%+).
      const none = (v: unknown) => isNum(v) && v < 0.005;
      const names = (xs: typeof d) => [...new Set(xs.map((x) => x?.desc ?? "?"))];
      const noFocus = d.filter((x) => none(x?.focus));
      const noHover = d.filter((x) => x?.kind !== "field" && none(x?.hover));
      const noPress = d.filter((x) => x?.kind === "button" && none(x?.active));
      const evidence = [
        ...noFocus.map((x) => `${x?.desc}: no pixel change on keyboard focus`),
        ...noHover.map((x) => `${x?.desc}: no pixel change on hover`),
        ...noPress.map((x) => `${x?.desc}: no pixel change when pressed`),
      ];
      if (noFocus.length)
        return {
          status: "fail",
          measured: `${noFocus.length} of ${d.length} controls look the same with keyboard focus (${list(names(noFocus), 3)})${noHover.length ? `; ${noHover.length} with no hover` : ""}`,
          evidence,
        };
      if (noHover.length || noPress.length)
        return {
          status: "warn",
          measured: [
            noHover.length
              ? `${noHover.length} of ${d.length} controls show no hover (${list(names(noHover), 3)})`
              : "",
            noPress.length
              ? `${noPress.length} buttons show no pressed state (${list(names(noPress), 2)})`
              : "",
          ]
            .filter(Boolean)
            .join("; "),
          evidence,
        };
      return pass(`${d.length} controls change visibly on hover, focus and press`);
    },
  },
  {
    id: "focus-order",
    title: "Tab order follows the reading order",
    measures:
      "Screenshot probe: Tabs through the page and flags a stop that jumps back up the page within the same column; audit: positive tabindex and flex/grid reordering (row-reverse, order) around focusable children.",
    fix: "Make DOM order match visual order: drop positive tabindex, and reorder the markup instead of using order or *-reverse on rows with links or buttons.",
    run(a) {
      const back = a.probe?.focusOrder?.backward;
      const dom = a.quality?.focusDom;
      if (!isNum(back) && !dom) return null;
      const pos = dom?.positiveTabindex ?? 0;
      const re = dom?.reordered ?? 0;
      const evidence = [
        ...strs(a.probe?.focusOrder?.examples).map((e) => `Tab jumps back: ${e}`),
        ...(pos ? [`${pos} element${pos === 1 ? "" : "s"} with tabindex > 0`] : []),
        ...strs(dom?.examples).map((e) => `reordered: ${e}`),
      ];
      const causes = [
        pos ? `${pos} positive tabindex` : "",
        re ? `${re} reordered row${re === 1 ? "" : "s"}` : "",
      ].filter(Boolean);
      // A measured backward jump with a cause in the DOM is a confirmed failure (WCAG 2.4.3).
      if ((back ?? 0) >= 1 && causes.length)
        return {
          status: "fail",
          measured: `Tab jumps back up the page ${back}× (${causes.join(", ")})`,
          evidence,
        };
      if ((back ?? 0) >= 1 || causes.length)
        return {
          status: "warn",
          measured:
            (back ?? 0) >= 1
              ? `Tab jumps back up the page ${back}×`
              : `${causes.join(", ")}: focus order may not match what's on screen`,
          evidence,
        };
      return pass(
        isNum(back)
          ? `${a.probe?.focusOrder?.stops} Tab stops in reading order`
          : "no tab-order overrides",
      );
    },
  },
  {
    id: "apca-contrast",
    title: "Perceptual contrast (APCA)",
    measures:
      "APCA Lc (W3 0.0.98G) of every text node against its background, alongside WCAG: body text under Lc 45, large or bold text under Lc 30. Catches thin grey text on dark surfaces that passes the WCAG ratio.",
    fix: "Use the theme's muted foreground token, not a hand-picked grey; on dark surfaces lift muted text to ≥ Lc 45 (about #9ca3af on #0a0a0a) or make it larger.",
    run(a) {
      const x = a.contrast?.apca;
      if (!x || !isNum(x.low)) return null;
      return x.low >= 1
        ? {
            status: "warn",
            measured: `${x.low} text node${x.low === 1 ? "" : "s"} below APCA Lc 45/30 (${list(strs(x.examples), 2)})`,
            evidence: strs(x.examples),
          }
        : pass("all text clears APCA Lc 45 (body) / 30 (large)");
    },
  },
  {
    id: "invisible-borders",
    title: "Borders and fields you can see",
    measures:
      "Borders under 1.12:1 against both sides (they vanish, most often after switching to dark) and inputs whose edge and fill both disappear into the page.",
    fix: "Use the theme's border token for both themes (it has a dark value); a field needs a visible edge or fill (≥ 3:1 for its boundary, WCAG 1.4.11).",
    run(a) {
      const q = a.quality;
      if (!q || !isNum(q.ghostBorders)) return null;
      const ev = strs(q.ghostExamples);
      if ((q.ghostFields ?? 0) >= 1)
        return {
          status: "fail",
          measured: `${q.ghostFields} input${q.ghostFields === 1 ? "" : "s"} with no visible edge${q.ghostBorders ? `; ${q.ghostBorders} invisible borders` : ""}`,
          evidence: ev,
        };
      if (q.ghostBorders >= 3)
        return {
          status: "warn",
          measured: `${q.ghostBorders} borders under 1.12:1 on both sides (${list(ev, 2)})`,
          evidence: ev,
        };
      return pass("borders are visible");
    },
  },
  {
    id: "image-blowout",
    title: "Images sit in the theme",
    measures:
      "Screenshot probe: images and screenshots whose mean luminance is above 0.8 while the 8px around them is under 0.2 (a white screenshot glaring on a dark page).",
    fix: 'Serve a dark screenshot through <picture><source media="(prefers-color-scheme: dark)">, or frame the light one in a surface that steps down to it.',
    run(a) {
      const b = a.probe?.blowout;
      if (!b || !isNum(b.n)) return null;
      return b.n >= 1
        ? {
            status: "warn",
            measured: `${b.n} image${b.n === 1 ? "" : "s"} glare on the ${a.theme ?? ""} surface (${list(strs(b.examples), 2)})`,
            evidence: strs(b.examples),
          }
        : pass("no image glares against its surface");
    },
  },
  {
    id: "reduced-motion",
    title: "Reduced motion means no movement",
    measures:
      "Screenshot probe with prefers-reduced-motion: reduce: running animations and transitions that change anything but opacity (spinners and progress bars exempt).",
    fix: "Wrap transforms, slides and scroll effects in @media (prefers-reduced-motion: no-preference), or swap them for an opacity fade.",
    run(a) {
      const m = a.probe?.motion;
      if (!m || !isNum(m.n)) return null;
      return m.n >= 1
        ? {
            status: "fail",
            measured: `${m.n} animation${m.n === 1 ? " still moves" : "s still move"} with reduced motion (${list(strs(m.examples), 2)})`,
            evidence: strs(m.examples),
          }
        : pass("only opacity animates with reduced motion");
    },
  },
  {
    id: "focal-point",
    title: "One clear focal point above the fold",
    measures:
      "Screenshot probe: salience (ink × contrast × height on screen) of headings, buttons and media in the first viewport; the top one should carry clearly more than the next.",
    fix: "Make one thing win: a larger or heavier h1, or the one primary button; step the competing heading or image down in size or contrast.",
    lookFor: "how one element (headline or product shot) owns the first viewport",
    run(a) {
      const f = a.probe?.focal;
      if (!f || !isNum(f.ratio)) return null;
      const top = f.top ?? [];
      const first = top[0];
      const second = top[1];
      // Two things nearly tied and neither owning half the salience: the eye has nowhere to land.
      if (f.ratio < 1.5 && (first?.share ?? 1) < 0.5)
        return {
          status: "warn",
          measured: `no focal point: ${first?.desc} (${Math.round((first?.share ?? 0) * 100)}%) vs ${second?.desc} (${Math.round((second?.share ?? 0) * 100)}%)`,
          evidence: top.map(
            (t) => `${t?.desc}: ${Math.round((t?.share ?? 0) * 100)}% of first-viewport salience`,
          ),
        };
      return pass(`${first?.desc ?? "one element"} leads (${fmt(f.ratio)}× the next)`);
    },
  },
  {
    id: "vertical-rhythm",
    title: "Section gaps share a rhythm",
    measures:
      "Gaps between the main column's top-level sections: two gaps a few px apart (84 vs 92) read as a mistake, not a choice.",
    fix: "Pick one section gap from the spacing scale (e.g. 64 or 96) and use it everywhere; vary it only by a clear step.",
    run(a) {
      const r = a.quality?.rhythm;
      if (!r || !isNum(r.near)) return null;
      return r.near >= 1
        ? {
            status: "warn",
            measured: `section gaps almost match (${list(strs(r.examples), 2)})`,
            evidence: strs(r.examples),
          }
        : pass(
            `${(r.gaps ?? []).length} section gap${(r.gaps ?? []).length === 1 ? "" : "s"} in rhythm`,
          );
    },
  },
  {
    id: "image-scale",
    title: "Screenshots are readable",
    measures:
      "Large screenshots (≥ 1000px wide) shown under 35% of their size and under half the column: a thumbnail of text nobody can read.",
    fix: "Show the screenshot at column width, crop to the part that matters, or link a thumbnail to the full size.",
    run(a) {
      const q = a.quality;
      if (!q || !isNum(q.thumbs)) return null;
      return q.thumbs >= 1
        ? {
            status: "warn",
            measured: `${q.thumbs} screenshot${q.thumbs === 1 ? "" : "s"} shrunk to a thumbnail (${list(strs(q.thumbExamples), 2)})`,
            evidence: strs(q.thumbExamples),
          }
        : pass("screenshots shown at a readable scale");
    },
  },
  {
    id: "alignment",
    title: "Shared left edges",
    measures:
      "Text blocks in one section whose left edges are 3–8px apart: close enough to look intended, far enough to look wrong.",
    fix: "Snap them to one edge: remove the stray padding or margin, or indent by a full spacing step (16px+) if the offset is meant.",
    run(a) {
      const al = a.quality?.align;
      if (!al || !isNum(al.near)) return null;
      return al.near >= 1
        ? {
            status: "warn",
            measured: `${al.near} near-miss left edge${al.near === 1 ? "" : "s"}`,
            evidence: strs(al.examples),
          }
        : pass("text shares left edges");
    },
  },
  {
    id: "heading-breaks",
    title: "Headings without widows or orphans",
    measures:
      "Headings whose last line is one short word (under 20% of the longest line), and section headings with nothing after them.",
    fix: "Use text-wrap: balance on headings; remove a heading with no content, or move it next to the content it names.",
    run(a) {
      const h = a.quality?.headings;
      if (!h || !isNum(h.widows)) return null;
      const n = h.widows + (h.orphans ?? 0);
      return n >= 1
        ? {
            status: "warn",
            measured: [
              h.widows ? `${h.widows} widowed heading${h.widows === 1 ? "" : "s"}` : "",
              h.orphans
                ? `${h.orphans} heading${h.orphans === 1 ? "" : "s"} with nothing after`
                : "",
            ]
              .filter(Boolean)
              .join(", "),
            evidence: strs(h.examples),
          }
        : pass("headings break cleanly");
    },
  },
  // The design-lead gate (audit/12) ----------------------------------------------------------
  {
    id: "flat-headings",
    title: "Section headings stand above body text",
    measures:
      "h2s (outside nav and footer) under 1.25× the body size, or, at weight ≥600, under body + 2px: a heading the size of the text it heads doesn't start a section. Fails on websites and Kesai's own UI (2+, or every h2); in apps, where semibold panel titles sit a px over body, warns only on an h2 at body size or regular weight.",
    fix: "Set h2 at least 1.25× body (e.g. 18–20px over 14–15px body) from the type scale; weight alone doesn't make a heading.",
    run(a, c) {
      const f = a.gate?.flatHeads;
      if (!f || !isNum(f.n) || !f.h2) return null;
      // A dense app's semibold panel titles a px over body are a convention; a page's sections,
      // and a heading at body size or regular weight, are not.
      const strict = c.house || c.mode === "website";
      const n = strict ? f.n : (f.same ?? f.n);
      if (!n) return pass(`${f.h2} h2 above ${fmt(f.body, "px")} body`);
      return {
        status: strict && (n >= 2 || n === f.h2) ? "fail" : "warn",
        measured: `${n} of ${f.h2} h2 barely larger than ${fmt(f.body, "px")} body text (${strict ? "needs 1.25× body, or semibold and 2px larger" : "same size or regular weight"})`,
        evidence: strs(f.examples),
      };
    },
  },
  {
    id: "cut-copy",
    title: "Copyable text shown whole",
    measures:
      "Code, commands and text beside a Copy control cut by an ellipsis or overflow (fail; a title tooltip doesn't count, touch never shows it); figure captions cut the same way (warn).",
    fix: "Wrap the command (overflow-wrap: anywhere; white-space: pre-wrap) or let its row scroll with a visible cue; never ellipsize what people copy or read to compare.",
    run(a) {
      const g = a.gate;
      if (!g?.cutCopy || !isNum(g.cutCopy.n)) return null;
      if (g.cutCopy.n)
        return {
          status: "fail",
          measured: `${g.cutCopy.n} copyable line${g.cutCopy.n === 1 ? "" : "s"} cut off`,
          evidence: strs(g.cutCopy.examples),
        };
      if (g.cutCaptions?.n)
        return {
          status: "warn",
          measured: `${g.cutCaptions.n} caption${g.cutCaptions.n === 1 ? "" : "s"} cut off`,
          evidence: strs(g.cutCaptions.examples),
        };
      return pass("copyable text and captions shown whole");
    },
  },
  {
    id: "stills",
    title: "Stills show something, pairs compare like for like",
    measures:
      "Screenshot probe: images ≥200×120 whose pixels are ≥98.5% one flat colour (an off-frame or failed capture: fail). Audit: two images shown as a pair whose natural sizes differ by 1–30% (one cropped or padded differently: warn).",
    fix: "Recapture the blank still framed on the part; capture both sides of a pair at the same size and crop, so the comparison is like for like.",
    run(a) {
      const blank = a.probe?.stills;
      const pairs = a.gate?.pairs;
      if (!blank && !pairs) return null;
      if (blank?.blank)
        return {
          status: "fail",
          measured: `${blank.blank} of ${blank.checked} stills blank`,
          evidence: strs(blank.examples),
        };
      if (pairs?.n)
        return {
          status: "warn",
          measured: `${pairs.n} mismatched image pair${pairs.n === 1 ? "" : "s"}`,
          evidence: strs(pairs.examples),
        };
      return pass(blank ? `${blank.checked} stills have content` : "image pairs match");
    },
  },
  {
    id: "edgeless-surfaces",
    title: "Surfaces have an edge",
    measures:
      "Panels ≥160×80 whose fill is within 0.04 OKLCH lightness of what's behind them, with no border, ring or shadow that visibly moves lightness (the dark-theme stage that melts into the page).",
    fix: "Give the surface a 1px hairline (--line) in both themes, or a clearer fill step; a black shadow on a near-black page shows nothing.",
    run(a) {
      const s = a.gate?.surfaces;
      if (!s || !isNum(s.n)) return null;
      return s.n
        ? {
            status: "warn",
            measured: `${s.n} surface${s.n === 1 ? "" : "s"} with no visible edge`,
            evidence: strs(s.examples),
          }
        : pass("surfaces have a visible edge");
    },
  },
  {
    id: "far-controls",
    title: "Controls in view of what they change",
    measures:
      "At ≥1024px: a control (aria-controls, toolbar, tab list, radio group) and the top of the region it changes can't fit on one screen, so a click changes something out of view.",
    fix: "Put the controls directly above or beside the region (sticky if it's tall), or cap the region's height so both fit.",
    run(a) {
      const f = a.gate?.farControls;
      if (!f || !isNum(f.n) || (a.vp?.w ?? 1440) < 1024) return null;
      return f.n
        ? {
            status: "warn",
            measured: `${f.n} control${f.n === 1 ? "" : "s"} out of view of ${f.n === 1 ? "its" : "their"} region`,
            evidence: strs(f.examples),
          }
        : pass("controls sit with what they change");
    },
  },
  {
    id: "label-columns",
    title: "Label lists share a value column",
    measures:
      "Label/value lists (dl) stacked in one column whose values start at different x: the eye zig-zags between them.",
    fix: "Give the lists one label width (a shared grid-template-columns or a fixed dt width) so every value starts on the same line.",
    run(a) {
      const l = a.gate?.labelCols;
      if (!l || !isNum(l.lists)) return null;
      const xs = (l.xs ?? []).filter(isNum);
      return l.lists >= 2 && xs.length
        ? {
            status: "warn",
            measured: `${l.lists} label lists with values starting at ${[...new Set(xs)].join("/")}px`,
          }
        : pass("label lists share a value column");
    },
  },
  {
    id: "said-twice",
    title: "Each fact said once",
    measures:
      'A label repeated as its value\'s first word ("Fixes: Fixes 2 issues"), and two lines in one section that share a phrase and both give a percentage.',
    fix: "Drop the repeated word from the value, or merge the two lines into one statement of the number.",
    run(a) {
      const t = a.gate?.twice;
      if (!t || !isNum(t.n)) return null;
      return t.n
        ? {
            status: "warn",
            measured: `${t.n} fact${t.n === 1 ? "" : "s"} said twice`,
            evidence: strs(t.examples),
          }
        : pass("no fact said twice");
    },
  },
  {
    id: "names",
    title: "Controls have names",
    measures: "Buttons with no text, aria-label or title.",
    fix: "Give icon buttons an aria-label and a tooltip with the same name.",
    run(a) {
      const u = a.buttons?.unnamed;
      if (!isNum(u)) return null;
      return u >= 1
        ? { status: "fail", measured: `${u} unnamed buttons` }
        : pass("all buttons named");
    },
  },
  {
    id: "tabular-nums",
    title: "Numbers line up",
    measures: "Numeric table cells using tabular figures; numeric columns with mixed alignment.",
    fix: "font-variant-numeric: tabular-nums on numeric cells; right-align numeric columns, header included.",
    swap: "data-table",
    run(a) {
      const n = a.tables?.numeric;
      if (!isNum(n) || n === 0) return null;
      const t = a.tables?.tabular ?? 0;
      const mixed = a.tables?.mixedCols ?? 0;
      if (mixed >= 1 || (n >= 4 && t / n < 0.8))
        return {
          status: "fail",
          measured: `${t}/${n} numeric cells tabular, ${mixed} columns with mixed alignment`,
        };
      return pass(`${t}/${n} tabular, aligned`);
    },
  },
  {
    id: "overflow",
    title: "No horizontal overflow",
    measures:
      "Page wider than the viewport (and which element pushes it); text overflowing its box; text cells squeezed under 56px and truncated; cards touching the viewport edge.",
    fix: "Find the overflowing element at this width; let it wrap or scroll inside its own container.",
    run(a) {
      const o = a.layout?.overflowX;
      if (o === undefined) return null;
      const t = a.layout?.overflowText ?? 0;
      const flushC = a.layout?.flushCards ?? 0;
      const crushed = a.layout?.crushed ?? 0;
      if (crushed >= 2)
        return {
          status: "fail",
          measured: `${crushed} text cells squeezed under 56px and cut off (${list(a.layout?.crushedExamples as string[], 2)})`,
          fix: "At this width, reflow the row (stack fields, drop secondary columns into the row's detail) instead of truncating every cell.",
          evidence: strs(a.layout?.crushedExamples),
        };
      if (o || t >= 1)
        return {
          status: "fail",
          measured: [
            o
              ? `page scrolls sideways at ${a.vp?.w}px${a.layout?.overflowXBy ? ` (${a.layout.overflowXBy}px too wide)` : ""}`
              : "",
            t ? `${t} text elements overflow their box` : "",
          ]
            .filter(Boolean)
            .join("; "),
          fix: o
            ? "Fix the element named in the evidence at this width: min-width: 0 on grid/flex children, minmax(0, 1fr) tracks, wrap long strings (overflow-wrap: anywhere), or give wide content (tables, code) its own overflow-x: auto wrapper with a visible scroll cue. Don't hide it with overflow-x: hidden on body."
            : "Let the text wrap (overflow-wrap: anywhere for long strings, no fixed width/white-space: nowrap) or truncate it on purpose with text-overflow: ellipsis and the full value in a tooltip.",
          evidence: [...strs(a.layout?.overflowXExamples), ...strs(a.layout?.overflowTextExamples)],
        };
      if (flushC >= 1)
        return { status: "warn", measured: `${flushC} cards touch the viewport edge` };
      return pass("no overflow");
    },
  },
  {
    id: "overlap",
    title: "Nothing covers or collides with content",
    measures:
      "Text covered by another painted element (sampled with elementFromPoint on every text line, scrolling the page; fixed/sticky bars anchored to a viewport edge only count where they can never scroll away, bars pinned mid-screen always count); cards and controls whose boxes intersect without being nested; joined cards whose shared edges are offset 3–48px. Open menus, dialogs, popovers and tooltips, avatar stacks, rotated compositions, backdrops behind content and faint (<30% opacity) washes are ignored.",
    fix: "Give every block its own space: no negative margins or absolute offsets that push one block onto another.",
    run(a) {
      const o = a.overlap;
      if (!o || !isNum(o.text)) return null;
      const text = o.text ?? 0;
      const boxes = o.boxes ?? 0;
      const seams = o.seams ?? 0;
      if (!text && !boxes && !seams) return pass(`${o.sampled ?? 0} text points clear`);
      const fixes = [
        o.floatingBars
          ? "A bar pinned mid-screen covers whatever scrolls under it: anchor it to the top or bottom edge and reserve its space, or let it scroll with the content."
          : "",
        text
          ? "Covered text: reserve the space a fixed/sticky bar takes (padding-top or scroll-padding-top equal to its height; bottom padding for a bottom bar), and move badges or decoration beside the text instead of on it (or behind it with z-index)."
          : "",
        boxes
          ? "Colliding blocks: remove the negative margin / absolute offset / fixed height that pulls one onto the other and let grid or flex place them with a gap; if content overflows a grid cell, use minmax(0, 1fr) tracks and min-width: 0."
          : "",
        seams
          ? "Offset joined cards: either separate them with a gap so the featured card reads as raised on its own, or keep the edges aligned (no negative margin) and mark the featured one with colour or a label."
          : "",
      ].filter(Boolean);
      return {
        status: "fail",
        measured: [
          text
            ? `${text} text elements covered by another element${o.floatingBars ? ` (${o.floatingBars} bar${o.floatingBars > 1 ? "s" : ""} pinned mid-screen)` : ""}`
            : "",
          boxes ? `${boxes} overlapping card/control pairs` : "",
          seams
            ? `${seams} joined cards with offset edges (one appears to lie on top of the next)`
            : "",
        ]
          .filter(Boolean)
          .join("; "),
        fix: fixes.join(" "),
        evidence: [...strs(o.textExamples), ...strs(o.boxExamples), ...strs(o.seamExamples)],
      };
    },
  },
  {
    id: "clipping",
    title: "Nothing is cut off",
    measures:
      "Text cut by an overflow: hidden/clip box (partly cut lines, or some lines hidden) without ellipsis, line-clamp, a fade or a show-more control; charts (SVG/canvas bars, axes, labels) drawn >2px past their card; chart labels overlapping each other (fails) or sitting on a plotted line (warns); tables in a sideways scroller with no visible cue (no scrollbar, edge fade/shadow or 'scroll' hint) hiding ≥16px.",
    fix: "Show all content, or make the cut deliberate and visible.",
    run(a) {
      const c = a.clip;
      if (!c || !isNum(c.text)) return null;
      const text = c.text ?? 0;
      const scroll = c.scrollNoCue ?? 0;
      const chart = c.chartCut ?? 0;
      const edge = c.chartEdge ?? 0;
      const spill = c.chartSpill ?? 0;
      const collide = c.chartCollide ?? 0;
      const onLine = c.chartOnLine ?? 0;
      if (!text && !scroll && !chart && !spill && !collide) {
        if (edge || onLine)
          return {
            status: "warn",
            measured: [
              edge ? `${edge} chart labels touch the chart edge` : "",
              onLine ? `${onLine} chart labels sit on a plotted line` : "",
            ]
              .filter(Boolean)
              .join("; "),
            fix: "Give labels room: pad the plot area inside the SVG so no label sits on its edge, and move labels off the data line (above the end point, or into the legend).",
            evidence: strs(c.chartExamples),
          };
        return pass(c.scrollCued ? `${c.scrollCued} scrollers show a cue` : "nothing cut off");
      }
      const fixes = [
        text
          ? "Cut text: remove the fixed height/width or overflow: hidden so the box grows with its text; if truncation is the design, use text-overflow: ellipsis (one line) or line-clamp (several) and expose the full text (title, tooltip or a show-more)."
          : "",
        chart
          ? "Cut chart labels: pad the plot area inside the SVG (or set overflow: visible on it) so axis and value labels fit; shorten long labels."
          : "",
        collide
          ? "Overlapping chart labels: show fewer ticks (every other date, or first and last), or rotate or abbreviate them, so no two labels share space at any width."
          : "",
        spill
          ? "Chart drawn past its card: size the SVG/canvas to the card's content box (clientWidth includes padding; subtract it, or use width: 100% with a viewBox) and redraw on resize."
          : "",
        scroll
          ? "Hidden table columns: show that the table scrolls (fade or shadow on the cut edge, e.g. a gradient ::after on a wrapper; a visible 'Scroll for more →' hint; or a sticky first column so the cut column visibly slides), or on phones drop secondary columns / stack each row as a card."
          : "",
      ].filter(Boolean);
      return {
        status: "fail",
        measured: [
          text ? `${text} text elements cut off by their container` : "",
          chart ? `${chart} chart labels cut by the chart edge` : "",
          spill ? `${spill} charts drawn past their card` : "",
          collide ? `${collide} chart labels overlap each other` : "",
          scroll ? `${scroll} tables scroll sideways with no visible cue` : "",
        ]
          .filter(Boolean)
          .join("; "),
        fix: fixes.join(" "),
        evidence: [...strs(c.scrollExamples), ...strs(c.textExamples), ...strs(c.chartExamples)],
      };
    },
  },
  {
    id: "entity-marks",
    title: "Entities show their marks",
    measures:
      "Tables and lists of 4+ rows whose heading, label or header names entities (customers, companies, channels, integrations, apps, members, agents, vendors) where no row has a visual mark (an image, inline SVG, or a 16–48px initials badge), or 6+ initials badges on the page in only 1–2 colours.",
    fix: "Show the real-world mark next to each entity, as product UIs do: a simple monogram or mark for (fictional) companies, a plain inline-SVG icon for channels and integrations (email, chat, Slack, GitHub), avatars or initials for people. Inline SVG or data URIs only; never a real company's brand presented as your customer.",
    run(a) {
      const e = a.entities;
      if (!e || !isNum(e.unmarked)) return null;
      const same = e.same ?? 0;
      return e.unmarked || same
        ? {
            status: "warn",
            measured: [
              e.unmarked ? `${e.unmarked} list(s) of entities with no visual marks` : "",
              same
                ? `${same} initials badges in only ${e.colours ?? 1} colour(s): they read as placeholders`
                : "",
            ]
              .filter(Boolean)
              .join("; "),
            evidence: strs(e.examples),
          }
        : pass("entity lists carry marks");
    },
  },
  {
    id: "pricing-layout",
    title: "Plans sit side by side",
    measures:
      "Pricing pages at desktop width: the plan prices (currency figures at ≥22px) sit in one row, at the same height (±12px). Plans stacked as rows (every price in one column, over 200px apart vertically) fail; prices side by side at different heights warn.",
    fix: "Keep the structure people compare plans in: plans as columns side by side, the price at the same height in each, the full comparison below. Put your Character decision inside that layout.",
    run(a, c) {
      if (c.pattern !== "pricing" || (a.vp?.w ?? 0) < 1100) return null;
      const all = (a.prices ?? []).filter(
        (p): p is [number, number, number, string] => Array.isArray(p) && isNum(p[2]),
      );
      // Every currency figure at ≥22px is a plan price candidate; a featured plan may be larger.
      const plans = all;
      if (plans.length < 2) return null;
      const tops = plans.map((p) => p[1]);
      const lefts = plans.map((p) => p[0]);
      const spreadY = Math.max(...tops) - Math.min(...tops);
      const spreadX = Math.max(...lefts) - Math.min(...lefts);
      if (spreadY <= 12)
        return pass(`${plans.length} plan prices side by side, aligned within ${spreadY}px`);
      if (spreadX < 120 && spreadY > 200)
        return {
          status: "fail",
          measured: `${plans.length} plan prices stacked in one column (${spreadY}px apart vertically): plans laid out as rows`,
          evidence: plans.map((p) => `${p[3]} at x=${p[0]}, y=${p[1]}`),
        };
      return {
        status: "warn",
        measured: `${plans.length} plan prices side by side but ${spreadY}px apart vertically`,
        evidence: plans.map((p) => `${p[3]} at x=${p[0]}, y=${p[1]}`),
      };
    },
  },
  {
    id: "truncation",
    title: "Truncated values can still be read",
    measures:
      "Ellipsis or line-clamp that actually cuts text with no title, aria-label, tooltip or link to the full value. Fails in a row's first column (the name that identifies a table or list row); warns elsewhere.",
    fix: "Give the full value a way out: a title or tooltip on the truncated element, or a link to the record; for names that identify a row, widen that column and truncate secondary columns first.",
    run(a) {
      const t = a.truncation;
      if (!t || !isNum(t.n)) return null;
      if (!t.n) return pass("no truncated value is unreadable");
      return {
        status: (t.identity ?? 0) > 0 ? "fail" : "warn",
        measured: `${t.n} truncated values with no way to read them${t.identity ? `, ${t.identity} in a row's first column` : ""}`,
        evidence: strs(t.examples),
      };
    },
  },
  {
    id: "character",
    title: "The committed character decision shows",
    measures:
      "specs.character (playbook Character step): a declared `hero` is the largest type on the page; a declared `accent` colour family is in real use. Skipped without specs.character, which is then reported as missing.",
    fix: "Make the decision visible: put the largest size on the declared figure, or use the declared accent where the decision says. If the screen works better without it, change the decision, don't drop it.",
    run(a, c) {
      const ch = c.specs?.character;
      if (!ch?.decision) return null;
      const issues: string[] = [];
      const ok: string[] = [];
      if (ch.hero) {
        const largest = (a.type?.largest ?? []).filter(
          (p): p is [number, string] => Array.isArray(p) && typeof p[0] === "number",
        );
        const top = largest[0];
        if (!top) return null;
        const hit = largest
          .filter(([size]) => size >= top[0] - 0.5)
          .some(([, text]) => squash(String(text)).includes(squash(ch.hero ?? "")));
        if (hit) ok.push(`"${ch.hero}" is the largest type (${top[0]}px)`);
        else
          issues.push(
            `the largest type (${top[0]}px) is "${top[1]}", not the declared "${ch.hero}"`,
          );
      }
      if (ch.accent) {
        const fam = hexFamily(ch.accent);
        const used = (a.color?.families ?? []).some(
          (row) =>
            row?.f === fam &&
            ((row.uses ?? 0) >= 2 || (row.area ?? 0) >= 1 || (row.text ?? 0) >= 5),
        );
        if (!fam) issues.push(`the declared accent ${ch.accent} isn't a saturated colour`);
        else if (used) ok.push(`${fam} (${ch.accent}) is in use`);
        else issues.push(`the declared accent ${ch.accent} (${fam}) is barely used`);
      }
      if (issues.length) return { status: "warn", measured: issues.join("; ") };
      return pass(ok.join("; ") || `decision recorded: ${ch.decision.slice(0, 80)}`);
    },
  },
  {
    id: "images",
    title: "Images load and keep their shape",
    measures:
      "Broken images (loaded with no pixels); raster images drawn at a different aspect ratio than their file with object-fit: fill (stretched); object-fit: cover crops that show under 40% of the image.",
    fix: "Fix the source; keep the image's aspect ratio (aspect-ratio + object-fit: cover, with object-position on the subject).",
    run(a) {
      const b = a.layout?.brokenImages;
      if (!isNum(b)) return null;
      const d = a.layout?.distorted ?? 0;
      const cr = a.layout?.cropped ?? 0;
      if (b || d)
        return {
          status: "fail",
          measured: [b ? `${b} broken images` : "", d ? `${d} stretched images` : ""]
            .filter(Boolean)
            .join("; "),
          fix: [
            b ? "Broken: fix the path or remove the image; never ship an empty frame." : "",
            d
              ? "Stretched: set aspect-ratio (or one dimension auto) and object-fit: cover with object-position on the subject."
              : "",
          ]
            .filter(Boolean)
            .join(" "),
          evidence: [...strs(a.layout?.brokenImageExamples), ...strs(a.layout?.distortedExamples)],
        };
      if (cr)
        return {
          status: "warn",
          measured: `${cr} images cropped to under 40% of their area`,
          fix: "Use an image closer to the frame's shape, or set object-position so the subject stays in frame.",
          evidence: strs(a.layout?.croppedExamples),
        };
      return pass("images ok");
    },
  },
  {
    id: "console-errors",
    title: "No script errors or failed requests",
    measures:
      "Console errors and uncaught exceptions the agent passes in `console` (extension, favicon, source-map and dev-server noise ignored); requests that returned HTTP ≥400 (Resource Timing).",
    fix: "Fix the error at its source; a page that throws or 404s is not done, however it looks.",
    run(a, c) {
      const res = a.resources;
      // The page's own document status (a not-found page's intended 404) is not an error.
      const own = (e: ConsoleEntry) =>
        typeof e === "object" &&
        !!e?.url &&
        /Failed to load resource/i.test(String(e.text ?? e.message ?? "")) &&
        e.url.split(/[?#]/)[0]?.replace(/\/+$/, "") === (a.url ?? "").replace(/\/+$/, "");
      const errs = consoleErrors(c.console.filter((e) => !own(e)));
      if (!res && !c.console.length) return null;
      const failed = res?.failed ?? 0;
      if (!errs.length && !failed)
        return pass(
          c.console.length
            ? `${c.console.length} console entries, no errors`
            : "no failed requests",
        );
      return {
        status: "fail",
        measured: [
          errs.length ? `${errs.length} console errors` : "",
          failed ? `${failed} failed requests` : "",
        ]
          .filter(Boolean)
          .join("; "),
        fix: "Fix each error listed (missing module, undefined data, 404 asset) and re-render; capture the console with page.on('console') and page.on('pageerror') and pass it again.",
        evidence: [...errs.slice(0, 3), ...strs(res?.examples)],
      };
    },
  },
  {
    id: "headings",
    title: "Heading structure and rhythm",
    measures:
      "Skipped heading levels (a heading hidden from sight alone counts as one); headings closer to the previous section than to their own content; one-word last lines (stragglers).",
    fix: "Keep levels in order; more space above a heading than below it; text-wrap: balance on headings.",
    run(a) {
      const h = a.headings;
      if (!h || !isNum(h.skipped)) return null;
      const issues = [
        h.skipped ? `${h.skipped} skipped levels` : "",
        (h.rhythm ?? 0) >= 2 ? `${h.rhythm} headings closer to the section above` : "",
        (h.stragglers ?? 0) >= 1 ? `${h.stragglers} one-word last lines` : "",
      ].filter(Boolean);
      return issues.length
        ? { status: "warn", measured: issues.join("; "), evidence: strs(h.examples) }
        : pass("headings ok");
    },
  },
  {
    id: "polish-justified",
    title: "No justified body text",
    measures: "Blocks using text-align: justify.",
    fix: "Left-align body text instead of justifying it (avoids uneven word-spacing rivers).",
    run(a) {
      const n = a.polish?.justified;
      if (!isNum(n)) return null;
      return n > 0
        ? { status: "warn", measured: `${n} justified text block${n === 1 ? "" : "s"}` }
        : pass("no justified text");
    },
  },
  {
    id: "polish-cramped",
    title: "Filled buttons have horizontal padding",
    measures: "Filled buttons with cramped horizontal padding (<8px).",
    fix: "Give filled buttons ≥8px horizontal padding (if a cramped element has >4 words like an announcement link, remove its frame/background instead of adding padding so it doesn't trip button-label).",
    run(a) {
      const n = a.polish?.cramped;
      if (!isNum(n)) return null;
      return n >= 1
        ? {
            status: "warn",
            measured: `${n} cramped filled button${n === 1 ? "" : "s"}`,
            evidence: strs(a.polish?.crampedExamples),
          }
        : pass("button padding ok");
    },
  },
  {
    id: "polish-bounce",
    title: "No bounce/overshoot easing",
    measures: "CSS transitions or animations using bounce/overshoot cubic-bezier easing.",
    fix: "Use ease-out without overshoot (150–250ms).",
    run(a) {
      const n = a.polish?.bounce;
      if (!isNum(n)) return null;
      return n >= 1
        ? { status: "warn", measured: `${n} bounce easing${n === 1 ? "" : "s"}` }
        : pass("no bounce easing");
    },
  },
  {
    id: "polish-wide-track",
    title: "No wide tracking on lowercase text",
    measures: "Lowercase text blocks with wide letter-spacing (≥2 warns).",
    fix: "Keep normal letter-spacing on lowercase text.",
    run(a) {
      const n = a.polish?.wideTrack;
      if (!isNum(n)) return null;
      return n >= 2
        ? { status: "warn", measured: `${n} wide-tracked lowercase text blocks` }
        : pass("tracking ok");
    },
  },
  {
    id: "polish-blobs",
    title: "No organic blob shapes",
    measures: "Decorative organic/asymmetric blob border-radius shapes.",
    fix: "Remove decorative blob shapes; use the committed shape style or a real visual.",
    run(a) {
      const n = a.polish?.blobShapes;
      if (!isNum(n)) return null;
      return n >= 1
        ? { status: "warn", measured: `${n} organic blob shape${n === 1 ? "" : "s"}` }
        : pass("no organic blobs");
    },
  },
  {
    id: "polish-shadows",
    title: "Consistent shadow vocabulary",
    measures: "Distinct box-shadow definitions across the page (>4 warns).",
    fix: "Consolidate to one or two shadow tokens; separate most surfaces with fill or a single border.",
    run(a) {
      const n = a.effects?.distinctShadows;
      if (!isNum(n)) return null;
      return n > 4
        ? { status: "warn", measured: `${n} different shadows` }
        : pass(`${n} distinct shadow${n === 1 ? "" : "s"}`);
    },
  },
  {
    id: "polish-caps",
    title: "No excessive all-caps text",
    measures: "Share of page text rendered in uppercase (>15% warns).",
    fix: "Use sentence case for headings, labels and body copy; reserve all-caps for short codes or acronyms.",
    run(a) {
      const u = a.type?.upper;
      if (!isNum(u)) return null;
      return u > 150
        ? { status: "warn", measured: `${Math.round(u / 10)}% of text in caps` }
        : pass(`${Math.round(u / 10)}% uppercase`);
    },
  },
  // Readability ------------------------------------------------------------------------------
  {
    id: "line-length",
    title: "Readable line length",
    measures: "Reading text (≥120 characters) wider than 75ch, measured in the element's own font.",
    fix: "Cap reading text at ~65ch (`max-width: 65ch`); let tables and code use the width instead.",
    run(a) {
      const m = a.read?.measure;
      if (!m || !isNum(m.over)) return null;
      if (m.over === 0) return pass(`widest reading line ${m.max ?? 0}ch`);
      return {
        status: m.over >= 3 || (m.max ?? 0) > 100 ? "fail" : "warn",
        measured: `${m.over} text blocks over 75ch, widest ${m.max}ch`,
        evidence: strs(m.examples),
      };
    },
  },
  {
    id: "label-gap",
    title: "Headings above content, not a wide label column",
    measures:
      "Aligned label/value rows (2+) where the gap from the label's text to its value is ≥80px and >12% of the row.",
    fix: "Put each label as a heading above its content, or set the label column to its content width (`grid-template-columns: max-content 1fr`, gap 16–24px).",
    lookFor: "how the reference groups properties: headed sections or tight label/value pairs",
    run(a) {
      const g = a.read?.labelGap;
      if (!g || !isNum(g.wide)) return null;
      if (g.wide === 0) return pass(`${g.rows ?? 0} label rows, widest gap ${g.max ?? 0}px`);
      return {
        status: g.wide >= 4 ? "fail" : "warn",
        measured: `${g.wide} of ${g.rows} label rows with a gap up to ${g.max}px before the value`,
        evidence: strs(g.examples),
      };
    },
  },
  {
    id: "repeated-text",
    title: "Each fact once",
    measures:
      "The same sentence (≥4 words) shown in two places on one page; sibling entity cards/list items, navigation, tables, buttons and comparisons (before/after, x of y vs x of y) are exempt.",
    fix: "Keep the fact where it is used and delete the copy; link to it if another section needs it.",
    run(a) {
      const r = a.read?.repeats;
      if (!r || !isNum(r.n)) return null;
      if (r.n === 0) return pass("no repeated text");
      return {
        status: r.n >= 3 ? "fail" : "warn",
        measured: `${r.n} texts shown more than once`,
        evidence: strs(r.examples),
      };
    },
  },
  {
    id: "empty-truth",
    title: "The page doesn't contradict its data",
    measures:
      "An empty-state message (“No matches yet”, “Nothing here”, “0 results”) in a section that shows rows or list items.",
    fix: "Render the empty state only when the data is empty; derive the message and every count from the same data the list uses.",
    run(a) {
      const e = a.read?.emptyClaims;
      if (!e || !isNum(e.n)) return null;
      if (e.n === 0) return pass("no contradicted empty states");
      return {
        status: "fail",
        measured: `${e.n} empty-state messages next to items`,
        evidence: strs(e.examples),
      };
    },
  },
  {
    id: "media-crop",
    title: "Media cropped to the subject",
    measures:
      "Images/video letterboxed (object-fit: contain with a different aspect ratio) or filled with a blurred copy / blurred backdrop. Specimens ([data-kesai-specimen]: a whole part on a mat) are exempt.",
    fix: "Crop the asset to its subject and size the pane to its aspect ratio; no blurred bands or backdrop slivers around it. If showing it whole is the point (a specimen on a mat), mark it data-kesai-specimen.",
    run(a) {
      const m = a.read?.media;
      if (!m || !isNum(m.bands)) return null;
      const n = m.bands + (m.blur ?? 0);
      if (!n) return pass("media fills its panes");
      return {
        status: "warn",
        measured: `${m.bands} letterboxed, ${m.blur ?? 0} blurred fills`,
        evidence: strs(m.examples),
      };
    },
  },
  {
    id: "side-panel",
    title: "Side panels stay light",
    measures: "Narrow side columns (200–360px on desktop) holding 14+ separate text facts.",
    fix: "Keep a side panel to a few facts and actions; move the rest into a headed section of the main column.",
    run(a, c) {
      const p = a.read?.panels;
      if (!p || !isNum(p.crammed) || c.phone) return null;
      if (p.crammed === 0) return pass("no crammed side panels");
      return {
        status: "warn",
        measured: `${p.crammed} narrow panels crammed with facts`,
        evidence: strs(p.examples),
      };
    },
  },
  {
    id: "disclosure-summary",
    title: "Disclosures state their conclusion",
    measures:
      "`<details>` summaries that say “Details”, “More”, “Show more” instead of what is inside.",
    fix: "Write the conclusion in the summary (“7 of 9 keyboard checks pass”) so most readers never need to open it.",
    run(a) {
      const d = a.read?.disclosure;
      if (!d || !isNum(d.n) || d.n === 0) return null;
      if (!d.vague) return pass(`${d.n} disclosures, all state a conclusion`);
      return {
        status: "warn",
        measured: `${d.vague} of ${d.n} summaries are generic`,
        evidence: strs(d.examples),
      };
    },
  },
  {
    id: "copy-command",
    title: "Commands have Copy",
    measures:
      "Shell commands (npx, bunx, npm, curl…) in code with no Copy button beside them. A command may wrap; a cut one fails cut-copy.",
    fix: "A monospace command with a Copy button beside it; let it wrap (overflow-wrap: anywhere) rather than truncate; Copy copies the full command.",
    run(a) {
      const k = a.read?.commands;
      if (!k || !isNum(k.n) || k.n === 0) return null;
      if (!k.noCopy) return pass(`${k.n} commands with Copy`);
      return {
        status: "warn",
        measured: `${k.noCopy} without a Copy button`,
        evidence: strs(k.examples),
      };
    },
  },
  // Spec adherence: the rendered page against the committed / reference specs -----------------
  {
    id: "spec-type",
    title: "Type sizes match the committed spec",
    measures:
      "Rendered sizes (≥1% of text) not within ±1px of specs.typeSizes (or root-rem scaled spec on phone viewports), weighted by characters.",
    fix: "Map each off-spec size to its role's spec value, or update the spec with a reason.",
    run(a, c) {
      const spec = c.specs?.typeSizes;
      if (!spec?.length || !a.type?.sizes?.length) return null;
      const sizeSum = (a.type.sizes as Pair[]).reduce((acc, [, n]) => acc + (isNum(n) ? n : 0), 0);
      const total = Math.max(1, a.textChars ?? 0, sizeSum);
      let phoneScale: number | null = null;
      if (c.phone && isNum(a.type.bodyPx)) {
        const specBody = pickSpecBody(spec, c.mode);
        if (specBody) {
          const s = a.type.bodyPx / specBody;
          if (s >= 0.75 && s <= 1.15) phoneScale = s;
        }
      }
      const matches = (rendered: number) =>
        spec.some(
          (x) =>
            Math.abs(x - rendered) <= 1 ||
            (phoneScale !== null && Math.abs(x * phoneScale - rendered) <= 1),
        );
      const off = (a.type.sizes as Pair[]).filter(([s, n]) => n / total >= 0.01 && !matches(s));
      const share = Math.min(1, off.reduce((acc, [, n]) => acc + n, 0) / total);
      const m = `${off.length} off-spec sizes (${off.map(([s]) => s).join("/")}px) = ${Math.round(share * 100)}% of text; spec ${spec.join("/")}px`;
      if (share > 0.15) return { status: "fail", measured: m };
      if (off.length) return { status: "warn", measured: m };
      return pass(`all sizes on spec (${spec.join("/")}px)`);
    },
  },
  {
    id: "spec-radius",
    title: "Radius matches the spec",
    measures:
      "Rendered non-zero, non-pill radii not within ±1px of specs.radius (or per-role against specs.shape.controlRadii / containerRadii).",
    fix: "Use the spec radii (by role); remove one-off values.",
    run(a, c) {
      const radEvidence = (offPairs: Pair[]) => {
        const map = a.shape?.radiusExamples;
        if (!map) return undefined;
        const out: string[] = [];
        for (const [r] of offPairs) {
          const hits = map[String(r)];
          if (Array.isArray(hits)) {
            for (const h of hits) if (typeof h === "string" && out.length < 3) out.push(h);
          }
        }
        return out.length ? out : undefined;
      };
      const sh = c.specs?.shape;
      const ctlSpec = sh?.controlRadii?.length ? sh.controlRadii : undefined;
      const boxSpec = sh?.containerRadii?.length ? sh.containerRadii : undefined;
      if ((ctlSpec || boxSpec) && a.shape?.roles) {
        const checkRole = (pairs: Pair[] | undefined, allowed: number[] | undefined) => {
          if (!allowed?.length || !pairs?.length)
            return { off: [] as Pair[], offN: 0, nonZeroN: 0, measuredN: 0 };
          const valid = pairs.filter(([r, n]) => isNum(r) && isNum(n) && n > 0);
          const measuredN = valid.reduce((acc, [, n]) => acc + n, 0);
          const nonZero = valid.filter(([r]) => r > 0);
          const nonZeroN = nonZero.reduce((acc, [, n]) => acc + n, 0);
          const off = nonZero.filter(
            ([r, n]) => n >= 2 && !allowed.some((x) => Math.abs(x - r) <= 1),
          );
          const offN = off.reduce((acc, [, n]) => acc + n, 0);
          return { off, offN, nonZeroN, measuredN };
        };
        const ctl = checkRole(a.shape.roles.controls as Pair[] | undefined, ctlSpec);
        const box = checkRole(a.shape.roles.containers as Pair[] | undefined, boxSpec);
        const pills = (a.shape.roles.ctl?.[1] ?? 0) + (a.shape.roles.box?.[1] ?? 0);
        if (!ctl.measuredN && !box.measuredN && !pills) return null;
        const parts: string[] = [];
        if (ctl.off.length && ctlSpec)
          parts.push(
            `controls off-spec ${ctl.off.map(([r]) => r).join("/")}px (spec ${ctlSpec.join("/")}px)`,
          );
        if (box.off.length && boxSpec)
          parts.push(
            `containers off-spec ${box.off.map(([r]) => r).join("/")}px (spec ${boxSpec.join("/")}px)`,
          );
        if (!parts.length) return pass("per-role radii on spec");
        const offDistinct = ctl.off.length + box.off.length;
        const ctlMajorityOff = ctl.nonZeroN > 0 && ctl.offN / ctl.nonZeroN >= 0.5;
        const boxMajorityOff = box.nonZeroN > 0 && box.offN / box.nonZeroN >= 0.5;
        return {
          status: offDistinct >= 2 || ctlMajorityOff || boxMajorityOff ? "fail" : "warn",
          measured: parts.join("; "),
          evidence: radEvidence([...ctl.off, ...box.off]),
        };
      }
      const spec = c.specs?.radius;
      const protectedRadii = c.specs?.protectedBrand?.radius ?? [];
      const allowedSpec = spec?.length ? [...new Set([...spec, ...protectedRadii])] : undefined;
      if (!allowedSpec?.length || !a.shape?.radius) return null;
      const off = (a.shape.radius as Pair[]).filter(
        ([r, n]) => r > 0 && n >= 2 && !allowedSpec.some((x) => Math.abs(x - r) <= 1),
      );
      return off.length
        ? {
            status: off.length >= 2 ? "fail" : "warn",
            measured: `off-spec radii ${off.map(([r]) => r).join("/")}px; spec ${allowedSpec.join("/")}px`,
            evidence: radEvidence(off),
          }
        : pass("radii on spec");
    },
  },
  {
    id: "spec-spacing",
    title: "Spacing matches the spec",
    measures: "Share of padding/margin/gap occurrences (≥4px) not in specs.spacing.",
    fix: "Snap off-scale values to the nearest spec step.",
    run(a, c) {
      const spec = c.specs?.spacing;
      if (!spec?.length || !a.spacing?.values) return null;
      const vals = (a.spacing.values as Pair[]).filter(([v]) => v >= 4);
      const total = vals.reduce((acc, [, n]) => acc + n, 0) || 1;
      const off = vals.filter(([v]) => !spec.includes(v));
      const share = off.reduce((acc, [, n]) => acc + n, 0) / total;
      return share > 0.3
        ? {
            status: "warn",
            measured: `${Math.round(share * 100)}% of spacing off-spec (${off
              .slice(0, 5)
              .map(([v]) => v)
              .join("/")}px)`,
          }
        : pass(`${Math.round((1 - share) * 100)}% of spacing on spec`);
    },
  },
  {
    id: "spec-fonts",
    title: "Fonts match the spec",
    measures: "Rendered families (≥2% of text, excl. mono) not named in specs.fontFamilies.",
    fix: "Load and apply the spec fonts, or update the spec with a reason.",
    run(a, c) {
      const spec = c.specs?.fontFamilies;
      if (!spec?.length || !a.type?.families) return null;
      const total = Math.max(1, a.textChars ?? 0);
      const off = (a.type.families as [string, number][]).filter(
        ([f, n]) =>
          n / total >= 0.02 &&
          !/mono|menlo|consolas|courier/i.test(f) &&
          !spec.some((s) => s.toLowerCase() === f.toLowerCase()),
      );
      return off.length
        ? {
            status: "warn",
            measured: `rendered ${off.map(([f]) => f).join(", ")}; spec ${spec.join(", ")}`,
          }
        : pass("fonts on spec");
    },
  },
  {
    id: "spec-density",
    title: "Density matches the brief",
    measures: "Body size against the density dial/spec (dense ≤14px, airy ≥15px).",
    fix: "Adjust type, control height and spacing together for the chosen density; don't shrink only one axis.",
    run(a, c) {
      const d = c.specs?.density ?? c.dials.density;
      const body = a.type?.bodyPx;
      if (!d || !isNum(body)) return null;
      if (d === "dense" && body > 15.5)
        return { status: "warn", measured: `dense brief but body ${body}px` };
      if (d === "airy" && body < 14.5)
        return { status: "warn", measured: `airy brief but body ${body}px` };
      return pass(`${d}: body ${body}px`);
    },
  },
];

export const CHECK_IDS = CHECKS.map((c) => c.id);

// ---------------------------------------------------------------------------------------------
// Self-report → partial audit

export function auditFromSelfReport(s: SelfReport): Audit {
  const vp =
    s.viewport === "phone"
      ? { w: 390, h: 844 }
      : s.viewport === "tablet"
        ? { w: 820, h: 1180 }
        : { w: 1440, h: 900 };
  const a: Audit = { v: "self-report", vp, theme: s.theme };
  if (isNum(s.nestedFrames)) a.frames = { nested: s.nestedFrames, nestedData: s.nestedFrames };
  if (isNum(s.dotSeparators)) a.marks = { ...a.marks, sepDots: s.dotSeparators };
  if (isNum(s.accentStripes)) a.marks = { ...a.marks, stripes: s.accentStripes };
  if (isNum(s.iconTiles)) a.marks = { ...a.marks, iconTiles: s.iconTiles };
  if (isNum(s.sameSizeCardRows))
    a.grids = Array.from({ length: s.sameSizeCardRows }, () => ({
      n: 3,
      kind: "feature" as const,
    }));
  if (isNum(s.eyebrows)) a.text = { ...a.text, eyebrows: s.eyebrows };
  if (s.gradients)
    a.gradients = { purple: s.gradients === "purple", text: s.gradients === "text" ? 1 : 0 };
  if (isNum(s.glows)) a.effects = { glows: s.glows };
  if (isNum(s.maxButtonWords)) a.buttons = { maxWords: s.maxButtonWords, long: [] };
  if (s.numericTabular !== undefined)
    a.tables = { numeric: 10, tabular: s.numericTabular ? 10 : 0, mixedCols: 0 };
  if (isNum(s.contrastFails)) a.contrast = { fails: s.contrastFails, checked: 0 };
  if (isNum(s.overlaps)) a.overlap = { text: s.overlaps, boxes: 0, seams: 0, sampled: 0 };
  if (isNum(s.clippedText)) a.clip = { text: s.clippedText, scrollNoCue: 0 };
  if (isNum(s.accentColors)) a.color = { reportedAccentCount: s.accentColors };
  if (isNum(s.distinctFontSizes) || isNum(s.smallestTextPx)) {
    a.type = {
      ...(isNum(s.distinctFontSizes) ? { reportedDistinctSizes: s.distinctFontSizes } : {}),
      ...(isNum(s.smallestTextPx) ? { reportedSmallestPx: s.smallestTextPx } : {}),
    };
  }
  if (s.primaryActionVisible !== undefined)
    a.fold = {
      primaryActionVisible: s.primaryActionVisible,
      filled: s.primaryActionVisible ? 1 : 0,
      firstControlY: s.primaryActionVisible ? 100 : 9999,
    };
  return a;
}

// ---------------------------------------------------------------------------------------------
// Orchestration

export function parseAudit(raw: string): { audit?: Audit; error?: string } {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return { error: "not valid JSON — pass the string the audit script returned, unchanged" };
  }
  if (!data || typeof data !== "object" || Array.isArray(data))
    return { error: "expected a JSON object" };
  const v = (data as { v?: unknown }).v;
  if (typeof v !== "string" || !v.startsWith("kesai-audit/"))
    return { error: "missing `v: kesai-audit/…` — run the current audit script" };
  return { audit: data as Audit };
}

const vpLabel = (a: Audit): string => {
  const w = a.vp?.w ?? 0;
  const kind = w <= 480 ? "phone" : w < 1100 ? "tablet" : "desktop";
  return `${kind} ${w}×${a.vp?.h ?? "?"}${a.theme ? ` ${a.theme}` : ""}${a.probe?.reducedMotion ? " reduced-motion" : ""}`;
};

const RANK: Record<Status, number> = { fail: 2, warn: 1, pass: 0 };

function parseExceptions(raw: string[] | undefined): Map<string, string> {
  const out = new Map<string, string>();
  for (const e of raw ?? []) {
    const m = /^\s*([a-z0-9-]+)\s*:\s*(.+)$/i.exec(e);
    if (m?.[1] && m[2] && m[2].trim().split(/\s+/).length >= 3)
      out.set(m[1].toLowerCase(), m[2].trim());
  }
  return out;
}

export function checkDesign(input: CheckInput): CheckResult {
  const mode: Mode =
    input.mode ?? (input.pattern ? PATTERN_GUIDES[input.pattern].refs.mode : "platform");
  const dials = input.dials ?? {};
  const parsed: { audit: Audit; label: string }[] = [];
  const errors: string[] = [];
  const floor = input.textFloorPx ?? (mode === "website" || input.house ? 13 : 12);
  for (const [i, raw] of (input.audits ?? []).entries()) {
    const r = parseAudit(raw);
    if (r.audit) parsed.push({ audit: r.audit, label: vpLabel(r.audit) });
    else errors.push(`audits[${i}]: ${r.error}`);
  }
  // A kit demo page with no reproduction marker: the rules can't tell its copied density and type
  // from Kesai's own, so the one finding is the missing marker.
  const unmarked = unmarkedDemo(parsed.map((p) => p.audit));
  if (unmarked) return unmarkedResult(unmarked, input);
  // Several pages in one call: name each audit by its path too.
  if (new Set(parsed.map((p) => pathOf(p.audit.url))).size > 1)
    for (const p of parsed) p.label = `${pathOf(p.audit.url)} ${p.label}`;
  const selfReported = parsed.length === 0 && !!input.selfReport;
  if (selfReported && input.selfReport) {
    const a = auditFromSelfReport(input.selfReport);
    parsed.push({ audit: a, label: `${vpLabel(a)} (self-report)` });
  }

  const exceptions = parseExceptions(input.exceptions);
  const refs = (input.references ?? []).filter(Boolean);
  const resolved = input.resolvedRefs ?? [];
  // Spec drift: the agent's committed specs, or the first named reference's measured ones.
  // A character decision alone isn't a committed spec: the reference still sets the comparison.
  // So is a shape style alone, but its radii replace the reference's in the radius comparison.
  const { character, shape, composition, protectedBrand, ...values } = input.specs ?? {};
  const committed = Object.values(values).some((v) => v !== undefined);
  const sparseRefSkip =
    !committed && input.sparsePatternRefs !== undefined && input.sparsePatternRefs < 3;
  const specSource = committed || sparseRefSkip ? null : (resolved.find((r) => r.specs) ?? null);
  const base = committed ? values : (specSource?.specs ?? undefined);
  const derivedShapeRadius = shape?.radii?.length
    ? shape.radii
    : shape?.controlRadii?.length || shape?.containerRadii?.length
      ? [...new Set([...(shape.controlRadii ?? []), ...(shape.containerRadii ?? [])])]
      : undefined;
  const radiusFromRef = specSource !== null && !values.radius && !derivedShapeRadius;
  const specFromRef = (id: string) =>
    id.startsWith("spec-") && specSource !== null && (id !== "spec-radius" || radiusFromRef);
  const specs =
    base || character || shape || composition || protectedBrand
      ? {
          ...base,
          ...(derivedShapeRadius && !values.radius ? { radius: derivedShapeRadius } : {}),
          ...(character ? { character } : {}),
          ...(shape ? { shape } : {}),
          ...(composition ? { composition } : {}),
          ...(protectedBrand ? { protectedBrand } : {}),
        }
      : undefined;
  const findings: Finding[] = [];
  let skipped = 0;
  const perView = new Map(
    parsed.map((p) => [p.label, { fail: [] as string[], warn: [] as string[] }]),
  );
  for (const def of CHECKS) {
    let worst: (Outcome & { where: string[]; ev: string[] }) | null = null;
    for (const [index, { audit, label }] of parsed.entries()) {
      const ctx: Ctx = {
        mode,
        pattern: input.pattern,
        dials,
        specs,
        primaryAction: input.primaryAction,
        phone: (audit.vp?.w ?? 1440) <= 480,
        floor,
        house: !!input.house,
        console: index === 0 ? (input.console ?? []) : [],
      };
      // Task-priority checks only make sense on the widest viewport the agent rendered.
      if (
        def.id === "primary-action" ||
        def.id === "summary-above-work" ||
        def.id === "decorative-fold"
      ) {
        const widest = Math.max(...parsed.map((p) => p.audit.vp?.w ?? 0));
        if ((audit.vp?.w ?? 0) !== widest) continue;
      }
      let out: Outcome | null = null;
      try {
        out = def.run(audit, ctx);
      } catch {
        out = null;
      }
      if (!out) continue;
      if (out.status !== "pass" && !exceptions.has(def.id)) {
        const soft = def.id.startsWith("spec-") && specSource ? "warn" : out.status;
        perView.get(label)?.[soft].push(def.id);
      }
      const kind = label.split(" ")[0] ?? label;
      const ev = (out.evidence ?? []).map((e) => (parsed.length > 1 ? `${kind}: ${e}` : e));
      if (!worst || RANK[out.status] > RANK[worst.status])
        worst = { ...out, where: out.status === "pass" ? [] : [label], ev };
      else if (RANK[out.status] === RANK[worst.status] && out.status !== "pass") {
        worst.where.push(label);
        worst.ev.push(...ev);
      }
    }
    // A reference's own font is its identity, not a target: matching it would make every
    // product converge on a few faces. Its structure (type scale, spacing, radius) is comparable.
    if (!worst || (def.id === "spec-fonts" && specSource)) {
      skipped++;
      continue;
    }
    // Committed specs are a contract (fail); a reference's measured specs are a comparison (warn).
    if (specFromRef(def.id) && worst.status === "fail") worst.status = "warn";
    const measured = selfReported ? `${worst.measured} (reported, not measured)` : worst.measured;
    const finding: Finding = {
      id: def.id,
      status: worst.status,
      title: def.title,
      measured,
      fix: worst.fix ?? def.fix,
    };
    if (worst.where.length && parsed.length > 1) finding.where = worst.where;
    if (worst.status !== "pass" && worst.ev.length)
      finding.evidence = [...new Set(worst.ev)].slice(0, 12);
    if (worst.status !== "pass") {
      const detail = REF_DETAIL[def.id];
      const measuredThere = resolved
        .map((r) => {
          const d = r.specs && detail ? detail(r.specs) : null;
          return d ? `${r.name}: ${d} (${r.url})` : null;
        })
        .filter(Boolean)
        .slice(0, 2);
      if (measuredThere.length)
        finding.lookAt = `${def.lookFor ? `${def.lookFor[0]?.toUpperCase()}${def.lookFor.slice(1)}. ` : ""}Measured in your references: ${measuredThere.join("; ")}.`;
      else if (def.lookFor)
        finding.lookAt = resolved.length
          ? `In ${resolved
              .map((r) => `${r.name} (${r.url})`)
              .slice(0, 2)
              .join(", ")}: ${def.lookFor}.`
          : refs.length
            ? `In ${refs.slice(0, 3).join(", ")}: ${def.lookFor}.`
            : `find_references({ pattern: "${input.pattern ?? "…"}" }): ${def.lookFor}.`;
      if (specFromRef(def.id) && specSource) finding.measured += ` (vs ${specSource.name})`;
      if (def.swap) finding.swap = `compare_components({ type: "${def.swap}" })`;
      const reason =
        exceptions.get(def.id) ??
        (def.id.startsWith("polish-") ? exceptions.get("polish") : undefined);
      if (reason) {
        finding.status = "pass";
        finding.exception = reason;
      }
    }
    findings.push(finding);
  }
  // Several pages: what they say about the same data has to agree.
  const site = checkSite(parsed.map((p) => p.audit));
  if (site) findings.push(site);
  findings.sort((x, y) => RANK[y.status] - RANK[x.status]);

  // Coverage: what the agent hasn't shown yet.
  const missing: string[] = [...errors];
  // Worth doing, but not a reason to withhold a pass.
  const suggested: string[] = [];
  if (!parsed.length)
    missing.push(
      "No audit: run the audit script on the rendered page (or send `selfReport` if no browser is available).",
    );
  if (parsed.length && !selfReported) {
    const widths = parsed.map((p) => p.audit.vp?.w ?? 0);
    if (!widths.some((w) => w >= 1100))
      missing.push("Desktop audit (≥1280px wide, e.g. 1440×900).");
    if (!widths.some((w) => w <= 480)) missing.push("Phone audit (390×844).");
    if (!widths.some((w) => w > 480 && w < 1100)) suggested.push("Tablet audit (820×1180).");
    const themes = new Set(parsed.map((p) => p.audit.theme));
    if (!parsed.some((p) => p.audit.probe))
      suggested.push(
        "Screenshot probe (hover/focus/press deltas, Tab order, focal point, image glare, reduced motion): `bun run check <url> --matrix` in tools/design.",
      );
    if (dials.theme === "both" && themes.size < 2)
      missing.push(
        `Audit in ${themes.has("dark") ? "light" : "dark"} theme too (dials.theme = both).`,
      );
  }
  if (input.pattern) {
    const want = PATTERN_GUIDES[input.pattern].states;
    const have = new Set(
      (input.states ?? []).map((s) => s.split(":", 1)[0]?.trim().toLowerCase() ?? ""),
    );
    // Derive required states from what the site actually ships (e.g. light-only sites don't need dark;
    // static pages with zero animations/marquees don't need reduced-motion).
    if (
      dials.theme === "dark" ||
      dials.theme === "light" ||
      (parsed.length > 0 && parsed.every((p) => p.audit.theme === "dark"))
    ) {
      have.add("dark");
    }
    if (
      parsed.length > 0 &&
      !selfReported &&
      parsed.every(
        (p) =>
          (p.audit.effects?.infinite ?? 0) === 0 &&
          (p.audit.effects?.entrance ?? 0) === 0 &&
          (p.audit.visuals?.marqueeTracks ?? 0) === 0,
      )
    ) {
      have.add("reduced-motion");
    }
    const absent = want.filter((s) => !have.has(s));
    if (absent.length) missing.push(`States not reported as checked: ${absent.join(", ")}.`);
  }
  if (input.screens?.length && parsed.length && !selfReported) {
    const seen = [
      ...parsed.map((p) => `${p.audit.url ?? ""} ${p.audit.title ?? ""}`.toLowerCase()),
      ...(input.auditedScreens ?? []).map((s) => s.toLowerCase()),
    ];
    const unaudited = input.screens.filter((s) => !seen.some((x) => x.includes(s.toLowerCase())));
    if (unaudited.length)
      missing.push(`Changed screens without an audit: ${unaudited.join(", ")}.`);
  }
  // Process inputs: required while designing, noted (not blocking) when auditing a page.
  const process: string[] = [];
  if (!refs.length)
    process.push(
      "References: pass the find_references results you used as `site/screen` (or site teardowns when a pattern has none).",
    );
  if (input.unknownRefs?.length)
    missing.push(
      `Not find_references results: ${input.unknownRefs.join(", ")}. Pass \`site/screen\` exactly as returned so their measured specs can be compared.`,
    );
  if (!input.specs?.character?.decision)
    process.push(
      "Character: one distinctive decision for this screen in specs.character ({ decision, reason, hero?, accent? }); see the playbook's Character step.",
    );
  if (!input.specs?.shape?.style)
    process.push(
      "Shape: the design's one shape style in specs.shape ({ style: sharp | middle | round, radii?, from, reason }); see the playbook's Shape step.",
    );
  if ((input.specs?.composition ?? []).filter((d) => d?.decision).length < 2)
    process.push(
      "Composition: 2–3 placement decisions with their references in specs.composition ([{ decision, from }]); see the playbook's Composition step.",
    );
  if ((input.decisions ?? []).length < 3)
    process.push(
      "Decisions: your 3 most visible decisions as 'decision → mechanism → what the user gets'.",
    );

  const scope = reproductionScope(parsed.map((p) => p.audit));
  const pageReview = input.review === "page";
  if (!pageReview) missing.push(...process);
  else if (process.length)
    suggested.push(
      `Design inputs (not needed for a page review): ${process.map((m) => m.split(":")[0]).join(", ")}.`,
    );

  const fail = findings.filter((f) => f.status === "fail").length;
  const warn = findings.filter((f) => f.status === "warn").length;
  const passN = findings.filter((f) => f.status === "pass").length;
  const verdict: CheckResult["verdict"] = fail ? "fix" : missing.length ? "incomplete" : "pass";
  const next =
    fail || warn
      ? findings
          .filter((f) => f.status !== "pass")
          .slice(0, 3)
          .map((f) => `${f.id}: ${f.fix}`)
      : missing.length
        ? missing.slice(0, 3)
        : [
            "Run the self-check questions on your screenshot, then report references, decisions and what you couldn't verify.",
          ];
  const aggressivenessGuidance =
    fail === 0 && warn > 0
      ? (input.aggressiveness ?? "bold") === "subtle"
        ? `Note (\`subtle\`): ${warn} warning${warn === 1 ? "" : "s"} remain; fix any that improve clarity without disturbing the layout.`
        : `Action required (\`${input.aggressiveness ?? "bold"}\`): ${warn} warning${warn === 1 ? "" : "s"} remain. Do NOT stop on \`0 fail, ${warn} warn\` — warnings flag the exact slop tells (card rows, uniform radii, explainers, default kits, missing character) that make refactors look too subtle. Fix them (or pass explicit reasoned exceptions) and verify Before vs After is unmistakable at 50% zoom.`
      : undefined;

  const maxShadowRoots = Math.max(0, ...parsed.map((p) => p.audit.shadowRoots ?? 0));
  const notes: string[] = [];
  if (maxShadowRoots > 0) {
    notes.push(
      `Skipped ${maxShadowRoots} shadow DOM root${maxShadowRoots === 1 ? "" : "s"} (light DOM audited only).`,
    );
  }
  if (sparseRefSkip) {
    notes.push(
      `Skipped reference spec-drift checks: only ${input.sparsePatternRefs} exact "${input.pattern ?? "pattern"}" reference${input.sparsePatternRefs === 1 ? "" : "s"} exist (<3). Commit your own specs to check drift.`,
    );
  }
  const effectiveAggressiveness = input.aggressiveness ?? "bold";
  if (effectiveAggressiveness !== "subtle" && parsed.length > 0 && input.approvedBy !== "user") {
    notes.push(
      'Direction checkpoint: no user sign-off recorded (approvedBy: "user"). On bold/overhaul redesigns of an existing UI, show the user 2–3 named contrasting directions before shipping.',
    );
  }
  if (
    mode === "website" &&
    effectiveAggressiveness === "overhaul" &&
    parsed.length > 0 &&
    !selfReported
  ) {
    const widest = parsed.reduce((best, cur) =>
      (cur.audit.vp?.w ?? 0) > (best.audit.vp?.w ?? 0) ? cur : best,
    ).audit;
    const mediaCount = widest.visuals?.mediaCount ?? widest.style?.bigImages ?? 0;
    if (mediaCount === 0 && widest.theme === "light" && !widest.style?.warmNeutralBg) {
      notes.push(
        "Brand-preservation warning: this overhaul has no hero imagery or visual focal point on a stark light ground and risks reading like a monochrome wireframe — verify side-by-side Before/After with the user.",
      );
    }
  }

  return {
    playbook: PLAYBOOK_VERSION,
    audit: AUDIT_VERSION,
    ...(input.aggressiveness ? { aggressiveness: input.aggressiveness } : {}),
    verdict,
    confidence: selfReported ? "self-reported" : "measured",
    summary: { fail, warn, pass: passN, skipped, exitCode: fail ? 1 : 0 },
    ...(suggested.length ? { suggested } : {}),
    ...(scope ? { scope } : {}),
    textFloor: {
      px: floor,
      from: input.textFloorPx !== undefined ? "project" : "default",
    },
    ...(parsed.length > 1
      ? {
          byViewport: parsed.map(({ label }) => {
            const v = perView.get(label) ?? { fail: [], warn: [] };
            return {
              viewport: label,
              verdict: v.fail.length
                ? ("fix" as const)
                : v.warn.length
                  ? ("warn" as const)
                  : ("pass" as const),
              fail: v.fail,
              warn: v.warn,
            };
          }),
        }
      : {}),
    findings: input.verbose ? findings : findings.filter((f) => f.status !== "pass" || f.exception),
    missing,
    next,
    ...(notes.length ? { notes } : {}),
    ...(aggressivenessGuidance ? { aggressivenessGuidance } : {}),
    ...(verdict === "pass" ? { selfCheck: SELF_CHECK } : {}),
  };
}

const pathOf = (url: string | undefined): string => {
  try {
    return new URL(url ?? "").pathname.replace(/\/+$/, "") || "/";
  } catch {
    return (url ?? "").replace(/^[a-z]+:\/\/[^/]+/i, "").replace(/\/+$/, "") || "/";
  }
};

/** Every audit is a `/demo/…` page and none marks its reproduction: the page paths, else null. */
export function unmarkedDemo(audits: Audit[]): string[] | null {
  if (!audits.length) return null;
  const paths = audits.map((a) => pathOf(a.url));
  if (!paths.every((p) => /(^|\/)demo(\/|$)/.test(p))) return null;
  if (audits.some((a) => (a.scope?.reproduction?.regions ?? 0) > 0)) return null;
  return [...new Set(paths)];
}

function unmarkedResult(paths: string[], input: CheckInput): CheckResult {
  const finding: Finding = {
    id: "reproduction-unmarked",
    status: "fail",
    title: "Reproduction not marked",
    measured: `${paths.join(", ")}: a kit demo with no [data-kesai-reproduction] region, so the design rules can't tell the original's density and type from Kesai's own`,
    fix: 'Put data-kesai-reproduction="<site>/<part>" (e.g. "twenty/command-menu") on the kit\'s root wrapper; the audit then leaves the reproduction to its behaviour spec and visual score and checks only the page around it.',
  };
  return {
    playbook: PLAYBOOK_VERSION,
    audit: AUDIT_VERSION,
    ...(input.aggressiveness ? { aggressiveness: input.aggressiveness } : {}),
    verdict: "fix",
    confidence: "measured",
    summary: { fail: 1, warn: 0, pass: 0, skipped: CHECKS.length, exitCode: 1 },
    scope:
      "Nothing else was judged: an unmarked demo page is a reproduction the rules would score as if it were Kesai's own UI.",
    findings: [finding],
    missing: [],
    next: [`reproduction-unmarked: ${finding.fix}`],
  };
}

/** `libraries` → `librar`, `comparisons` → `comparison`: one key per noun. */
const nounKey = (n: string) =>
  n
    .toLowerCase()
    .replace(/(ies|y)$/, "i")
    .replace(/s$/, "");

/**
 * Claims that contradict across pages: a page saying it has nothing while a page under it lists
 * items, or the same noun counted as 0 on one page and more on another. Null with under 2 paths.
 */
export function checkSite(audits: Audit[]): Finding | null {
  const pages = new Map<string, Audit>();
  for (const a of audits) {
    const p = pathOf(a.url);
    if (!pages.has(p)) pages.set(p, a);
  }
  if (pages.size < 2) return null;
  const out: string[] = [];
  for (const [p, a] of pages) {
    const empty = strs(a.gate?.claims?.empty);
    if (!empty.length) continue;
    for (const [q, b] of pages) {
      const items = b.gate?.claims?.items ?? 0;
      if (q !== p && q.startsWith(`${p === "/" ? "" : p}/`) && items >= 3)
        out.push(`${p} says "${empty[0]}" but ${q} shows ${items} items`);
    }
  }
  const counts = new Map<string, { zero: string[]; some: [string, number, string][] }>();
  for (const [p, a] of pages)
    for (const c of a.gate?.claims?.counts ?? []) {
      if (!Array.isArray(c) || !isNum(c[0]) || typeof c[1] !== "string") continue;
      const k = nounKey(c[1]);
      const e = counts.get(k) ?? { zero: [], some: [] };
      if (c[0] === 0) e.zero.push(p);
      else e.some.push([p, c[0], c[1]]);
      counts.set(k, e);
    }
  for (const e of counts.values())
    for (const z of new Set(e.zero)) {
      const other = e.some.find((s) => s[0] !== z);
      if (other) out.push(`${z} counts 0 but ${other[0]} says ${other[1]} ${other[2]}`);
    }
  if (!out.length) return null;
  return {
    id: "site-claims",
    status: "fail",
    title: "Pages agree about the same data",
    measured: `${out.length} contradiction${out.length === 1 ? "" : "s"} across ${pages.size} pages: ${out[0]}`,
    fix: 'Read the empty state and the counts from the same query the detail pages use, so an index never says "none" while its children list items.',
    evidence: out.slice(0, 8),
  };
}

/**
 * The playbook's rules are for Kesai's own UI. A reproduction surface (a demo or proof page that
 * clones an original, to be scored against it) copies the original's density and type, even under
 * 13px, so the audit leaves `[data-kesai-reproduction]` out and this says so.
 */
export function reproductionScope(audits: Audit[]): string | null {
  const seen = audits.map((a) => a.scope?.reproduction).filter((r) => (r?.regions ?? 0) > 0);
  if (!seen.length) return null;
  const names = [...new Set(seen.flatMap((r) => r?.names ?? []))].slice(0, 4);
  const share = Math.max(...seen.map((r) => r?.share ?? 0));
  const n = Math.max(...seen.map((r) => r?.regions ?? 0));
  const what = `${n} reproduction region${n === 1 ? "" : "s"} (${names.join(", ")}; ${Math.round(share / 10)}% of the text)`;
  const verify =
    "Its fidelity is scored against the original by the kit's behaviour spec (`KESAI_URL=<page> npx playwright test tests/<part>.kesai.spec.ts`) and, from a Kesai repo checkout, the verifier's visual score, not by these rules.";
  return share >= 900
    ? `the page is almost all reproduction: ${what} was left out, so these findings cover only the chrome around it. ${verify}`
    : `${what} left out: a copy of an original keeps the original's density and type. ${verify}`;
}

/** Compact Markdown for the tool's text content. */
export function renderCheckResult(r: CheckResult): string {
  const icon: Record<Status, string> = { fail: "✗", warn: "!", pass: "✓" };
  const head =
    r.verdict === "incomplete"
      ? `**INCOMPLETE** (hygiene check, not visual appeal) — no failures (${r.summary.warn} warn, ${r.summary.pass} pass) but missing: ${r.missing.map((m) => m.split(/[:(.]/)[0]?.trim()).join(", ")} (${r.confidence}; playbook ${r.playbook})`
      : `**${r.verdict.toUpperCase()}** (hygiene check, not visual appeal) — ${r.summary.fail} fail, ${r.summary.warn} warn, ${r.summary.pass} pass (${r.confidence}; playbook ${r.playbook})`;
  const lines = [head];
  if (r.scope) lines.push(`Scope: ${r.scope}`);
  if (r.textFloor?.from === "project")
    lines.push(`Text floor: ${r.textFloor.px}px (project override of the 13px house floor).`);
  if (r.byViewport?.length)
    lines.push(
      `By viewport: ${r.byViewport
        .map(
          (v) =>
            `${v.viewport} ${v.verdict.toUpperCase()}${v.fail.length || v.warn.length ? ` (${[...v.fail.map((id) => `✗${id}`), ...v.warn.map((id) => `!${id}`)].join(" ")})` : ""}`,
        )
        .join(" · ")}`,
    );
  for (const f of r.findings) {
    lines.push(
      `${icon[f.status]} **${f.title}** (\`${f.id}\`) — ${f.measured}${f.where ? ` [${f.where.join("; ")}]` : ""}${f.exception ? ` (exception: ${f.exception})` : ""}`,
    );
    if (f.status !== "pass") {
      for (const e of f.evidence ?? []) lines.push(`  - ${e}`);
      lines.push(
        `  Fix: ${f.fix}${f.lookAt ? ` Look: ${f.lookAt}` : ""}${f.swap ? ` Swap: ${f.swap}` : ""}`,
      );
    }
  }
  if (r.missing.length) lines.push("", "Missing:", ...r.missing.map((m) => `- ${m}`));
  if (r.suggested?.length) lines.push("", "Suggested:", ...r.suggested.map((m) => `- ${m}`));
  if (r.notes?.length) lines.push("", "Notes:", ...r.notes.map((n) => `- ${n}`));
  if (r.aggressivenessGuidance) lines.push("", r.aggressivenessGuidance);
  if (r.selfCheck?.length) {
    lines.push("", "Self-check on your screenshots:", ...r.selfCheck.map((q) => `- ${q}`));
  }
  return lines.join("\n");
}

/** The check list for docs and the playbook: id, title, what it measures. */
export function checkCatalogue(): { id: string; title: string; measures: string }[] {
  return CHECKS.map(({ id, title, measures }) => ({ id, title, measures }));
}
