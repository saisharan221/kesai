import { describe, expect, it } from "bun:test";
import { screenReaderLine } from "../components/sites/Deep.tsx";
import { deepOf } from "./teardown.ts";

const evidence = {
  screenReader: {
    steps: [
      { key: "⌘K", spoken: ["textbox, Search"] },
      { key: "ArrowDown", spoken: [] },
      { key: "Escape", spoken: [] },
    ],
  },
  recordings: [
    { file: "recordings/a.light.webm", variant: "light", steps: [{ key: "⌘K", note: "Open" }] },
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
      { element: "row", property: "bogus" },
    ],
    motion: [
      { element: "panel", property: "width", durationMs: 300, easing: "ease", trigger: "open" },
    ],
  },
};

describe("deepOf", () => {
  it("reads the transcript, recording and measured values", () => {
    const d = deepOf(evidence, (f) => `/u/${f}`);
    expect(d?.screenReader?.length).toBe(3);
    expect(d?.recording?.src).toBe("/u/recordings/a.light.webm");
    expect(d?.measured).toMatchObject({ total: 2, linked: 1 });
    expect(d?.measured?.values.map((v) => v.group)).toEqual(["Spacing", "Colour", "Motion"]);
    expect(d?.measured?.values.at(-1)?.value).toBe("300ms ease");
  });
  it("hides what isn't there", () => {
    expect(deepOf(null, () => null)).toBeNull();
    expect(deepOf({}, () => null)).toBeNull();
    expect(deepOf(evidence, () => null)?.recording).toBeNull();
  });
  it("says the silent highlight plainly", () => {
    expect(screenReaderLine(evidence.screenReader.steps)).toBe(
      "Says nothing as the highlight moves",
    );
    expect(
      screenReaderLine([
        { key: "Enter", spoken: [] },
        { key: "x", spoken: ["a"] },
      ]),
    ).toBe("Says nothing for 1 of 2 keys");
  });
});
