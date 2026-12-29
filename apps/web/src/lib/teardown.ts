// Sites v2 teardowns as the page reads them. The contract (source, states, a11y, graded matches,
// review, licence verdict) is Session B's, from `@cc/core/sites`; this file only adds the
// presentation shapes the schema doesn't carry yet (an image per captured state) and small
// formatting helpers. Client-safe: no server imports.
import {
  type CaptureMethod,
  type CopyVerdict,
  copyVerdict,
  type GateOutcome,
  type MatchDiff,
  type MatchGrade,
  type NoMatch,
  type PartA11y,
  type PartDeep,
  type PartKit,
  type PartMatch,
  type PartReview,
  type PartSource,
  type PartState,
  type PartVerification,
  type PublishedPartState,
  type ScreenReaderRun,
  type ScreenVariant,
  type SiteSeed,
  type SiteVersion,
} from "@cc/core/sites";
import type { InspectMeasured } from "../components/sites/inspect.ts";
import { type ReplayRecording, replayOf } from "../components/sites/replay.ts";

export type {
  GateOutcome,
  MatchDiff,
  MatchGrade,
  PartA11y,
  PartKit,
  PartReview,
  PartSource,
  PartState,
  PartVerification,
  SiteVersion,
};

/** Product-level facts for a teardown: what was captured, from which code, under which licence. */
export interface TeardownSite {
  captureMethod: CaptureMethod;
  /** SPDX id of the product's own licence, e.g. `AGPL-3.0-only`. */
  licence: string;
  version: SiteVersion;
  /** Repository URL, e.g. `https://github.com/twentyhq/twenty`. */
  repo: string;
  /** From `copyVerdict(licence)`: whether its code may go into closed-source work, and why. */
  copy: CopyVerdict;
  /** What a self-hosted capture ran on (always fictional records). */
  seed: SiteSeed | null;
  /** The quality gate over the site's approved parts; only a pass makes it a verified teardown. */
  gate: GateOutcome | null;
}

export function teardownSite(row: {
  captureMethod: string;
  licence: string | null;
  repo: string | null;
  version: SiteVersion | null;
  seed?: SiteSeed | null;
  gate?: GateOutcome | null;
}): TeardownSite | null {
  if (!row.licence || !row.repo || !row.version) return null;
  return {
    captureMethod: row.captureMethod as CaptureMethod,
    licence: row.licence,
    version: row.version,
    repo: row.repo,
    copy: copyVerdict(row.licence),
    seed: row.seed ?? null,
    gate: row.gate ?? null,
  };
}

/** A teardown that passed the stored quality gate (never inferred from which fields are set). */
export function isVerified(gate: GateOutcome | null | undefined): boolean {
  return gate?.pass === true;
}

/** One captured image of a state. */
export interface StateImage {
  variant: ScreenVariant;
  /** Absolute image URL. */
  image: string;
  /** Image pixels at the capture scale (1.5×), like `PartCrop`. */
  width: number;
  height: number;
  /** Colour at the crop's edges, for a matching stage. */
  tone?: string;
}

/** A captured state with an image per captured variant (`default` falls back to the part crop). */
export interface StateView {
  state: PartState;
  variants: StateImage[];
  /** Variants the capture lists, even where there's no image to show yet. */
  captured: ScreenVariant[];
  note?: string;
}

/** A reviewer's grade and diff for one live preview in `PartView.matches`. */
export interface GradedMatch {
  id: string;
  grade: MatchGrade;
  diff: MatchDiff;
}

/** The kit's poster, with image URLs in place of stored keys. */
export type KitPreviewView = NonNullable<PartKit["preview"]>;

/** Null unless every picture resolves: a half-poster would leave a blank box. */
export function kitPreviewOf(
  kit: PartKit | null | undefined,
  asset: (key: string) => string,
): KitPreviewView | null {
  if (!kit?.preview) return null;
  const urls = (f: KitPreviewView["desktop"]) => ({
    ...f,
    light: asset(f.light),
    dark: asset(f.dark),
  });
  const view = { desktop: urls(kit.preview.desktop), phone: urls(kit.preview.phone) };
  return Object.values(view).every((f) => f.light && f.dark) ? view : null;
}

/** The kit rendered in one state, set beside the original's capture in "Check it". */
export interface KitRender extends StateImage {
  state: PartState;
}

/**
 * Kit renders from the verification (`renders[]`, stored keys like crops) with their image URLs.
 * A render is cropped to the part's own box, so it takes the original state's size; one whose
 * key doesn't resolve is left out.
 */
export function kitRendersOf(
  rows: readonly {
    state: PartState;
    variant: ScreenVariant;
    key: string;
    width?: number;
    height?: number;
  }[],
  states: readonly StateView[],
  url: (key: string) => string,
): KitRender[] {
  return rows.flatMap((r): KitRender[] => {
    const original = states
      .find((s) => s.state === r.state)
      ?.variants.find((x) => x.variant === r.variant);
    const image = url(r.key);
    return image && original
      ? [
          {
            state: r.state,
            variant: r.variant,
            image,
            // The render's own size when the build recorded it, so it's laid out as it is;
            // older records fall back to the original's.
            width: r.width ?? original.width,
            height: r.height ?? original.height,
          },
        ]
      : [];
  });
}

export interface TeardownPart {
  source: PartSource;
  kit: PartKit | null;
  /** The running kit's poster, when one was captured. */
  preview?: KitPreviewView | null;
  verification: PartVerification | null;
  /** The kit in each state, for "Check it" (the verification's renders). */
  kitRenders: KitRender[];
  states: StateView[];
  a11y: PartA11y | null;
  /** Grades for `PartView.matches`, by preview id, in the order the matches are ranked. */
  grades: GradedMatch[];
  noMatch: NoMatch | null;
  review: PartReview | null;
  /** The stored quality gate result for this part. */
  gate: GateOutcome | null;
  /** A's deep capture (screen reader, recording, measured values); null until captured. */
  deep: DeepView | null;
}

/**
 * What /compare/$type needs about one real part to list it under "How real products build it",
 * plus the counts /sites sums per product (states, keyboard checks, graded live matches).
 */
export interface TeardownSummary {
  grade: MatchGrade | null;
  source: PartSource | null;
  licence: string;
  copy: CopyVerdict;
  version: string;
  states: number;
  /** Keyboard checks passed, of those run: by the code you install, else by the original. */
  keyboard: { pass: number; total: number } | null;
  /** Live matches with a reviewer's grade. */
  graded: number;
  /** The kit, when there is one: what it is and its licence. */
  kit: Pick<PartKit, "kind" | "licence" | "cleanRoom"> | null;
}

/** A product's teardown counts, summed over its parts. */
export interface TeardownTotals {
  parts: number;
  traced: number;
  states: number;
  keyboard: { pass: number; total: number } | null;
  graded: number;
}

export function teardownTotals(
  parts: readonly { teardown: TeardownSummary | null }[],
): TeardownTotals {
  let traced = 0;
  let states = 0;
  let graded = 0;
  let pass = 0;
  let total = 0;
  for (const { teardown: t } of parts) {
    if (!t) continue;
    if (t.source) traced++;
    states += t.states;
    graded += t.graded;
    if (t.keyboard) {
      pass += t.keyboard.pass;
      total += t.keyboard.total;
    }
  }
  return { parts: parts.length, traced, states, keyboard: total ? { pass, total } : null, graded };
}

/**
 * The grade to show. Exact promises "installs as is", so a diff that lists anything missing or
 * different caps it at Close, whatever was stored.
 */
export function shownGrade(grade: MatchGrade, diff: MatchDiff | null | undefined): MatchGrade {
  return grade === "exact" && (diff?.missing.length || diff?.differs.length) ? "close" : grade;
}

export function gradesOf(matches: readonly PartMatch[] | null | undefined): GradedMatch[] {
  return (matches ?? []).flatMap((m) =>
    m.grade && m.diff ? [{ id: m.id, grade: shownGrade(m.grade, m.diff), diff: m.diff }] : [],
  );
}

/** Published states → views: one image per captured variant, URLs resolved by `url`. */
export function stateViews(
  states: readonly PublishedPartState[],
  url: (key: string) => string,
  crop: { light: string; dark: string | null; width: number; height: number } | null,
): StateView[] {
  return states.map((s) => {
    const variants: StateImage[] = [];
    for (const v of s.variants) {
      const c = s.crops?.[v];
      const image = c ? url(c.key) : "";
      if (c && image)
        variants.push({ variant: v, image, width: c.width, height: c.height, tone: c.tone });
    }
    if (!variants.length && s.state === "default" && crop) {
      variants.push({
        variant: "light",
        image: crop.light,
        width: crop.width,
        height: crop.height,
      });
      if (crop.dark)
        variants.push({
          variant: "dark",
          image: crop.dark,
          width: crop.width,
          height: crop.height,
        });
    }
    return {
      state: s.state,
      variants,
      captured: [...s.variants],
      ...(s.note ? { note: s.note } : {}),
    };
  });
}

// ---------------------------------------------------------------------------------------------
// Presentation

export const GRADE_LABEL: Record<MatchGrade, string> = {
  exact: "Exact",
  close: "Close",
  adapt: "Adapt",
};

export const GRADE_TIP: Record<MatchGrade, string> = {
  exact: "Installs as is: same parts, same behaviour",
  close: "Same structure; a few details to change after install",
  adapt: "A starting point: expect to rework part of it",
};

export function gradeOf(part: TeardownPart | null | undefined, id: string): GradedMatch | null {
  return part?.grades.find((g) => g.id === id) ?? null;
}

/** "Self-hosted from source at v1.4.0, commit 8c1f2e9" / "Public pages at v1.4.0". */
export function captureLine(site: TeardownSite): string {
  return site.captureMethod === "self-hosted"
    ? `Self-hosted from source at ${site.version.tag}, commit ${shortCommit(site.version.commit)}`
    : `Public pages at ${site.version.tag}`;
}

export function shortCommit(commit: string): string {
  return commit.slice(0, 7);
}

/** SPDX licence page, the one link that explains the terms. */
export function licenceUrl(spdx: string): string {
  return `https://spdx.org/licenses/${encodeURIComponent(spdx)}.html`;
}

/** `AGPL-3.0-only` → `AGPL-3.0`: the short name people recognise. */
export function licenceShort(spdx: string): string {
  return spdx.replace(/-(only|or-later)$/, "");
}

/** `owner/repo` from a GitHub URL, else the host and path. */
export function repoLabel(url: string): string {
  try {
    const u = new URL(url);
    return u.host === "github.com" ? u.pathname.replace(/^\/|\/$/g, "") : `${u.host}${u.pathname}`;
  } catch {
    return url;
  }
}

export function stateLabel(state: string): string {
  return state.charAt(0).toUpperCase() + state.slice(1).replace(/-/g, " ");
}

/** The image to show: the variant asked for, else the closest the capture has. */
export function pickVariant(
  state: StateView,
  want: { dark: boolean; phone: boolean },
): StateImage | null {
  const order: ScreenVariant[] = want.phone
    ? ["phone", want.dark ? "dark" : "light"]
    : want.dark
      ? ["dark", "light"]
      : ["light", "dark"];
  for (const v of order) {
    const hit = state.variants.find((x) => x.variant === v);
    if (hit) return hit;
  }
  return state.variants[0] ?? null;
}

// ---------------------------------------------------------------------------------------------
// Deep capture (A, in B's contract): measured values, keyboard recordings (`part.deep`) and the
// screen-reader transcript (`part.a11y.screenReader`), shaped for the page.

export interface SpokenStep {
  key: string;
  /** What was announced after the key; empty when nothing was. */
  spoken: string[];
}

export type MeasuredGroup = "Spacing" | "Radius" | "Type" | "Colour" | "Size" | "Motion";

export interface MeasuredView {
  group: MeasuredGroup;
  element: string;
  property: string;
  value: string;
  /** Repo-relative file and line, when the value was traced to source. */
  source: { path: string; line: number } | null;
}

export interface DeepView {
  screenReader: SpokenStep[] | null;
  /** The keyboard recording, its file and stills resolved to URLs, for `KeyboardReplay`. */
  recording: ReplayRecording | null;
  measured: { values: MeasuredView[]; total: number; linked: number } | null;
  /** The measured values as the contract has them, element boxes included, for `InspectOverlay`. */
  inspect: InspectMeasured | null;
}

const GROUP_OF: Record<string, MeasuredGroup> = {
  padding: "Spacing",
  margin: "Spacing",
  gap: "Spacing",
  radius: "Radius",
  borderRadius: "Radius",
  fontSize: "Type",
  fontWeight: "Type",
  lineHeight: "Type",
  fontFamily: "Type",
  letterSpacing: "Type",
  color: "Colour",
  background: "Colour",
  borderColor: "Colour",
  width: "Size",
  height: "Size",
};
export const MEASURED_ORDER: MeasuredGroup[] = [
  "Spacing",
  "Radius",
  "Type",
  "Colour",
  "Size",
  "Motion",
];

const lineOf = (s: { path: string; line: number } | undefined) =>
  s ? { path: s.path, line: s.line } : null;

/**
 * The part's deep capture as the page shows it. `asset` resolves a stored recording key (the
 * same helper as crops); a recording whose file doesn't resolve is left out.
 */
export function deepOf(
  deep: PartDeep | null | undefined,
  screenReader: ScreenReaderRun | null | undefined,
  asset: (key: string) => string,
): DeepView | null {
  const spoken = screenReader?.steps.filter((s) => s.key.trim()) ?? [];
  // The flow the screen reader ran, so keys and transcript line up; else the light recording.
  const recs = deep?.recordings ?? [];
  const rec =
    recs.find((r) => r.flow === screenReader?.flow && r.variant === "light") ??
    recs.find((r) => r.variant === "light") ??
    recs[0] ??
    null;
  const replay = rec ? replayOf(rec, asset) : null;
  const playable = Boolean(
    replay && (replay.src || (replay.frames?.length && replay.frames.every(Boolean))),
  );
  const values: MeasuredView[] = (deep?.measured?.values ?? [])
    // The default state only: a hover or open value would read as a second, conflicting value.
    .filter((v) => !v.state)
    .map((v) => ({
      group: GROUP_OF[v.property] ?? "Size",
      element: v.element,
      property: v.property,
      value: v.value,
      source: lineOf(v.source),
    }));
  const motion: MeasuredView[] = (deep?.measured?.motion ?? []).map((m) => ({
    group: "Motion",
    element: m.element,
    property: `${m.property} on ${m.trigger}`,
    value: `${m.durationMs}ms ${m.easing}${m.delayMs ? `, ${m.delayMs}ms delay` : ""}`,
    source: lineOf(m.source),
  }));
  const out: DeepView = {
    screenReader: spoken.length ? spoken.map((s) => ({ key: s.key, spoken: [...s.spoken] })) : null,
    recording: playable ? replay : null,
    measured: values.length
      ? {
          values: [...values, ...motion].sort(
            (a, b) => MEASURED_ORDER.indexOf(a.group) - MEASURED_ORDER.indexOf(b.group),
          ),
          total: values.length,
          linked: values.filter((v) => v.source).length,
        }
      : null,
    inspect: deep?.measured?.elements?.length
      ? {
          values: deep.measured.values,
          motion: deep.measured.motion,
          elements: deep.measured.elements,
        }
      : null,
  };
  return out.screenReader || out.recording || out.measured ? out : null;
}
