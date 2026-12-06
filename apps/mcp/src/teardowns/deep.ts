// The dossier's deep evidence (0009): measured values with their source line and token, motion,
// keyboard recordings, and the screen-reader transcript. Pure functions so tests cover them
// without a server. Structured data keeps every value whole; the Markdown stays compact.

import type { PartA11y, PartDeep } from "@cc/core/sites";

type Value = NonNullable<PartDeep["measured"]>["values"][number];
type Motion = NonNullable<PartDeep["measured"]>["motion"][number];
type Source = NonNullable<Value["source"]>;

/** `Modal.scss:74`: the file name is enough to find it in the source link the dossier gives. */
const where = (s: Source | undefined) =>
  s ? `${s.path.split("/").pop() ?? s.path}:${s.line}` : null;
const short = (v: string, n = 72) => (v.length > n ? `${v.slice(0, n - 1)}…` : v);

export interface MeasuredElement {
  element: string;
  values: {
    property: string;
    value: string;
    state?: string;
    variant?: string;
    token?: string;
    /** `path:line`, repo-relative at the pinned commit. */
    source?: string;
    sourceUrl?: string;
  }[];
}

/** Measured values grouped by element, in capture order. */
export function measuredByElement(deep: PartDeep | null | undefined): MeasuredElement[] {
  const groups = new Map<string, MeasuredElement>();
  for (const v of deep?.measured?.values ?? []) {
    const g = groups.get(v.element) ?? { element: v.element, values: [] };
    g.values.push({
      property: v.property,
      value: v.value,
      ...(v.state ? { state: v.state } : {}),
      ...(v.variant ? { variant: v.variant } : {}),
      ...(v.token ? { token: v.token } : {}),
      ...(v.source ? { source: `${v.source.path}:${v.source.line}` } : {}),
      ...(v.source?.url ? { sourceUrl: v.source.url } : {}),
    });
    groups.set(v.element, g);
  }
  return [...groups.values()];
}

function valueText(v: Value): string {
  const tag = [v.state, v.variant].filter(Boolean).join(", ");
  const from = [v.token, where(v.source)].filter(Boolean).join(", ");
  return `${v.property} ${short(v.value)}${tag ? ` [${tag}]` : ""}${from ? ` (${from})` : ""}`;
}

function motionText(m: Motion): string {
  const delay = m.delayMs ? `, ${m.delayMs}ms delay` : "";
  const src = where(m.source);
  return `${m.element} ${m.property} ${m.durationMs}ms ${short(m.easing, 40)}${delay} on ${m.trigger}${src ? ` (${src})` : ""}`;
}

export interface ScreenReaderView {
  tool: string;
  flow: string;
  checkedAt: string;
  steps: { key: string; spoken: string[] }[];
  /** Keys after which the reader said nothing. */
  silent: string[];
  /** 1-based steps with no key recorded: their line can't be read. */
  unnamed: number[];
}

export function screenReaderView(a11y: PartA11y | null | undefined): ScreenReaderView | null {
  const sr = a11y?.screenReader;
  if (!sr) return null;
  return {
    tool: sr.tool,
    flow: sr.flow,
    checkedAt: sr.checkedAt,
    steps: sr.steps.map((s) => ({ key: s.key, spoken: s.spoken })),
    silent: sr.steps.filter((s) => s.key.trim() && !s.spoken.length).map((s) => s.key),
    unnamed: sr.steps.flatMap((s, i) => (s.key.trim() ? [] : [i + 1])),
  };
}

/** The dossier sections; empty when the part has no deep capture or transcript. */
export function deepLines(
  deep: PartDeep | null | undefined,
  a11y: PartA11y | null | undefined,
  assetUrl: (key: string) => string | null,
): string[] {
  const out: string[] = [];
  const measured = deep?.measured;
  if (measured?.values.length) {
    const groups = new Map<string, Value[]>();
    for (const v of measured.values) groups.set(v.element, [...(groups.get(v.element) ?? []), v]);
    out.push(
      "",
      `**Measured values** (read from the running original ${measured.checkedAt.slice(0, 10)}; build with these, not estimates from the screenshots)`,
      ...[...groups].map(([el, vs]) => `- ${el}: ${vs.map(valueText).join("; ")}`),
    );
  }
  if (measured?.motion.length)
    out.push("", "**Motion**", ...measured.motion.map((m) => `- ${motionText(m)}`));
  const recordings = deep?.recordings ?? [];
  if (recordings.length)
    out.push(
      "",
      "**Recordings**",
      ...recordings.map(
        (r) =>
          `- ${r.flow} (${r.variant}): ${r.steps.map((s) => s.key || "?").join(" → ")}${assetUrl(r.file) ? ` [video](${assetUrl(r.file)})` : ""}${r.frames.length ? `, ${r.frames.length} frames` : ""}`,
      ),
    );
  const sr = screenReaderView(a11y);
  if (sr) {
    out.push(
      "",
      `**Screen reader** (${sr.tool}, flow ${sr.flow}, ${sr.checkedAt.slice(0, 10)})`,
      ...sr.steps.map(
        (s, i) =>
          `- ${s.key.trim() ? `\`${s.key}\`` : `step ${i + 1} (no key recorded)`} → ${s.spoken.length ? s.spoken.map((t) => `“${t}”`).join(", ") : "(silent)"}`,
      ),
    );
    if (sr.silent.length)
      out.push(
        `Silent after: ${[...new Set(sr.silent)].join(", ")}. Check each: a key that changes what's on screen should be announced.`,
      );
  }
  return out;
}
