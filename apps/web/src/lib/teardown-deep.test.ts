import { describe, expect, it } from "bun:test";
import type { PartDeep, ScreenReaderRun } from "@cc/core/sites";
import { screenReaderLine } from "../components/sites/Deep.tsx";
import { deepOf } from "./teardown.ts";

const reader: ScreenReaderRun = {
  tool: "@guidepup/virtual-screen-reader@0.33.0",
  flow: "open-arrow-enter-escape",
  steps: [
    { key: "⌘K", spoken: ["textbox, Search"] },
    { key: "ArrowDown", spoken: [] },
    { key: "Escape", spoken: [] },
  ],
  checkedAt: "2026-12-06T21:07:20.892Z",
};
const deep: PartDeep = {
  recordings: [
    {
      flow: "open-arrow-enter-escape",
      file: "sites/twenty/companies-command-menu-flow-light-abc.webm",
      frames: [],
      steps: [{ key: "⌘K", note: "Open" }],
      variant: "light",
    },
  ],
  measured: {
    values: [
      {
        element: "row",
        property: "padding",
        value: "0px 8px",
        source: { path: "a/Row.tsx", line: 3 },
      },
      { element: "row", property: "color", value: "#333333" },
      { element: "row", property: "color", value: "#000000", state: "hover" },
    ],
    motion: [
      { element: "panel", property: "width", durationMs: 300, easing: "ease", trigger: "open" },
    ],
    checkedAt: "2026-12-06T21:06:33.580Z",
  },
};

describe("deepOf", () => {
  it("reads the contract's deep capture and transcript", () => {
    const d = deepOf(deep, reader, (k) => `/u/${k}`);
    expect(d?.screenReader?.length).toBe(3);
    expect(d?.recording?.src).toBe("/u/sites/twenty/companies-command-menu-flow-light-abc.webm");
    expect(d?.measured).toMatchObject({ total: 2, linked: 1 });
    expect(d?.measured?.values.map((v) => v.group)).toEqual(["Spacing", "Colour", "Motion"]);
    expect(d?.measured?.values.at(-1)?.value).toBe("300ms ease");
  });
  it("hides what isn't there", () => {
    expect(deepOf(null, null, () => "")).toBeNull();
    expect(deepOf(deep, null, () => "")?.recording).toBeNull();
  });
  it("says the silent highlight plainly", () => {
    expect(screenReaderLine(reader.steps)).toBe("Says nothing as the highlight moves");
    expect(
      screenReaderLine([
        { key: "Enter", spoken: [] },
        { key: "x", spoken: ["a"] },
      ]),
    ).toBe("Says nothing for 1 of 2 keys");
  });
});
