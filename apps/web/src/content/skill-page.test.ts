import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { TELLS } from "@cc/core/design-playbook";
import SKILL_FILES from "./skill-files.json" with { type: "json" };
import { SKILL_FILE_NOTES, SKILL_RESULTS } from "./skill-page.ts";

const root = resolve(import.meta.dir, "../../../..");
const publicFile = (path: string) => resolve(root, "apps/web/public", path.slice(1));

describe("/skill", () => {
  test("shows every file of the skill, as it is in the repo", () => {
    expect(SKILL_FILES.map((f) => f.path)).toEqual(Object.keys(SKILL_FILE_NOTES));
    for (const file of SKILL_FILES) {
      expect(file.text).toBe(readFileSync(resolve(root, "skills/kesai", file.path), "utf8"));
    }
  });

  test("says how many steps and signs there are, and is right", () => {
    const steps = SKILL_FILES[0]?.text.match(/^\d+\. \*\*/gm) ?? [];
    expect(steps).toHaveLength(9);
    expect(SKILL_FILE_NOTES["SKILL.md"]).toContain("nine steps");
    expect(SKILL_FILE_NOTES["references/tells.md"]).toStartWith(`${TELLS.length} signs`);
  });

  test("each result has its page, its pictures and the prompt that is on record", () => {
    for (const result of SKILL_RESULTS) {
      expect(existsSync(publicFile(`${result.build}.html`))).toBe(true);
      for (const end of ["dark", "light", "dark-phone", "light-phone"]) {
        expect(existsSync(publicFile(`${result.picture}-${end}.webp`))).toBe(true);
      }
      const record = `tools/design/eval/runs/2026-12-29/prompts/${result.id}.txt`;
      expect(result.prompt.join("\n\n")).toBe(readFileSync(resolve(root, record), "utf8").trim());
    }
  });
});
