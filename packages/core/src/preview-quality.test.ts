import { describe, expect, it } from "bun:test";
import {
  compareTier,
  PREVIEW_QUALITY,
  type PreviewCapture,
  shownBox,
  showsComponent,
} from "./preview-quality.ts";
import { isComponentType } from "./taxonomy.ts";

const capture = (over: Partial<PreviewCapture> = {}): PreviewCapture => ({
  id: "acme/card",
  librarySlug: "acme",
  componentType: "card",
  frame: { closed: { x: 0, y: 0, w: 320, h: 180 } },
  ...over,
});
const box = (w: number, h: number) => ({ closed: { x: 0, y: 0, w, h } });

describe("showsComponent", () => {
  it("keeps a component big enough to show what it is", () => {
    expect(showsComponent(capture())).toBe(true);
    expect(showsComponent(capture({ componentType: "badge", frame: box(48, 20) }))).toBe(true);
  });

  it("drops a shell its registry ships without content", () => {
    expect(showsComponent(capture({ frame: box(120, 48) }))).toBe(false);
    expect(showsComponent(capture({ componentType: "chart", frame: box(180, 14) }))).toBe(false);
    expect(showsComponent(capture({ componentType: "button", frame: box(24, 18) }))).toBe(false);
  });

  it("asks less of a type it has no size for", () => {
    expect(showsComponent(capture({ componentType: "other", frame: box(12, 12) }))).toBe(true);
    expect(showsComponent(capture({ componentType: "other", frame: box(3, 3) }))).toBe(false);
  });

  it("keeps a preview nobody has measured", () => {
    expect(showsComponent(capture({ frame: null }))).toBe(true);
    expect(showsComponent(capture({ frame: undefined }))).toBe(true);
  });

  it("drops captures and libraries that can't be shown, whatever their size", () => {
    expect(showsComponent(capture({ id: "smoothui/text-morph", librarySlug: "smoothui" }))).toBe(
      false,
    );
    expect(showsComponent(capture({ librarySlug: "aicanvas" }))).toBe(false);
  });

  it("judges an overlay by the state its tile shows", () => {
    const frame = { ...box(20, 8), open: { x: 0, y: 0, w: 420, h: 300 } };
    const dialog = capture({ componentType: "dialog", frame });
    expect(showsComponent({ ...dialog, autoOpen: true })).toBe(true);
    expect(showsComponent({ ...dialog, autoOpen: false })).toBe(false);
    expect(shownBox({ autoOpen: true, frame: box(60, 30) })).toEqual({ x: 0, y: 0, w: 60, h: 30 });
  });

  it("names what a box can't tell, once", () => {
    const { brokenCaptures, unshowableLibraries } = PREVIEW_QUALITY;
    expect(new Set(brokenCaptures).size).toBe(brokenCaptures.length);
    expect(
      brokenCaptures.filter((id) => unshowableLibraries.includes(id.split("/")[0] ?? "")),
    ).toEqual([]);
  });

  it("only has sizes for types that exist", () => {
    for (const type of Object.keys(PREVIEW_QUALITY.smallest)) {
      expect(isComponentType(type)).toBe(true);
    }
  });
});

describe("compareTier", () => {
  it("puts light-only pictures after the rest and novelty looks last", () => {
    const libraries = ["8bitcn", "astryx", "shadcn", "microkit", "coss"];
    expect(libraries.sort((a, b) => compareTier(a) - compareTier(b))).toEqual([
      "shadcn",
      "coss",
      "astryx",
      "microkit",
      "8bitcn",
    ]);
  });
});
