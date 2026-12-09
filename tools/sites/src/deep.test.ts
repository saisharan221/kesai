import { describe, expect, it } from "bun:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { collapseMotion, locateRule, propSource, rectInCrop } from "./deep.ts";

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

describe("propSource", () => {
  const checkout = fs.mkdtempSync(path.join(os.tmpdir(), "kesai-deep-"));
  fs.mkdirSync(path.join(checkout, "src"), { recursive: true });
  fs.writeFileSync(
    path.join(checkout, "src/Row.tsx"),
    [
      "export function Row() {",
      "  return (",
      "    <Grid",
      '      columns="1fr 50px"',
      '      paddingLeft="2"',
      "      onClick={() => go()}",
      "      gap",
      "    >",
      '      <Text weight="bold">x</Text>',
      "    </Grid>",
      "  );",
      "}",
    ].join("\n"),
  );
  const at = (line: number) => ({ src: `src/Row.tsx:${line}` });

  it("finds the prop on the element's own multi-line tag", () => {
    expect(propSource(checkout, at(3), "padding")).toMatchObject({ path: "src/Row.tsx", line: 5 });
    expect(propSource(checkout, at(3), "gap")).toMatchObject({ line: 7 });
  });

  it("stops at the end of the opening tag, past an arrow function", () => {
    expect(propSource(checkout, at(3), "fontWeight")).toBeUndefined();
    expect(propSource(checkout, at(9), "fontWeight")).toMatchObject({ line: 9 });
  });

  it("leaves untagged elements and unknown properties alone", () => {
    expect(propSource(checkout, { src: null }, "padding")).toBeUndefined();
    expect(propSource(checkout, at(3), "height")).toBeUndefined();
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

describe("collapseMotion", () => {
  const m = (element: string, property: string, durationMs = 150) => ({
    element,
    property,
    durationMs,
    easing: "ease",
    trigger: "state change",
  });

  it("merges one element's properties that share a timing", () => {
    const out = collapseMotion([
      m("link", "color"),
      m("link", "background-color"),
      m("link", "opacity", 300),
      m("icon", "color"),
    ]);
    expect(out.map((x) => [x.element, x.property])).toEqual([
      ["link", "color, background-color"],
      ["link", "opacity"],
      ["icon", "color"],
    ]);
  });

  it("keeps a long list under 120 characters and counts the rest", () => {
    const names = Array.from({ length: 20 }, (_, i) => `--tw-gradient-property-${i}`);
    const [one] = collapseMotion(names.map((n) => m("link", n)));
    expect(one?.property.length).toBeLessThanOrEqual(120);
    expect(one?.property).toMatch(/\(\+\d+ more\)$/);
  });

  it("caps the list at 60", () => {
    const many = Array.from({ length: 80 }, (_, i) => m(`el${i}`, "color"));
    expect(collapseMotion(many)).toHaveLength(60);
  });
});
