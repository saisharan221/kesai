import { describe, expect, it } from "bun:test";
import { existsSync } from "node:fs";
import { SKILL_RESULTS } from "../content/skill-page.ts";
import { preloadPhone, preloadPicture, preloadPreview, preloadScreen } from "./preload.ts";

const thumbs = { light: "/a-light.webp", dark: "/a-dark.webp", phone: "" };
const asked = (links: { href: string; media?: string }[]) => links.map((l) => [l.href, l.media]);

describe("preloading what a page opens on", () => {
  it("asks for the picture in the visitor's theme only", () => {
    expect(asked(preloadPicture(thumbs))).toEqual([
      ["/a-light.webp", "(prefers-color-scheme: light)"],
      ["/a-dark.webp", "(prefers-color-scheme: dark)"],
    ]);
  });

  it("asks for the one there is, whatever the theme", () => {
    expect(asked(preloadPicture({ light: "/a-light.webp", dark: "" }))).toEqual([
      ["/a-light.webp", undefined],
    ]);
    // Fancy has no dark version, so its preview is held in light.
    expect(asked(preloadPreview({ lib: "fancy", thumbs }))).toEqual([["/a-light.webp", undefined]]);
    expect(preloadPicture({ light: "", dark: null })).toEqual([]);
  });

  it("names screens that exist, in both themes and for a phone", () => {
    const opening = ["/media/run/built", "/media/stage/hole", SKILL_RESULTS[0]?.picture ?? ""];
    const links = [
      ...opening.flatMap(preloadScreen),
      ...preloadPhone("/media/home/opening", "47.99rem"),
    ];
    for (const { href } of links) {
      expect(existsSync(new URL(`../../public${href}`, import.meta.url)), href).toBe(true);
    }
  });
});
