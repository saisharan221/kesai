import { describe, expect, it } from "bun:test";
import { locateRule, rectInCrop } from "./deep.ts";

const file = (rel: string, css: string) => ({ rel, lines: css.split("\n") });

const LIST_ITEM = file(
  "ui/ListItem.module.scss",
  `.root {
  padding: 0 8px;
  background: transparent;
  &[data-active],
  &[data-highlighted],
  &[data-selected] {
    background: var(--t-background-transparent-light);
  }
  &:hover {
    background: var(--t-background-transparent-lighter);
  }
}`,
);
const OTHER_ROOT = file("ui/Chip.module.scss", ".root {\n  padding: 4px;\n}");
const MODAL = file(
  "Modal.scss",
  `.Modal {
  &.animations-disabled .Modal__content {
    animation: none;
  }
  &__content {
    border-radius: 6px;
    animation: Modal__content_fade-in 0.1s ease-out;
  }
}`,
);

describe("locateRule", () => {
  it("finds a BEM-nested SCSS rule and skips a block under another class", () => {
    expect(locateRule(".Modal .Modal__content", "radius", [MODAL])).toMatchObject({
      path: "Modal.scss",
      line: 6,
    });
    expect(
      locateRule(".Modal .Modal__content", "animation", [MODAL], "Modal__content_fade-in"),
    ).toMatchObject({ line: 7 });
  });

  it("decodes a CSS-module class and follows a nested attribute block", () => {
    const hit = locateRule("._root_1bj9c_2[data-highlighted]", "background", [LIST_ITEM]);
    expect(hit).toMatchObject({ path: "ui/ListItem.module.scss", line: 7 });
    expect(hit?.token).toBe("--t-background-transparent-light");
    expect(locateRule("._root_1bj9c_2:hover", "background", [LIST_ITEM])).toMatchObject({
      line: 10,
    });
  });

  it("does not guess between module files that share a local class name", () => {
    expect(locateRule("._root_1bj9c_2", "padding", [LIST_ITEM, OTHER_ROOT])).toBeUndefined();
    expect(
      locateRule("._root_1bj9c_2", "padding", [LIST_ITEM, OTHER_ROOT], undefined, LIST_ITEM.rel),
    ).toMatchObject({ path: LIST_ITEM.rel, line: 2 });
  });
});

describe("rectInCrop", () => {
  // A 400px panel docked right on a 1440×900 viewport, shot at 1.5×: the crop is 600×1350.
  const frame = { left: 1560, top: 0, width: 600, height: 1350, scale: 1.5 };

  it("places a viewport rect on the crop, 0–1 of the crop", () => {
    expect(rectInCrop({ x: 1049, y: 96, width: 383, height: 32 }, frame)).toEqual({
      x: 0.0225,
      y: 0.1067,
      w: 0.9575,
      h: 0.0356,
    });
  });

  it("clips an element larger than the crop to it", () => {
    expect(rectInCrop({ x: 0, y: 0, width: 1440, height: 900 }, frame)).toEqual({
      x: 0,
      y: 0,
      w: 1,
      h: 1,
    });
    expect(rectInCrop({ x: 1000, y: 880, width: 100, height: 40 }, frame)).toEqual({
      x: 0,
      y: 0.9778,
      w: 0.15,
      h: 0.0222,
    });
  });

  it("leaves out an element the crop does not show", () => {
    expect(rectInCrop({ x: 0, y: 0, width: 1000, height: 900 }, frame)).toBeUndefined();
    expect(rectInCrop({ x: 1100, y: 100, width: 0, height: 20 }, frame)).toBeUndefined();
  });

  it("accounts for the crop's margin", () => {
    // A dialog at 240,40 (960×820) with a 16px pad and build's 10px margin, at 1.5×.
    const dialog = { left: 326, top: 26, width: 1508, height: 1298, scale: 1.5 };
    expect(rectInCrop({ x: 240, y: 40, width: 960, height: 820 }, dialog)).toEqual({
      x: 0.0225,
      y: 0.0262,
      w: 0.9549,
      h: 0.9476,
    });
  });
});
