import { describe, expect, it } from "bun:test";
import {
  contentOffset,
  FRAME_HEIGHT,
  factsLine,
  isOverlayEntry,
  MAX_STAGE,
  MIN_STAGE,
  OVERLAY_STAGE,
  plural,
  standardStage,
  THUMB_CAPTURE_WIDTH,
  VIEW_WIDTH,
} from "./compare.ts";

const facts = (primitives: string[], packages: string[], filesAdded: number) => ({
  primitives,
  engines: [],
  packages,
  versions: {},
  filesAdded,
});

describe("compare", () => {
  it("exposes stable sizing constants", () => {
    expect(VIEW_WIDTH).toEqual({ desktop: 768, phone: 390 });
    expect(THUMB_CAPTURE_WIDTH).toBe(1024);
    expect(FRAME_HEIGHT).toBe(760);
    expect(MIN_STAGE).toBe(180);
  });

  it("pluralises", () => {
    expect(plural(1, "file")).toBe("1 file");
    expect(plural(0, "file")).toBe("0 files");
    expect(plural(2, "library", "libraries")).toBe("2 libraries");
  });

  it("summarises facts", () => {
    expect(
      factsLine({ adapter: "registry", facts: facts(["Radix", "cmdk"], ["a", "b"], 3) }),
    ).toEqual(["Radix + cmdk", "3 files", "2 packages"]);
    expect(factsLine({ adapter: "html", facts: facts([], [], 0) })).toEqual([
      "No JavaScript",
      "0 packages",
    ]);
    expect(factsLine({ adapter: "npm", facts: facts([], ["x"], 1) })).toEqual([
      "No headless library",
      "1 file",
      "1 package",
    ]);
  });
});

describe("standardStage", () => {
  const entry = (h: number, extra: { autoOpen?: boolean; componentType?: string } = {}) => ({
    height: { desktop: h, phone: h },
    ...extra,
  });

  it("uses the typical height plus padding, clamped", () => {
    expect(standardStage([entry(100), entry(120), entry(140), entry(200)], "desktop")).toBe(264);
    expect(standardStage([entry(20)], "desktop")).toBe(MIN_STAGE);
    expect(standardStage([entry(900), entry(900)], "desktop")).toBe(MAX_STAGE);
  });

  it("reserves room for overlays to open", () => {
    expect(standardStage([entry(40, { componentType: "date-picker" })], "desktop")).toBe(
      OVERLAY_STAGE,
    );
    expect(isOverlayEntry({ autoOpen: true })).toBe(true);
    expect(isOverlayEntry({ componentType: "button" })).toBe(false);
  });
});

describe("contentOffset", () => {
  const content = { top: 37, height: 300 };

  it("centres the measured component in the stage", () => {
    // 500 stage, 300 content: 100 above and below, so the frame moves up 37 then down 100.
    expect(contentOffset({ content }, "desktop", 500)).toBe(63);
  });

  it("pins tall content just below the top padding", () => {
    expect(contentOffset({ content: { top: 37, height: 480 } }, "desktop", 500)).toBe(-5);
  });

  it("has no opinion without a measurement or on phone", () => {
    expect(contentOffset({}, "desktop", 500)).toBeNull();
    expect(contentOffset({ content }, "phone", 500)).toBeNull();
  });

  it("sizes the stage from measured content", () => {
    const e = { height: { desktop: 900, phone: 900 }, content: { top: 0, height: 200 } };
    expect(standardStage([e], "desktop")).toBe(264);
  });
});
