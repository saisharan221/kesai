import { describe, expect, test } from "bun:test";
import { gradesOf, shownGrade } from "./teardown.ts";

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
