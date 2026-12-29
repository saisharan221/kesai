import { describe, expect, test } from "bun:test";
import {
  collageLayout,
  longPicture,
  onPlainPage,
  pickForCollage,
  pictureOf,
  picturePlacement,
  pictureWidth,
  whiten,
} from "./collage.ts";

describe("pictureWidth", () => {
  test("draws a small component at its real size, not at the size of its capture", () => {
    // 100px wide, captured at 3 card px per CSS px: 1280 / 3 brings it back to 100px.
    expect(pictureWidth({ w: 100, h: 40 }, 1)).toStartWith("min(426.7px,");
    expect(pictureWidth({ w: 100, h: 40 }, 1.5)).toStartWith("min(640.0px,");
  });

  test("never lets a large one past its share of the tile", () => {
    // 1024px wide takes 1100.8 of the 1280 card px, so 84% of the tile means 97.7% of its width.
    expect(pictureWidth({ w: 1024, h: 300 }, 1)).toContain("97.7cqw");
  });
});

describe("a wide, low component", () => {
  const entry = (id: string, componentType: string, width: number, height: number) => ({
    id,
    componentType,
    thumbs: { light: "l", dark: "d", phone: "p", card: "c", cardDark: "cd" },
    tone: undefined,
    content: { left: 0, top: 0, width, height },
  });

  test("shows its start, or its middle where that is where its content is", () => {
    expect(pictureOf(entry("coss/p-date-picker-1", "date-picker", 1024, 32)).runsOff).toBe("start");
    expect(pictureOf(entry("uppy/s3-uploader", "file-upload", 1024, 128)).runsOff).toBe("middle");
    expect(pictureOf(entry("uploadcn/audio-upload", "file-upload", 1024, 79)).runsOff).toBe(
      "start",
    );
    expect(pictureOf(entry("interior/tag-input", "combobox", 959, 61)).runsOff).toBe("middle");
  });

  test("leaves the ones that fit, and the ones with something to see at any size", () => {
    expect(pictureOf(entry("a/input", "input", 320, 40)).runsOff).toBeUndefined();
    expect(pictureOf(entry("a/table", "data-table", 1024, 480)).runsOff).toBeUndefined();
  });

  test("starts at the inset, whatever air its capture has round it", () => {
    const at = longPicture({ w: 1024, h: 32 }, "start", 24);
    // 1024px wide takes 1100.8 of the 1280 card px, so 7% of the capture is air on each side.
    expect(at).toMatchObject({ left: 24, translate: "-7.00% -50%" });
    expect(at.width).toStartWith("min(1071.6px,");
    expect(longPicture({ w: 1024, h: 32 }, "middle")).toEqual({ width: at.width });
  });
});

describe("picturePlacement", () => {
  test("starts the component at the inset, whatever air the capture has round it", () => {
    const at = picturePlacement({ w: 1000, h: 400 }, 24);
    const drawn = at.width / 1280;
    expect(Math.round(at.left + ((1280 - 1100.8) / 2) * drawn)).toBe(24);
    expect(Math.round(1100.8 * drawn)).toBe(620);
  });

  test("draws a narrower one larger, so it still runs off the tile", () => {
    const at = picturePlacement({ w: 450, h: 400 }, 24);
    expect(Math.round((at.width * 720) / 1280)).toBeGreaterThan(390);
  });
});

describe("onPlainPage", () => {
  test("takes near white and near black, and nothing with a colour of its own", () => {
    expect(onPlainPage({ light: "#ffffff", dark: "#0a0a0a" })).toBe(true);
    expect(onPlainPage({ light: "#f7f5f4", dark: "#f7f5f4" })).toBe(false);
    expect(onPlainPage({ light: "#dc344b", dark: "#dc344b" })).toBe(false);
    expect(onPlainPage(null)).toBe(false);
  });
});

describe("collageLayout", () => {
  const of = (w: number, h: number) => collageLayout([{ w, h }]);
  test("follows the shape most of a type's components have", () => {
    expect(of(157, 46)).toBe("quad"); // buttons
    expect(of(426, 42)).toBe("rows"); // sliders
    expect(of(512, 186)).toBe("rows"); // accordions
    expect(of(234, 265)).toBe("columns"); // calendars
    expect(of(393, 345)).toBe("columns"); // cards
    expect(of(1014, 731)).toBe("single"); // data tables
    expect(collageLayout([])).toBe("quad");
  });

  test("picks the ones that suit it, then fills up with the rest", () => {
    const item = (id: string, w: number, h: number) => ({ id, size: { w, h } });
    const items = [item("wide", 900, 60), item("a", 120, 40), item("b", 90, 32)];
    expect(pickForCollage(items, "quad").map((i) => i.id)).toEqual(["a", "b", "wide"]);
    expect(pickForCollage(items, "columns")).toHaveLength(2);
  });
});

describe("whiten", () => {
  test("lifts an off-white page to the tile's white", () => {
    expect(whiten({ light: "#f4f4f5", dark: "#0a0a0a" })).toBe("brightness(1.045)");
    expect(whiten({ light: "#ffffff", dark: "#0a0a0a" })).toBeUndefined();
    expect(whiten(null)).toBeUndefined();
  });
});
