/**
 * Validate every site in `content/`: schema, screenshots present, boxes measured, approved parts
 * with matches, sourced claims, and the canonical JSON format. CI runs the same checks as tests.
 * On source-traced sites (repo/licence/version, or self-hosted) every approved part must also
 * pass the quality gate (src/gate.ts, CHECKLIST.md); other sites only report how many would.
 *
 *   bun run check          report problems (exit 1 if any)
 *   bun run check --fix    rewrite every site.json in the canonical format first
 */
import fs from "node:fs";
import { siteThemes } from "./build.ts";
import { checkSite, formatSite, listSiteSlugs, loadSite, siteFile } from "./content.ts";
import { gateEnforced, gateSite } from "./gate.ts";
import { hasFlag } from "./paths.ts";

const fix = hasFlag(process.argv, "fix");
let problems = 0;
for (const slug of listSiteSlugs()) {
  const site = loadSite(slug);
  const file = siteFile(slug);
  const canonical = formatSite(site);
  if (fs.readFileSync(file, "utf8") !== canonical) {
    if (fix) fs.writeFileSync(file, canonical);
    else {
      problems++;
      console.error(`${slug}: site.json is not in canonical format (run \`bun run check --fix\`)`);
    }
  }
  for (const p of checkSite(site)) {
    problems++;
    console.error(`${p.site}: ${p.message}`);
  }
  const approved = gateSite(site, await siteThemes(site)).filter(
    (r) => r.part.status === "approved",
  );
  const failing = approved.filter((r) => r.failures.length);
  if (gateEnforced(site)) {
    for (const r of failing) {
      problems++;
      console.error(
        `${slug}: ${r.id}: approved but fails the gate: ${r.failures.map((f) => f.message).join("; ")}`,
      );
    }
  }
  const parts = site.screens.flatMap((s) => s.parts);
  const count = (status: string) => parts.filter((p) => p.status === status).length;
  console.log(
    `${slug.padEnd(12)} ${site.screens.length} screens · ${parts.length} parts · ${count("approved")} approved · ${count("draft")} draft · ${count("hidden")} hidden · gate ${approved.length - failing.length}/${approved.length}${gateEnforced(site) ? "" : " (not enforced)"}`,
  );
}
if (problems) {
  console.error(`${problems} problem(s)`);
  process.exit(1);
}
