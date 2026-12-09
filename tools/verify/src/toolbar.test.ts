// A toolbar's checks against the fixture tool picker (fixtures/toolbar.html): accessible it
// passes all eight; each ?broken flag fails its own checks, with a note that says what happened.
import { describe, expect, test } from "bun:test";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";
import { checkId, suiteFor } from "./checks.ts";
import { loadPart, VERIFY_DIR } from "./data.ts";
import { generatedPath, generateSpec } from "./generate.ts";
import { run } from "./run.ts";
import { CHECKS, KIT_ADAPTER } from "./suite.ts";
import { TOOLBAR_CHECKS } from "./toolbar.ts";

// CI may have no browser: the tests that launch one are skipped, not failed.
const BROWSER = fs.existsSync(chromium.executablePath());
const TOOLBAR = pathToFileURL(path.join(VERIFY_DIR, "fixtures", "toolbar.html")).toString();

// Excalidraw's toolbar sentences, as A recorded them.
const SENTENCES = [
  ['"2" on the canvas makes Rectangle the active tool', "number-key-selects"],
  ["Tab from the page start reaches the active tool", "tab-reaches-active-tool"],
  ["The tools are one Tab stop: Tab from the active tool leaves the tool group", "one-tab-stop"],
  ["Arrow Right from the active tool moves to and selects the next tool", "arrow-moves"],
  ["The tool set is exposed as one named group (toolbar or radio group)", "group-named"],
  ["Every tool has an accessible name", "tools-named"],
  ["Each tool's shortcut is exposed (aria-keyshortcuts)", "shortcuts-exposed"],
  ["The focused tool shows a visible focus indicator", "focus-visible"],
] as const;

/** A part with the toolbar's checks (ids derived from the sentences, not stored) and no states. */
const toolbar = {
  ...loadPart("twenty", "command-menu"),
  site: "fixture",
  part: "toolbar",
  checks: suiteFor(SENTENCES.map(([check]) => ({ check, pass: true }))),
  states: [],
};

describe("toolbar checks", () => {
  test("the recorded sentences map to their ids, and every id has a check", () => {
    for (const [check, id] of SENTENCES) {
      expect(checkId({ check, pass: true })).toBe(id);
      expect(id in CHECKS).toBe(true);
    }
    expect(toolbar.checks.every((c) => c.automated)).toBe(true);
    expect(Object.keys(TOOLBAR_CHECKS)).toEqual(SENTENCES.slice(0, 7).map(([, id]) => id));
  });

  test("Excalidraw's toolbar: all eight recorded checks are automated, 6/8 on the original", () => {
    const part = loadPart("excalidraw", "toolbar");
    expect(part.checks.map((c) => c.id)).toEqual(SENTENCES.map(([, id]) => id));
    expect(part.checks.every((c) => c.automated)).toBe(true);
    expect(part.checks.filter((c) => !c.original.pass).map((c) => c.id)).toEqual([
      "arrow-moves",
      "group-named",
    ]);
  });

  test("the committed portable spec is in step with the suite and the toolbar checks", () => {
    const spec = generateSpec(loadPart("excalidraw", "toolbar"));
    expect(fs.readFileSync(generatedPath("excalidraw", "toolbar"), "utf8")).toBe(spec);
    // One module in the kit: packages are imported, nothing from this repo.
    expect(spec).toContain('from "@playwright/test";');
    expect(spec).not.toMatch(/(from|^import) "\.{1,2}\//m);
    expect(spec).toContain('async "number-key-selects"(page, a)');
  });

  const failed = async (flags: string) => {
    const r = await run(toolbar, {
      url: flags ? `${TOOLBAR}?broken=${flags}` : TOOLBAR,
      adapter: KIT_ADAPTER,
      against: "kit",
      visual: false,
    });
    return Object.fromEntries(
      r.behaviour.checks.filter((c) => !c.pass).map((c) => [c.id, c.note ?? ""]),
    );
  };

  test.skipIf(!BROWSER)(
    "an accessible toolbar passes every check",
    async () => {
      expect(await failed("")).toEqual({});
    },
    120_000,
  );

  test.skipIf(!BROWSER)(
    "a tool marked on a <label> around its control is checked through that control",
    async () => {
      const r = await run(toolbar, {
        url: `${TOOLBAR}?wrapped`,
        adapter: KIT_ADAPTER,
        against: "kit",
        visual: false,
      });
      expect(r.behaviour.checks.filter((c) => !c.pass).map((c) => c.id)).toEqual([]);
    },
    120_000,
  );

  test.skipIf(!BROWSER)(
    "the broken toolbar fails what Excalidraw fails: the arrow drops focus, no named group",
    async () => {
      expect(await failed("arrows,group")).toEqual({
        "arrow-moves":
          'Arrow Right made Rectangle the active tool, but focus left the tools for div "Shape properties", so a second arrow does nothing',
        "group-named":
          "The tools sit in no toolbar, radiogroup, group or fieldset, so nothing exposes them as one group",
      });
    },
    120_000,
  );

  test.skipIf(!BROWSER)(
    "names, shortcuts and the focus ring each fail their own check",
    async () => {
      // Without aria-keyshortcuts the number key is still found, from the digit on the tool.
      expect(await failed("names,shortcuts,ring")).toEqual({
        "tools-named": "1 of 5 tools have no accessible name",
        "shortcuts-exposed":
          "5 of 5 tools have no aria-keyshortcuts: tool 1, Selection, Rectangle, Diamond",
        "focus-visible":
          '1 of 1 Tab stops show neither an outline nor a box-shadow (button "Selection")',
      });
    },
    120_000,
  );

  test.skipIf(!BROWSER)(
    "a ring on a tool nobody can see (opacity 0) is not a visible focus indicator",
    async () => {
      expect(Object.keys(await failed("hiddenring"))).toEqual(["focus-visible"]);
    },
    120_000,
  );

  test.skipIf(!BROWSER)(
    "dead number keys and a Tab stop per tool fail the three checks about them",
    async () => {
      expect(await failed("keys,roving")).toEqual({
        "number-key-selects":
          '"2" did not make Rectangle the active tool; the active tool is Selection',
        "tab-reaches-active-tool": "Tab reached Hand, which is not the active tool, Selection",
        "one-tab-stop":
          "Tab from Hand moved to another tool, Selection: each tool is its own Tab stop",
      });
    },
    120_000,
  );
});
