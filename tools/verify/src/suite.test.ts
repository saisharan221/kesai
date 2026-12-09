// The suite against the fixture menu (fixtures/kit.html): accessible it passes 9/9; with
// ?broken it fails exactly the two checks Twenty's original fails.
import { describe, expect, test } from "bun:test";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { suiteFor } from "./checks.ts";
import { loadPart, VERIFY_DIR } from "./data.ts";
import { run } from "./run.ts";
import { KIT_ADAPTER } from "./suite.ts";

const DIALOG = pathToFileURL(path.join(VERIFY_DIR, "fixtures", "dialog.html")).toString();
const FIXTURE = pathToFileURL(path.join(VERIFY_DIR, "fixtures", "kit.html")).toString();
const part = loadPart("twenty", "command-menu");

describe("behaviour suite on the fixture", () => {
  test("an accessible menu passes every check", async () => {
    const r = await run(part, {
      url: FIXTURE,
      adapter: KIT_ADAPTER,
      against: "kit",
      visual: false,
    });
    expect(r.behaviour.checks.filter((c) => !c.pass)).toEqual([]);
    expect(r.behaviour.passed).toBe(9);
  }, 120_000);

  test("the broken menu fails what Twenty fails, with notes", async () => {
    const r = await run(part, {
      url: `${FIXTURE}?broken`,
      adapter: KIT_ADAPTER,
      against: "kit",
      visual: false,
    });
    const failed = r.behaviour.checks.filter((c) => !c.pass);
    expect(failed.map((c) => c.id)).toEqual(["highlight-announced", "escape-restores-focus"]);
    expect(failed.every((c) => (c.note ?? "").length > 10)).toBe(true);
  }, 120_000);

  test("a kit broken in a way the original wasn't fails the matching check", async () => {
    const failed = async (flag: string) => {
      const r = await run(part, {
        url: `${FIXTURE}?bad=${flag}`,
        adapter: KIT_ADAPTER,
        against: "kit",
        visual: false,
      });
      return r.behaviour.checks.filter((c) => !c.pass).map((c) => c.id);
    };
    // A resting shadow is not a focus ring.
    expect(await failed("ring")).toEqual(["focus-visible"]);
    // A ring drawn on a control nobody can see (opacity 0) is not visible.
    expect(await failed("hiddenring")).toEqual(["focus-visible"]);
    // A control Tab can't reach.
    expect(await failed("tab")).toEqual(["tab-reaches-all"]);
    // Enter that only closes the part runs nothing.
    expect(await failed("enter")).toEqual(["enter-runs"]);
  }, 240_000);

  test("a dialog without a search field: every dialog check, and each broken flag fails its own", async () => {
    const dialog = { ...part, checks: suiteFor(DIALOG_CHECKS), states: [] };
    const failed = async (flags: string) => {
      const r = await run(dialog, {
        url: flags ? `${DIALOG}?broken=${flags}` : DIALOG,
        adapter: KIT_ADAPTER,
        against: "kit",
        visual: false,
      });
      return r.behaviour.checks.filter((c) => !c.pass).map((c) => c.id);
    };
    expect(await failed("")).toEqual([]);
    // Open on load: the suite closes it first, so nothing fails.
    expect(await failed("open")).toEqual([]);
    expect(await failed("trap")).toEqual(["focus-trapped", "shift-tab-wraps"]);
    expect(await failed("enter")).toEqual(["menu-enter-opens"]);
    // A dialog with no name also fails axe's aria-dialog-name: a new violation, reported as such.
    expect(await failed("first,name")).toEqual([
      "open-focuses-first",
      "dialog-named",
      "aria-dialog-name",
    ]);
  }, 240_000);
});

// Excalidraw's help-dialog sentences, as A recorded them (ids derived, not stored).
const DIALOG_CHECKS = [
  { check: '"?" on the canvas opens the dialog', pass: true },
  // Cal.com's embed dialog: its recorded id, not derived from the sentence.
  { id: "menu-enter-opens", check: "Enter on the Help button opens the dialog", pass: true },
  { check: "Opening moves focus into the dialog", pass: true },
  { check: "Opening moves focus to the dialog's first control", pass: true },
  { check: 'The dialog has an accessible name ("Help")', pass: true },
  { check: "Tab and Shift+Tab keep focus inside the dialog, wrapping at each end", pass: true },
  { check: "Shift+Tab from the first control wraps to the last", pass: true },
  { check: "Page Down scrolls the shortcut list while a link has focus", pass: true },
  { check: "Escape closes the dialog", pass: true },
  { check: "Escape returns focus to the Help button that opened it", pass: true },
  { check: "Every control shows a visible focus indicator", pass: true },
];
