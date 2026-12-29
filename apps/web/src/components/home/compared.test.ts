import { expect, test } from "bun:test";
import { existsSync } from "node:fs";
import path from "node:path";
import { TYPE_GROUPS } from "@cc/core";
import { COMPARED, LIBRARY_NAMES, pictureOf, SHOTS } from "./compared.ts";

const PUBLIC = path.resolve(import.meta.dir, "../../../public");
const types = new Set(TYPE_GROUPS.flatMap((g) => g.types));

test("every tab compares a real component type across at least three libraries", () => {
  for (const { type } of COMPARED) {
    expect(types.has(type), type).toBe(true);
    const libraries = Object.keys(SHOTS[type]).map((id) => id.split("/")[0]);
    expect(new Set(libraries).size, type).toBeGreaterThanOrEqual(3);
    expect(new Set(libraries).size, `${type}: one per library`).toBe(libraries.length);
  }
});

test("every picture is there in both themes, with its library's name", () => {
  for (const { type } of COMPARED) {
    for (const id of Object.keys(SHOTS[type])) {
      expect(LIBRARY_NAMES[id.split("/")[0] ?? ""], id).toBeTruthy();
      for (const theme of ["dark", "light"]) {
        expect(existsSync(path.join(PUBLIC, pictureOf(id, theme))), `${id} ${theme}`).toBe(true);
      }
    }
  }
});
