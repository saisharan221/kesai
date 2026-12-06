/** The short, readable result the CLI prints. */
import type { PartData } from "./data.ts";
import type { Run } from "./run.ts";
import { capturedTranscript } from "./screenreader.ts";

const mark = (pass: boolean) => (pass ? "✓" : "✗");

export function formatRun(part: PartData, r: Run): string {
  const lines: string[] = [];
  const b = r.behaviour;
  lines.push(`${part.site}/${part.part} · ${r.against} · ${r.url}`);
  lines.push("");
  lines.push(`Behaviour  ${b.passed}/${b.total}`);
  for (const c of b.checks) {
    lines.push(`  ${mark(c.pass)} ${c.id}${c.pass ? "" : `: ${c.note ?? "failed"}`}`);
  }
  if (r.visual) {
    lines.push("");
    lines.push(`Visual     ${r.visual.score}/100`);
    for (const s of r.visual.perState) {
      const label = `${s.state}.${s.variant}`.padEnd(16);
      lines.push(
        `  ${label} ${String(s.score).padStart(3)}${s.skipped ? `  (not rendered: ${s.skipped})` : ""}`,
      );
    }
  }
  if (r.screenReader) lines.push("", ...transcriptLines(part, r));
  return lines.join("\n");
}

/** Only the transcript: what `--screen-reader-only` prints, since it ran nothing else. */
export function formatTranscript(part: PartData, r: Run): string {
  return [
    `${part.site}/${part.part} · ${r.against} · ${r.url}`,
    "",
    ...transcriptLines(part, r),
  ].join("\n");
}

type Spoken = { key: string; spoken: string[] };

/** Leading Tab presses: how a standing part's flow gets to its first tool on that page. */
const leadTabs = (steps: Spoken[]) => {
  let n = 0;
  while (steps[n]?.key === "Tab") n++;
  return n;
};

/**
 * The two transcripts, row by row, when they are the same flow: the same keys after the leading
 * Tabs. Those are lined up on the last one (the arrival on the first tool), since the two pages
 * need different numbers of them. Null: not the same flow.
 */
export function pairTranscripts(
  original: Spoken[],
  kit: Spoken[],
): { key: string; original?: string[]; kit?: string[] }[] | null {
  const lo = leadTabs(original);
  const lk = leadTabs(kit);
  const ro = original.slice(lo);
  const rk = kit.slice(lk);
  if (ro.length !== rk.length || !ro.every((s, i) => s.key === rk[i]?.key)) return null;
  const lead = Math.max(lo, lk);
  const side = (steps: Spoken[], own: number, i: number) => steps[i - (lead - own)]?.spoken;
  return [
    ...Array.from({ length: lead }, (_, i) => ({
      key: "Tab",
      ...(side(original, lo, i) ? { original: side(original, lo, i) } : {}),
      ...(side(kit, lk, i) ? { kit: side(kit, lk, i) } : {}),
    })),
    ...ro.map((s, i) => ({ key: s.key, original: s.spoken, kit: rk[i]?.spoken ?? [] })),
  ];
}

/**
 * The transcript, key by key. A kit's run shows the original's line above its own when the
 * capture recorded the same flow.
 */
function transcriptLines(part: PartData, r: Run): string[] {
  const steps = r.screenReader?.steps ?? [];
  const captured = r.against === "kit" ? capturedTranscript(part)?.steps : undefined;
  const paired = captured ? pairTranscripts(captured, steps) : null;
  const said = (spoken: string[]) => spoken.join(" · ") || "(nothing)";
  const lines = ["Screen reader"];
  if (!paired) {
    for (const s of steps) lines.push(`  ${s.key.padEnd(10)} ${said(s.spoken)}`);
    return lines;
  }
  for (const row of paired) {
    const sides = [
      ...(row.original ? [`original  ${said(row.original)}`] : []),
      ...(row.kit ? [`kit       ${said(row.kit)}`] : []),
    ];
    sides.forEach((text, i) => {
      lines.push(`  ${(i ? "" : row.key).padEnd(10)} ${text}`);
    });
  }
  return lines;
}

/** One line: "original 7/9 · kit 9/9 · visual 81/100". */
export function summaryLine(kit: Run, original?: Run): string {
  const parts = [];
  if (original) parts.push(`original ${original.behaviour.passed}/${original.behaviour.total}`);
  parts.push(`kit ${kit.behaviour.passed}/${kit.behaviour.total}`);
  if (kit.visual) {
    const ceiling = original?.visual
      ? ` (original vs its own capture: ${original.visual.score})`
      : "";
    parts.push(`visual ${kit.visual.score}/100${ceiling}`);
  }
  return parts.join(" · ");
}
