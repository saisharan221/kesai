import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { TELLS } from "@cc/core/design-playbook";
import { DECOYS, SPECIMEN_HTML, SPOTS } from "../components/design/spot-specimen.ts";
import {
  BENCH,
  benchShot,
  buildSrc,
  PROOF,
  PROOF_BUILDS,
  PROOF_SHOTS,
  SPECIMENS,
} from "./design-bench.ts";

const PUBLIC = join(import.meta.dir, "../../public");

describe("/design content", () => {
  test("the live builds are the agents' files, changed only in how fonts load", () => {
    const RUN = join(import.meta.dir, "../../../../tools/design/eval/runs/2026-12-04");
    const fontLinks =
      /<link\b[^>]*\bhref="https:\/\/fonts\.(?:googleapis|gstatic)\.com[^"]*"[^>]*>\s*/g;
    const inlined = /<style data-fonts="[^"]*">[\s\S]*?<\/style>\n/;
    for (const b of BENCH)
      for (const arm of ["baseline", "kesai"] as const) {
        const published = readFileSync(join(PUBLIC, buildSrc(b.id, arm)), "utf8");
        const original = readFileSync(join(RUN, arm, `${b.id}.html`), "utf8");
        expect(published).not.toContain("fonts.googleapis.com");
        expect(published.replace(inlined, "")).toBe(original.replace(fontLinks, ""));
      }
  });

  test("prompt-only builds are the 3 Dec run's, byte for byte", () => {
    const runs = join(import.meta.dir, "../../../../tools/design/eval/runs");
    for (const b of BENCH)
      expect(readFileSync(join(runs, "2026-12-04/baseline", `${b.id}.html`), "utf8")).toBe(
        readFileSync(join(runs, "2026-12-03/baseline", `${b.id}.html`), "utf8"),
      );
  });

  test("every screenshot and specimen ships with the page", () => {
    for (const b of BENCH)
      for (const arm of ["baseline", "kesai"] as const)
        for (const shot of [benchShot(b.id, arm), buildSrc(b.id, arm)])
          expect(existsSync(join(PUBLIC, shot))).toBe(true);
    for (const s of Object.values(SPECIMENS)) expect(existsSync(join(PUBLIC, s.src))).toBe(true);
  });

  test("specimens illustrate real tells and name only checks that exist on them", () => {
    const ids = new Set(TELLS.map((t) => t.id));
    for (const [tell, s] of Object.entries(SPECIMENS)) {
      expect(ids.has(tell)).toBe(true);
      expect(s.flagged).toMatch(/Flagged: /);
    }
  });

  test("the hero's With Kesai build is the agent's file, changed only in how fonts load", () => {
    const run = join(import.meta.dir, "../../../../tools/design/eval/runs/2026-12-04-v8/kesai");
    const href = PROOF_BUILDS[1].href;
    const published = readFileSync(join(PUBLIC, href), "utf8");
    const original = readFileSync(join(run, "dashboard-soft.html"), "utf8");
    const plain = (html: string) =>
      html
        .replace(/<style data-fonts="[^"]*">[\s\S]*?<\/style>\n/, "")
        .replace(
          /<link\b[^>]*\bhref="https:\/\/fonts\.(?:googleapis|gstatic)\.com[^"]*"[^>]*>\s*/g,
          "",
        );
    expect(published).not.toContain("fonts.googleapis.com");
    expect(plain(published)).toBe(plain(original));
  });

  test("the hero circles only what the checker flagged, and its files ship", () => {
    const flagged = new Set([...PROOF.promptOnly.fails, ...PROOF.promptOnly.warns]);
    for (const view of [PROOF.marks.desktop, PROOF.marks.phone]) {
      expect(view.length).toBeGreaterThan(0);
      for (const m of view) expect(flagged.has(m.check)).toBe(true);
    }
    for (const shots of Object.values(PROOF_SHOTS))
      for (const f of Object.values(shots)) expect(existsSync(join(PUBLIC, f))).toBe(true);
    for (const b of PROOF_BUILDS) expect(existsSync(join(PUBLIC, b.href))).toBe(true);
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
