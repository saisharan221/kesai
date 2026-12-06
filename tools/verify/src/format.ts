/** The short, readable result the CLI prints. */
import type { PartData } from "./data.ts";
import type { Run } from "./run.ts";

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
      const detail = s.reached
        ? s.sizes
          ? `  size ${s.size} (kit ${s.sizes.kit.w}×${s.sizes.kit.h}, original ${s.sizes.original.w}×${s.sizes.original.h})`
          : ""
        : `  NOT REACHED: ${s.note ?? "no reason given"}`;
      lines.push(`  ${label} ${String(s.score).padStart(3)}${detail}`);
    }
    const reached = r.visual.perState.filter((s) => s.reached).length;
    lines.push(
      `  ${reached}/${r.visual.perState.length} states reached · size ${r.visual.size ?? "n/a"}`,
    );
    for (const m of r.visual.missing) {
      lines.push(`  ${`${m.state}.${m.variant}`.padEnd(16)}   –  MISSING: ${m.reason}`);
    }
  } else if (r.visual === null) {
    lines.push("");
    lines.push("Visual     not run (--no-visual)");
  }
  if (r.kitHash) lines.push("", `Kit        ${r.kitHash}`);
  return lines.join("\n");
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
    const unreached = kit.visual.perState.filter((s) => !s.reached).length;
    if (unreached) parts.push(`${unreached} state(s) not reached`);
    if (kit.visual.missing.length) parts.push(`${kit.visual.missing.length} with no capture`);
  }
  return parts.join(" · ");
}
