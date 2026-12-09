import { describe, expect, test } from "bun:test";
import { checkId, suiteFor } from "./checks.ts";
import { loadPart } from "./data.ts";
import { axeChecks, CHECKS } from "./suite.ts";

describe("check ids", () => {
  test("Twenty's recorded sentences map to the suite's ids without their stored id", () => {
    const part = loadPart("twenty", "command-menu");
    const derived = part.checks.map((c) => checkId({ check: c.check, pass: c.original.pass }));
    expect(derived).toEqual(part.checks.map((c) => c.id));
    expect(derived).toEqual([
      "open-focuses-input",
      "arrow-down-moves",
      "arrow-up-moves",
      "highlight-announced",
      "enter-runs",
      "escape-closes",
      "escape-restores-focus",
      "tab-reaches-all",
      "focus-visible",
    ]);
  });

  test("every Twenty check is automated, and the original scores 7/9 as recorded", () => {
    const part = loadPart("twenty", "command-menu");
    expect(part.checks.every((c) => c.automated && c.id in CHECKS)).toBe(true);
    expect(part.checks.filter((c) => c.original.pass).length).toBe(7);
  });

  test("Excalidraw's help-dialog sentences map to A's recorded ids", () => {
    const ids = [
      ['"?" on the canvas opens the dialog', "open-with-shortcut"],
      ["Opening moves focus into the dialog", "open-moves-focus"],
      ["Opening moves focus to the dialog's first control", "open-focuses-first"],
      ['The dialog has an accessible name ("Help")', "dialog-named"],
      ["Tab and Shift+Tab keep focus inside the dialog, wrapping at each end", "focus-trapped"],
      ["Shift+Tab from the first control wraps to the last", "shift-tab-wraps"],
      ["Page Down scrolls the shortcut list while a link has focus", "page-down-scrolls"],
      ["Escape closes the dialog", "escape-closes"],
      ["Escape returns focus to the Help button that opened it", "escape-restores-focus"],
      ["Every control shows a visible focus indicator", "focus-visible"],
    ] as const;
    for (const [check, id] of ids) {
      expect(checkId({ check, pass: true })).toBe(id);
      expect(id in CHECKS).toBe(true);
    }
  });

  test("a stored id wins; an unknown sentence keeps a slug and is marked not automated", () => {
    expect(checkId({ id: "escape-closes", check: "Something else entirely", pass: true })).toBe(
      "escape-closes",
    );
    const [c] = suiteFor([{ check: "Space toggles the checkbox", pass: true }]);
    expect(c).toMatchObject({ id: "space-toggles-the-checkbox", automated: false });
  });
});

describe("axe checks", () => {
  const dialogName = { id: "aria-dialog-name", impact: "serious", help: "Dialogs need a name" };
  const v = (id: string) => ({ id, impact: "serious", help: `help for ${id}`, nodes: 1 });

  test("a rule the original violated passes when no rendered state violates it", () => {
    const out = axeChecks(
      [
        { state: "default.light", violations: [] },
        { state: "default.dark", violations: [] },
      ],
      [dialogName],
    );
    expect(out).toMatchObject([{ id: "aria-dialog-name", pass: true }]);
  });

  test("still violated fails with where; a rule the kit adds fails as new", () => {
    const out = axeChecks(
      [
        { state: "default.light", violations: [v("aria-dialog-name"), v("color-contrast")] },
        { state: "hover.dark", violations: [v("color-contrast")] },
      ],
      [dialogName],
    );
    expect(out.map((c) => [c.id, c.pass])).toEqual([
      ["aria-dialog-name", false],
      ["color-contrast", false],
    ]);
    expect(out[0]?.note).toContain("Still violated");
    expect(out[1]?.note).toMatch(/^New: .*in default\.light, hover\.dark$/);
  });
});
