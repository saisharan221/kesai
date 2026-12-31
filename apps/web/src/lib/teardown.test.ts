import { describe, expect, test } from "bun:test";
import { DEMO_SANDBOX, kitDemoUrl } from "./kit-demo.ts";
import { gradesOf, kitRendersOf, type StateView, shownGrade } from "./teardown.ts";

const diff = (missing: string[] = [], differs: string[] = []) => ({
  same: ["a"],
  missing,
  differs,
});

describe("shownGrade", () => {
  test("keeps Exact only when nothing is missing or different", () => {
    expect(shownGrade("exact", diff())).toBe("exact");
    expect(shownGrade("exact", diff(["Clear button"]))).toBe("close");
    expect(shownGrade("exact", diff([], ["8px radius"]))).toBe("close");
  });
  test("leaves Close and Adapt alone", () => {
    expect(shownGrade("close", diff(["x"]))).toBe("close");
    expect(shownGrade("adapt", diff())).toBe("adapt");
  });
});

describe("gradesOf", () => {
  test("keeps graded matches in order and applies the cap", () => {
    const out = gradesOf([
      { id: "a", score: 0.9, grade: "exact", diff: diff(["x"]) },
      { id: "b", score: 0.8 },
      { id: "c", score: 0.7, grade: "adapt", diff: diff() },
    ]);
    expect(out.map((g) => [g.id, g.grade])).toEqual([
      ["a", "close"],
      ["c", "adapt"],
    ]);
  });
});

describe("Twenty fixture", () => {
  test("uses fictional records only (no real brands as data)", async () => {
    const { REAL_BRANDS } = await import("@cc/core/sites");
    const { fixtureSitePage } = await import("./sites.fixture.ts");
    const page = fixtureSitePage("twenty", []);
    expect(page).not.toBeNull();
    const text = page?.parts.flatMap((p) => [
      p.label,
      p.notes ?? "",
      ...(p.teardown?.states ?? []).flatMap((s) => [
        s.note ?? "",
        ...s.variants.map((v) => decodeURIComponent(v.image)),
      ]),
    ]);
    expect(text?.join("\n")).not.toMatch(REAL_BRANDS);
    expect(page?.site.teardown?.seed?.fictional).toBe(true);
  });
});

describe("kitRendersOf", () => {
  const states: StateView[] = [
    {
      state: "open",
      variants: [{ variant: "light", image: "o.webp", width: 1316, height: 1127 }],
      captured: ["light"],
    },
  ];
  const url = (key: string) => `https://cdn.example/${key}`;
  test("lays a render out at its own size when the build recorded it", () => {
    const [r] = kitRendersOf(
      [{ state: "open", variant: "light", key: "k.webp", width: 1296, height: 1107 }],
      states,
      url,
    );
    expect(r).toMatchObject({ image: "https://cdn.example/k.webp", width: 1296, height: 1107 });
  });
  test("falls back to the original's size for older records", () => {
    const [r] = kitRendersOf([{ state: "open", variant: "light", key: "k.webp" }], states, url);
    expect(r).toMatchObject({ width: 1316, height: 1127 });
  });
  test("drops a render with no original state to sit beside", () => {
    expect(
      kitRendersOf([{ state: "hover", variant: "light", key: "k.webp" }], states, url),
    ).toEqual([]);
  });
});

describe("kitDemoUrl", () => {
  const url = "https://kesai.dev/r/twenty/command-menu.json";
  test("is this site's demo page, with the part from the kit's path", () => {
    expect(kitDemoUrl({ registryUrl: url }, { theme: "dark", state: "open" })).toBe(
      "/demo/?part=twenty/command-menu&theme=dark&state=open",
    );
    expect(kitDemoUrl({ registryUrl: "x", registryPath: "r/excalidraw/help-dialog.json" })).toBe(
      "/demo/?part=excalidraw/help-dialog",
    );
  });
  test("is null for a kit it can't place", () => {
    expect(kitDemoUrl({ registryUrl: "https://kits.example/items/help.json" })).toBeNull();
    expect(kitDemoUrl({ registryUrl: "not a url" })).toBeNull();
    expect(kitDemoUrl({ registryUrl: "x", registryPath: "r/../../etc/passwd.json" })).toBeNull();
  });
  test("runs without access to the page that frames it", () => {
    expect(DEMO_SANDBOX).not.toContain("same-origin");
  });
});
