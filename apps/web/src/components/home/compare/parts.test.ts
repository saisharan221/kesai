import { describe, expect, test } from "bun:test";
import { readdirSync } from "node:fs";
import { typeLabel } from "@cc/core";
import { DRAWN, LIBRARIES, PARTS, pageOf } from "./parts.ts";

const at = (path: string) => new URL(`../../../../${path}`, import.meta.url);

describe("the pads on the home page", () => {
  test("every page is printed, and no others are kept", () => {
    const pages = PARTS.flatMap(({ type, pads }) => pads.flat().map((id) => pageOf(type, id)));
    const files = readdirSync(at("public/media/home/compare")).map(
      (file) => `/media/home/compare/${file}`,
    );
    expect(files.sort()).toEqual(pages.sort());
  });

  test("no library is on both pads, so that two are always compared", () => {
    for (const { type, pads } of PARTS) {
      const all = pads.flat();
      expect(new Set(all).size, type).toBe(all.length);
      for (const pad of pads) expect(pad.length, type).toBeGreaterThan(1);
    }
  });

  test("the words are the names of the pages they lead to", () => {
    for (const { type, name } of PARTS) expect(name).toBe(typeLabel(type));
  });

  test("the libraries are in the catalogue", async () => {
    const catalogue: { libraries: { name: string }[] } = await Bun.file(
      at("../../tools/registry/data/curated.json"),
    ).json();
    const names = catalogue.libraries.map((l) => l.name);
    for (const name of [...Object.values(DRAWN), ...LIBRARIES.map(([, name]) => name)])
      expect(names.some((n) => n.startsWith(name))).toBe(true);
    const slugs = new Map<string, string>(LIBRARIES);
    for (const [slug, name] of Object.entries(DRAWN)) expect(slugs.get(slug)).toBe(name);
  });
});
