import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { loadKits } from "@cc/kits-tool/manifest";
import { RUN, RUN_FIXES, RUN_NOTES, RUN_PARTS, RUN_PROMPT } from "./run.ts";

const PUBLIC = join(import.meta.dir, "../../public");
const REPO = join(import.meta.dir, "../../../..");
const RECORD = join(REPO, RUN.record.replace("tree/main/", ""));
const kits = new Map(loadKits().map((k) => [`${k.manifest.site}/${k.manifest.part}`, k.manifest]));

describe("the run on /design", () => {
  test("shows the prompt and the numbers of its record", () => {
    const prompt = readFileSync(join(RECORD, "prompts/dashboard.txt"), "utf8");
    expect(RUN_PROMPT.join("\n\n")).toBe(prompt.trim());
    const { builds } = JSON.parse(readFileSync(join(RECORD, "results.json"), "utf8"));
    const run = builds.find((b: { id: string }) => b.id === "dashboard-with");
    expect(Math.floor(run.minutes)).toBe(RUN.minutes);
    expect(`$${run.usdAtListPrice}`).toBe(RUN.price);
    expect(run.parts.installed).toBe(RUN_PARTS.length);
  });

  test("names real parts, Umami's own code under MIT, and fixes they have", () => {
    for (const part of RUN_PARTS) {
      const kit = kits.get(part.id);
      expect(kit?.kind, part.id).toBe("extracted");
      expect(kit?.licence, part.id).toBe("MIT");
      const checks = kit?.fixes.map((f) => f.check);
      expect(checks, part.id).toContain(part.check);
    }
  });

  test("quotes the reference as agents read it", () => {
    const file = join(REPO, "tools/sites/content/umami/site.json");
    const umami: { screens: { why?: string[] }[] } = JSON.parse(readFileSync(file, "utf8"));
    const notes = umami.screens.flatMap((s) => s.why ?? []);
    for (const n of RUN_NOTES) expect(notes).toContain(n.note);
  });

  test("ships its pictures", () => {
    const shots = ["parts", "parts-phone", "built", "built-phone", "umami", "first", "checked"];
    for (const theme of ["dark", "light"]) {
      for (const shot of shots) {
        const [name, phone] = shot.split("-");
        const file = `media/run/${name}-${theme}${phone ? "-phone" : ""}.webp`;
        expect(existsSync(join(PUBLIC, file)), file).toBe(true);
      }
    }
  });

  test("ships the app, which loads nothing else and carries its licences", () => {
    const file = join(PUBLIC, RUN.build);
    expect(statSync(file).size).toBeLessThan(1_300_000);
    const app = readFileSync(file, "utf8");
    expect(app).toContain("Copyright (c) 2022 Umami Software, Inc.");
    // The page's own tags. The app also shows a `<script src>` as text, for people to copy.
    const page = app.replace(/(<script\b[^>]*>)[\s\S]*?<\/script>/g, "$1");
    expect(page).toMatch(/<script type="module">/);
    expect(page).not.toMatch(/<(?:script|link|img)\b[^>]*\b(?:src|href)=/);
  });

  test("keeps every line short enough to scan", () => {
    for (const p of RUN_PARTS) expect(p.fixed.length, p.id).toBeLessThanOrEqual(50);
    for (const f of RUN_FIXES) expect(f.found.length + f.now.length).toBeLessThanOrEqual(50);
  });
});
