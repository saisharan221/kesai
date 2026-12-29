import { describe, expect, it } from "bun:test";
import {
  FRAME_HEIGHT,
  factsLine,
  MIN_STAGE,
  placePicture,
  plural,
  restingStage,
  SIDE_PAD,
  STAGE_CAP,
  stageCap,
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

/** A component `width` × `height` in the middle of its capture, `top` from the top. */
const centred = (width: number, height: number, top = 37) => ({
  left: (THUMB_CAPTURE_WIDTH - width) / 2,
  top,
  width,
  height,
});

describe("stageCap", () => {
  const entry = (h: number) => ({ height: { desktop: h, phone: h } });

  it("fits the typical component, within limits", () => {
    expect(stageCap([entry(100), entry(400), entry(410), entry(420)], "desktop")).toBe(484);
    expect(stageCap([entry(20)], "desktop")).toBe(STAGE_CAP.lowest);
    expect(stageCap([entry(900), entry(900)], "desktop")).toBe(STAGE_CAP.highest);
    expect(stageCap([], "desktop")).toBe(STAGE_CAP.lowest);
  });

  it("reads the measured component before the page around it", () => {
    const e = { height: { desktop: 900, phone: 900 }, content: centred(300, 400) };
    expect(stageCap([e], "desktop")).toBe(464);
    expect(stageCap([e], "phone")).toBe(STAGE_CAP.highest);
  });
});

describe("restingStage", () => {
  const e = (height: number) => ({
    height: { desktop: 900, phone: 300 },
    content: centred(300, height),
  });

  it("fits a tile to its own component, up to the comparison's cap", () => {
    expect(restingStage(e(40), "desktop", 440)).toBe(MIN_STAGE);
    expect(restingStage(e(200), "desktop", 440)).toBe(264);
    expect(restingStage(e(700), "desktop", 440)).toBe(440);
  });

  it("goes by the page's height on a phone", () => {
    expect(restingStage(e(40), "phone", 440)).toBe(364);
  });
});

describe("placePicture", () => {
  const stage = VIEW_WIDTH.desktop;

  it("centres the capture when the component has room", () => {
    expect(placePicture(centred(300, 40))).toEqual({ scale: 1, left: -128, top: 37, middle: 57 });
    expect(placePicture(undefined)).toEqual({ scale: 1, left: -128, top: 0, middle: 0 });
  });

  it("moves the capture so a component near an edge isn't cut", () => {
    const left = placePicture({ left: 24, top: 0, width: 600, height: 40 });
    expect(left.left + 24).toBe(SIDE_PAD);
    const right = placePicture({ left: 400, top: 0, width: 600, height: 40 });
    expect(right.left + 1000).toBe(stage - SIDE_PAD);
  });

  it("shrinks a component that is wider than the stage", () => {
    const place = placePicture(centred(960, 400, 32));
    expect(place.scale).toBe(0.75);
    expect(place.left + 32 * place.scale).toBe(SIDE_PAD);
    expect(place.middle).toBe((32 + 200) * 0.75);
  });

  it("runs a full page from edge to edge", () => {
    const page = placePicture({ left: 0, top: 0, width: THUMB_CAPTURE_WIDTH, height: 700 });
    expect(page).toEqual({ scale: 0.75, left: 0, top: 0, middle: 262.5 });
    // A full-width field is still a field: it keeps room at the sides.
    const field = placePicture({ left: 0, top: 0, width: THUMB_CAPTURE_WIDTH, height: 32 });
    expect(field.left).toBe(SIDE_PAD);
  });
});
