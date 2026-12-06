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

  test("a dialog without a search field: focus moves in, stays in, and comes back", async () => {
    const dialog = { ...part, checks: suiteFor(DIALOG_CHECKS), states: [] };
    const ok = await run(dialog, {
      url: DIALOG,
      adapter: KIT_ADAPTER,
      against: "kit",
      visual: false,
    });
    expect(ok.behaviour.checks.filter((c) => !c.pass)).toEqual([]);
    const broken = await run(dialog, {
      url: `${DIALOG}?broken`,
      adapter: KIT_ADAPTER,
      against: "kit",
      visual: false,
    });
    expect(broken.behaviour.checks.filter((c) => !c.pass).map((c) => c.id)).toEqual([
      "focus-trapped",
    ]);
  }, 120_000);
});

const DIALOG_CHECKS = [
  { check: "? opens the dialog and moves focus into the dialog", pass: true },
  { check: "Focus is trapped while the dialog is open", pass: true },
  { check: "Escape closes the dialog", pass: true },
  { check: "Escape returns focus to the Help button", pass: true },
  { check: "Every Tab stop shows a visible focus indicator", pass: true },
];
