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
