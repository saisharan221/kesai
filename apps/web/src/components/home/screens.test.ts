import { describe, expect, test } from "bun:test";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { BRANDS } from "@cc/kits-demo/brands";
import { PART_NAMES, STAGE_SCENES } from "@cc/kits-demo/names";
import { loadKits } from "@cc/kits-tool/manifest";
import { SCREENS } from "./screens.ts";

const STAGE = path.resolve(import.meta.dir, "../../../public/media/stage");
const kits = new Map(loadKits().map((k) => [`${k.manifest.site}/${k.manifest.part}`, k.manifest]));

describe("the screens on the stage", () => {
  test("are the running scenes, in the same order", () => {
    expect(SCREENS.map((s) => s.id)).toEqual(STAGE_SCENES);
  });

  test("name real parts of the product they credit, as the scenes do", () => {
    for (const screen of SCREENS) {
      expect(screen.parts.length, screen.id).toBeGreaterThan(0);
      for (const part of screen.parts) {
        expect(part.id.split("/")[0], part.id).toBe(screen.site);
        expect(kits.has(part.id), `${part.id} is a kit`).toBe(true);
        expect(part.name, part.id).toBe(PART_NAMES[part.id] ?? "");
        expect(part.line.length, part.id).toBeLessThanOrEqual(80);
      }
    }
  });

  test("have a photo and a picture for each theme and size, shown until the live screen is ready", () => {
    const pictured = [...SCREENS.map((s) => s.id), "board", ...BRANDS.map((b) => `brand-${b.id}`)];
    for (const id of pictured) {
      for (const theme of ["dark", "light"]) {
        for (const size of ["", "-phone"]) {
          const file = `${id}-${theme}${size}.webp`;
          expect(existsSync(path.join(STAGE, file)), file).toBe(true);
        }
      }
    }
    for (const { light } of SCREENS) {
      expect(existsSync(path.join(STAGE, `${light}.webp`)), light).toBe(true);
    }
  });
});

test("pictures stay light enough for the first screen", () => {
  // The first tab's picture and photo load with the page; everything else waits.
  const first = SCREENS[0];
  for (const file of [
    `${first?.light}.webp`,
    `${first?.id}-dark.webp`,
    `${first?.id}-light.webp`,
  ]) {
    expect(readFileSync(path.join(STAGE, file)).byteLength, file).toBeLessThan(160_000);
  }
});
