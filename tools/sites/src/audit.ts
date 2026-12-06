/**
 * Audit every site against the Sites v2 quality gate. Report only: nothing is changed.
 *
 *   bun run audit              markdown table per site, then every approved part's failures
 *   bun run audit --only grafana
 *
 * "Structural" is what is left when the two failures every legacy part shares (no review
 * checklist, ungraded matches) are set aside: the problems a reviewer cannot tick away.
 */

import { siteThemes } from "./build.ts";
import { loadSites } from "./content.ts";
import { type GateResult, type GateRule, gateSite } from "./gate.ts";
import { onlyList } from "./paths.ts";
import { attachRecords } from "./records.ts";

/** Below this, the top visual match is weak enough to flag for a no-match decision. */
export const WEAK_SCORE = 0.6;

const PAPERWORK: readonly GateRule[] = ["review", "ungraded"];

export interface SiteAudit {
  site: string;
  parts: number;
  approved: number;
  pass: number;
  structuralPass: number;
  mainFailure: string;
  weak: string[];
  results: GateResult[];
}

export function summarise(site: string, results: GateResult[], total: number): SiteAudit {
  const approved = results.filter((r) => r.part.status === "approved");
  const counts = new Map<string, number>();
  for (const r of approved) {
    for (const rule of new Set(r.failures.map((f) => f.rule))) {
      counts.set(rule, (counts.get(rule) ?? 0) + 1);
    }
  }
  const ranked = [...counts.entries()].sort((a, b) => b[1] - a[1]);
  const structural = ranked.filter(([rule]) => !PAPERWORK.includes(rule as GateRule));
  const main = (structural[0] ?? ranked[0]) as [string, number] | undefined;
  const weak = approved.flatMap((r) => {
    const top = [...r.part.matches].sort((a, b) => b.score - a.score)[0];
    return top && top.score < WEAK_SCORE ? [`${r.id} → ${top.id} (${top.score.toFixed(2)})`] : [];
  });
  return {
    site,
    parts: total,
    approved: approved.length,
    pass: approved.filter((r) => !r.failures.length).length,
    structuralPass: approved.filter((r) => r.failures.every((f) => PAPERWORK.includes(f.rule)))
      .length,
    mainFailure: main ? `${main[0]} (${main[1]}/${approved.length})` : "none",
    weak,
    results,
  };
}

async function main() {
  const audits: SiteAudit[] = [];
  for (const site of loadSites(undefined, onlyList(process.argv))) {
    const results = gateSite(attachRecords(site), await siteThemes(site));
    audits.push(summarise(site.slug, results, results.length));
  }
  console.log(
    "| Site | Parts (approved) | Pass gate | Pass once reviewed + graded | Main failure | Weak top match (< 0.6) |",
  );
  console.log("|---|---|---|---|---|---|");
  for (const a of audits) {
    console.log(
      `| ${a.site} | ${a.parts} (${a.approved}) | ${a.pass}/${a.approved} | ${a.structuralPass}/${a.approved} | ${a.mainFailure} | ${a.weak.join("; ") || "—"} |`,
    );
  }
  const all = audits.reduce((n, a) => n + a.approved, 0);
  console.log(
    `\n${audits.reduce((n, a) => n + a.pass, 0)}/${all} approved parts pass the gate; ${audits.reduce((n, a) => n + a.structuralPass, 0)}/${all} would once reviewed and graded.`,
  );
  console.log("\n## Structural failures (approved parts)\n");
  for (const a of audits) {
    for (const r of a.results) {
      if (r.part.status !== "approved") continue;
      const left = r.failures.filter((f) => !PAPERWORK.includes(f.rule));
      if (left.length) console.log(`- ${a.site}/${r.id}: ${left.map((f) => f.message).join("; ")}`);
    }
  }
}

if (import.meta.main) await main();
