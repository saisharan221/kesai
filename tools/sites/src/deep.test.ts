import { describe, expect, it } from "bun:test";
import { locateRule } from "./deep.ts";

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
