// Sites v2 teardowns as the page reads them. The contract (source, states, a11y, graded matches,
// review, licence verdict) is Session B's, from `@cc/core/sites`; this file only adds the
// presentation shapes the schema doesn't carry yet (an image per captured state) and small
// formatting helpers. Client-safe: no server imports.
import {
  type CaptureMethod,
  type CopyVerdict,
  copyVerdict,
  type MatchDiff,
  type MatchGrade,
  type NoMatch,
  type PartA11y,
  type PartMatch,
  type PartReview,
  type PartSource,
  type PartState,
  type PartStateCapture,
  type ScreenVariant,
  type SiteVersion,
} from "@cc/core/sites";

export type { MatchDiff, MatchGrade, PartA11y, PartReview, PartSource, PartState, SiteVersion };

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
}

export function teardownSite(row: {
  captureMethod: string;
  licence: string | null;
  repo: string | null;
  version: SiteVersion | null;
}): TeardownSite | null {
  if (!row.licence || !row.repo || !row.version) return null;
  return {
    captureMethod: row.captureMethod as CaptureMethod,
    licence: row.licence,
    version: row.version,
    repo: row.repo,
    copy: copyVerdict(row.licence),
  };
}

/** One captured image of a state. */
export interface StateImage {
  variant: ScreenVariant;
  /** Absolute image URL. */
  image: string;
  /** Image pixels at the capture scale (1.5×), like `PartCrop`. */
  width: number;
  height: number;
}

/**
 * A captured state with the images to show for it. The schema records which variants a state was
 * captured in; until it also records their image keys, only `default` has pictures (the part's
 * crop) and other states show as listed, without an image.
 */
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

export interface TeardownPart {
  source: PartSource;
  states: StateView[];
  a11y: PartA11y | null;
  /** Grades for `PartView.matches`, by preview id, in the order the matches are ranked. */
  grades: GradedMatch[];
  noMatch: NoMatch | null;
  review: PartReview | null;
}

/** What /compare/$type needs about one real part to list it under "How real products build it". */
export interface TeardownSummary {
  grade: MatchGrade | null;
  source: PartSource | null;
  licence: string;
  copy: CopyVerdict;
  version: string;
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

/** Capture records → views, giving `default` the part's crop until states carry images. */
export function stateViews(
  states: readonly PartStateCapture[],
  crop: { light: string; dark: string | null; width: number; height: number } | null,
): StateView[] {
  return states.map((s) => {
    const variants: StateImage[] = [];
    if (s.state === "default" && crop) {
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
