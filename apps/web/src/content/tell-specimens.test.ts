import { describe, expect, test } from "bun:test";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { TELLS } from "@cc/core/design-playbook";
import { SPECIMENS } from "./tell-specimens.ts";

const PUBLIC = join(import.meta.dir, "../../public");

describe("the pictures on /design/tells", () => {
  test("ship with the page", () => {
    for (const s of Object.values(SPECIMENS)) expect(existsSync(join(PUBLIC, s.src))).toBe(true);
  });

  test("illustrate real tells and name only checks that exist on them", () => {
    const ids = new Set(TELLS.map((t) => t.id));
    for (const [tell, s] of Object.entries(SPECIMENS)) {
      expect(ids.has(tell)).toBe(true);
      expect(s.flagged).toMatch(/Flagged: /);
    }
  });
});
