import { expect, test } from "bun:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { type LoadedKit, loadKits } from "@cc/kits-tool/manifest";
import { publicParts } from "@cc/kits-tool/public";
import { kitsCss, printCss } from "./sync.ts";

const kit = (part: string, manifest: Partial<LoadedKit["manifest"]>) =>
  ({ manifest: { site: "acme", part, ...manifest } }) as Pick<LoadedKit, "manifest">;

test("a kit's css field prints as nested CSS", () => {
  expect(printCss({ ".row": { color: "red", "&:hover": { color: "blue" } } })).toBe(
    ".row {\n  color: red;\n  &:hover {\n    color: blue;\n  }\n}\n",
  );
});

test("kits share one stylesheet, and may not disagree about a variable", () => {
  const a = kit("a", { cssVars: { light: { ring: "red" } }, css: { ".x": { color: "red" } } });
  const b = kit("b", { cssVars: { light: { ring: "red" } }, css: { ".x": { margin: "0" } } });
  const css = kitsCss([a, b]);
  expect(css).toContain(":root {\n  --ring: red;\n}");
  expect(css).toContain(".x {\n  color: red;\n  margin: 0;\n}");
  const c = kit("c", { cssVars: { light: { ring: "blue" } } });
  expect(() => kitsCss([a, c])).toThrow("--ring is already red");
});

test("the repo's own kits fit in one stylesheet", () => {
  expect(() => kitsCss(loadKits())).not.toThrow();
});

test("only parts a person approved are public, and none from an archived site", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "kesai-content-"));
  const site = (slug: string, extra: object, status: string) => {
    fs.mkdirSync(path.join(dir, slug));
    fs.writeFileSync(
      path.join(dir, slug, "site.json"),
      JSON.stringify({ slug, ...extra, screens: [{ parts: [{ slug: "menu", status }] }] }),
    );
  };
  site("live", {}, "approved");
  site("waiting", {}, "draft");
  site("gone", { archived: true }, "approved");
  expect([...publicParts(dir)]).toEqual(["live/menu"]);
  fs.rmSync(dir, { recursive: true });
});
