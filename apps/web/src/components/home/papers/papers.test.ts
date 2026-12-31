import { describe, expect, test } from "bun:test";
import { LICENCE, PAPERS } from "./papers.ts";

const record = (part: string) =>
  Bun.file(new URL(`../../../../../../tools/kits/records/${part}.json`, import.meta.url)).json();

describe("the papers on the home page", () => {
  for (const p of PAPERS) {
    test(`${p.part} says what its record says`, async () => {
      const r = await record(p.part);
      expect(r.licence).toBe(LICENCE);
      expect(r.kind).toBe(p.own ? "extracted" : "rebuild");
      expect(r.hash.split(":").at(-1)).toStartWith(p.checksum);
      expect(r.fixes).toHaveLength(p.fixed.length);
      expect(r.credit).toContain(p.product);
      if (p.own) expect(r.credit).toContain(p.code.split(" ").at(-1) ?? "");
      else {
        expect(r.credit).toContain(`no ${p.product} code`);
        expect(r.cleanRoom.builderSawSource).toBe(false);
      }
    });
  }
});
