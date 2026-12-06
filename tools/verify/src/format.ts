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

/**
 * The transcript, key by key. A kit's run shows the original's line above its own when the
 * capture recorded the same keys.
 */
function transcriptLines(part: PartData, r: Run): string[] {
  const steps = r.screenReader?.steps ?? [];
  const captured = r.against === "kit" ? capturedTranscript(part)?.steps : undefined;
  const paired =
    captured?.length === steps.length && captured.every((o, i) => o.key === steps[i]?.key);
  const said = (spoken: string[] | undefined) => spoken?.join(" · ") || "(nothing)";
  const lines = ["Screen reader"];
  for (const [i, s] of steps.entries()) {
    const key = s.key.padEnd(10);
    if (!paired) lines.push(`  ${key} ${said(s.spoken)}`);
    else {
      lines.push(`  ${key} original  ${said(captured?.[i]?.spoken)}`);
      lines.push(`  ${"".padEnd(10)} kit       ${said(s.spoken)}`);
    }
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
