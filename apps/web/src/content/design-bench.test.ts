import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { TELLS } from "@cc/core/design-playbook";
import { DECOYS, SPECIMEN_HTML, SPOTS } from "../components/design/spot-specimen.ts";
import { SPECIMENS } from "./design-bench.ts";
import { RESCORED, SITES, siteShots } from "./design-sites.ts";

const PUBLIC = join(import.meta.dir, "../../public");
const RUN = join(import.meta.dir, "../../../../tools/design/eval/runs/2026-12-31-slop");
/** Page → arm → each failed check with what it measured. */
const scores: Record<string, Record<string, Record<string, string>>> = JSON.parse(
  readFileSync(join(RUN, "rescore.json"), "utf8"),
);
const count = (failed?: Record<string, string>) => (failed ? Object.keys(failed).length : NaN);

describe("/design content", () => {
  test("every specimen ships with the page", () => {
    for (const s of Object.values(SPECIMENS)) expect(existsSync(join(PUBLIC, s.src))).toBe(true);
  });

  test("specimens illustrate real tells and name only checks that exist on them", () => {
    const ids = new Set(TELLS.map((t) => t.id));
    for (const [tell, s] of Object.entries(SPECIMENS)) {
      expect(ids.has(tell)).toBe(true);
      expect(s.flagged).toMatch(/Flagged: /);
    }
  });

  test("each site's pictures ship, and its prompt and counts are the ones in the run", () => {
    for (const site of SITES) {
      for (const arm of ["before", "after"] as const)
        for (const src of Object.values(siteShots(site.id, arm)))
          expect(existsSync(join(PUBLIC, src))).toBe(true);
      const { before, opus } = scores[site.id] ?? {};
      expect(site.failed).toEqual([count(before), count(opus)]);
      const measured = Object.values(before ?? {}).join(" ");
      for (const n of site.flagged.match(/\d+/g) ?? [])
        expect(measured).toMatch(new RegExp(`\\b${n} `));
      expect(readFileSync(join(RUN, site.id, "before/prompt-1.txt"), "utf8")).toContain(
        site.prompt,
      );
    }
  });

  test("the like-for-like scores are the ones in the run", () => {
    for (const [arm, range] of Object.entries(RESCORED)) {
      const failed = Object.values(scores).map((p) => count(p[arm]));
      expect([Math.min(...failed), Math.max(...failed)]).toEqual([...range]);
    }
  });

  test("the game hides real tells once each, and every spot is named without its answer", () => {
    const names = new Map(TELLS.map((t) => [t.id, t.name.toLowerCase()]));
    const drawn = [...SPECIMEN_HTML.matchAll(/data-t="([^"]+)"/g)].map((m) => m[1] ?? "");
    const decoys = [...SPECIMEN_HTML.matchAll(/data-ok="([^"]+)"/g)].map((m) => m[1] ?? "");
    expect(drawn.sort()).toEqual(Object.keys(SPOTS).sort());
    expect(decoys.sort()).toEqual(Object.keys(DECOYS).sort());
    for (const [id, label] of Object.entries(SPOTS)) {
      expect(names.has(id)).toBe(true);
      expect(label.toLowerCase()).not.toContain(names.get(id) ?? "");
    }
  });
});
