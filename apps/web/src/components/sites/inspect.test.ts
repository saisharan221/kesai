import { describe, expect, test } from "bun:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { InspectOverlay } from "./InspectOverlay.tsx";
import {
  hitLabel,
  type InspectMeasured,
  inspectModel,
  sourceLabel,
  sourceUrl,
  stepTo,
} from "./inspect.ts";

const src = (line: number) => ({ path: "packages/ui/src/List.tsx", line });

// A small cut of Twenty's command menu: a list holding two rows side by side.
const measured: InspectMeasured = {
  values: [
    { element: "list", property: "padding", value: "8px", source: src(10) },
    { element: "list", property: "width", value: "400px" },
    { element: "row-b", property: "color", value: "#333333", token: "--t-font-color-primary" },
    { element: "row-b", property: "fontSize", value: "13px", source: src(22) },
    { element: "row-a", property: "padding", value: "0px 8px", source: src(30) },
    { element: "row-a", property: "radius", value: "4px" },
    { element: "row-a", property: "color", value: "#999999", variant: "dark" },
    { element: "row-a", property: "background", value: "#fcfcfc", state: "hover" },
  ],
  motion: [],
  elements: [
    { element: "row-b", rect: { x: 0.55, y: 0.1, w: 0.4, h: 0.1 }, variant: "light" },
    { element: "list", rect: { x: 0, y: 0, w: 1, h: 1 }, variant: "light" },
    { element: "row-a", rect: { x: 0.05, y: 0.11, w: 0.4, h: 0.1 }, variant: "light" },
  ],
};

describe("inspectModel", () => {
  test("groups each element's values in panel order and keeps tokens and sources", () => {
    const { elements } = inspectModel(measured, "light", 1);
    const rowB = elements.find((e) => e.name === "row-b");
    expect(rowB?.groups.map((g) => g.group)).toEqual(["Type", "Colour"]);
    const colour = rowB?.groups.find((g) => g.group === "Colour")?.rows[0];
    expect(colour).toMatchObject({
      label: "Text",
      swatch: "#333333",
      token: "--t-font-color-primary",
      source: null,
    });
    const rowA = elements.find((e) => e.name === "row-a");
    expect(rowA?.groups.map((g) => g.group)).toEqual(["Spacing", "Shape"]);
  });

  test("reads the default state only, with the variant's own values over the light ones", () => {
    const light = inspectModel(measured, "light", 1).elements.find((e) => e.name === "row-a");
    expect(light?.groups.some((g) => g.group === "Colour")).toBe(false);
    const dark = inspectModel(measured, "dark", 1).elements.find((e) => e.name === "row-a");
    expect(dark?.groups.find((g) => g.group === "Colour")?.rows[0]?.lines).toEqual(["#999999"]);
  });

  test("orders by containment, then reading order (left to right on a shared row)", () => {
    const { elements, geometry } = inspectModel(measured, "light", 1);
    expect(geometry).toBe(true);
    expect(elements.map((e) => [e.name, e.depth, e.leaf])).toEqual([
      ["list", 0, false],
      ["row-a", 1, true],
      ["row-b", 1, true],
    ]);
  });

  test("without boxes it keeps the capture's order and reports no geometry", () => {
    const { elements, geometry } = inspectModel({ ...measured, elements: undefined }, "light", 1);
    expect(geometry).toBe(false);
    expect(elements.map((e) => e.name)).toEqual(["list", "row-b", "row-a"]);
    expect(elements.every((e) => e.rect === null && e.bands.length === 0)).toBe(true);
  });

  test("a dark render has no geometry when only light boxes were recorded", () => {
    expect(inspectModel(measured, "dark", 1).geometry).toBe(false);
  });

  test("names each hit area by its count", () => {
    const list = inspectModel(measured, "light", 1).elements[0];
    expect(list && hitLabel(list)).toBe("list: 2 measured values");
    expect(hitLabel({ name: "dot", count: 1 })).toBe("dot: 1 measured value");
  });
});

describe("stepTo", () => {
  const names = ["list", "row-a", "row-b"];
  test("arrows move in visual order and wrap", () => {
    expect(stepTo(names, null, "ArrowDown")).toBe("list");
    expect(stepTo(names, "list", "ArrowRight")).toBe("row-a");
    expect(stepTo(names, "row-b", "ArrowDown")).toBe("list");
    expect(stepTo(names, "list", "ArrowUp")).toBe("row-b");
    expect(stepTo(names, null, "ArrowLeft")).toBe("row-b");
  });
  test("Home and End go to the ends; other keys and empty lists do nothing", () => {
    expect(stepTo(names, "row-a", "Home")).toBe("list");
    expect(stepTo(names, "row-a", "End")).toBe("row-b");
    expect(stepTo(names, "row-a", "Enter")).toBeNull();
    expect(stepTo([], null, "ArrowDown")).toBeNull();
  });
});

describe("sourceUrl", () => {
  const site = { repo: "https://github.com/twentyhq/twenty", commit: "abc123" };
  test("builds repo, commit, path and line", () => {
    expect(sourceUrl(site, src(22))).toBe(
      "https://github.com/twentyhq/twenty/blob/abc123/packages/ui/src/List.tsx#L22",
    );
    expect(sourceUrl({ ...site, repo: `${site.repo}/` }, { path: "/a b.ts", line: 1 })).toBe(
      "https://github.com/twentyhq/twenty/blob/abc123/a%20b.ts#L1",
    );
    expect(sourceLabel(src(22))).toBe("List.tsx:22");
  });
  test("never guesses: no line, no commit or a non-web repo gives no link", () => {
    expect(sourceUrl(site, null)).toBeNull();
    expect(sourceUrl(site, { path: "a.ts", line: 0 })).toBeNull();
    expect(sourceUrl(site, { path: "a.ts", line: 1.5 })).toBeNull();
    expect(sourceUrl(null, src(1))).toBeNull();
    expect(sourceUrl({ ...site, commit: "" }, src(1))).toBeNull();
    expect(sourceUrl({ ...site, repo: "javascript:alert(1)" }, src(1))).toBeNull();
  });
});

describe("InspectOverlay", () => {
  const image = { variant: "light" as const, image: "/a.webp", width: 800, height: 600 };
  const render = (m: InspectMeasured, withImage = true) =>
    renderToStaticMarkup(
      createElement(InspectOverlay, {
        image: withImage ? image : null,
        alt: "Command menu",
        measured: m,
        source: { repo: "https://github.com/twentyhq/twenty", commit: "abc123" },
      }),
    );

  test("draws a named hit area per boxed element", () => {
    const html = render(measured);
    expect(html).toContain('aria-label="list: 2 measured values"');
    expect(html).toContain('aria-label="row-a: 2 measured values"');
  });

  test("falls back to the grouped list, with no hit areas, when nothing has a box", () => {
    for (const html of [render({ ...measured, elements: undefined }), render(measured, false)]) {
      expect(html).not.toContain("<img");
      expect(html).toContain('role="toolbar"');
      expect(html).toContain('aria-label="list: 2 measured values"');
      expect(html).toContain("Spacing");
      expect(html).toContain("/blob/abc123/packages/ui/src/List.tsx#L10");
    }
  });
});
