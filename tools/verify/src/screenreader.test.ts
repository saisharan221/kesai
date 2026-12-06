// The screen-reader transcript: the capture's transcript of the original as data, and the
// recorder against the fixtures. The accessible menu announces each option as the highlight
// moves; the broken one (no aria-activedescendant, like Twenty's original) says nothing.
import { describe, expect, test } from "bun:test";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { screenReaderSchema } from "@cc/core/sites";
import { chromium } from "playwright";
import { suiteFor } from "./checks.ts";
import { loadPart, VERIFY_DIR } from "./data.ts";
import { formatRun, pairTranscripts } from "./format.ts";
import { recordedOriginal, verificationFile } from "./results.ts";
import type { Run } from "./run.ts";
import {
  addTranscript,
  capturedTranscript,
  flowOf,
  recordTranscript,
  screenReaderTool,
  type Transcript,
  transcribe,
  withRecordedTranscript,
} from "./screenreader.ts";
import { KIT_ADAPTER } from "./suite.ts";

// CI may have no browser: the tests that launch one are skipped, not failed.
const BROWSER = fs.existsSync(chromium.executablePath());
const fixture = (name: string) => pathToFileURL(path.join(VERIFY_DIR, "fixtures", name)).toString();
const MENU_KEYS = ["⌘K", "ArrowDown", "ArrowDown", "ArrowUp", "Enter", "⌘K", "Escape"];

const menu = loadPart("twenty", "command-menu");
const arrows = (steps: { key: string; spoken: string[] }[]) =>
  steps.filter((s) => s.key.startsWith("Arrow")).map((s) => s.spoken);

/** What the reader said for `keys` on `url`, in one fresh page. */
async function heard(url: string, keys: string[]) {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: menu.viewport, reducedMotion: "reduce" });
    await page.goto(url, { waitUntil: "load" });
    return await transcribe(page, KIT_ADAPTER, keys);
  } finally {
    await browser.close();
  }
}

describe("the capture's transcript of the original", () => {
  test("Twenty's command menu says nothing as the highlight moves", () => {
    const t = capturedTranscript(menu);
    expect(t?.tool).toBe(screenReaderTool());
    expect(t?.steps.map((s) => s.key)).toEqual(MENU_KEYS);
    expect(arrows(t?.steps ?? [])).toEqual([[], [], []]);
  });

  test("the kit is driven through the capture's own flow", () => {
    expect(flowOf(menu)).toEqual({ flow: "open-arrow-enter-escape", keys: MENU_KEYS });
    expect(flowOf(loadPart("excalidraw", "help-dialog"))).toEqual({
      flow: "open-tab-scroll-close",
      keys: ["?", "Tab", "Tab", "Shift+Tab", "PageDown", "Escape"],
    });
  });

  test("without a captured flow, the keys come from the part's checks; none means no flow", () => {
    const empty = fs.mkdtempSync(path.join(os.tmpdir(), "kesai-verify-"));
    expect(capturedTranscript(menu, empty)).toBeNull();
    expect(flowOf(menu, empty)?.keys).toEqual([
      "open",
      "ArrowDown",
      "ArrowDown",
      "ArrowUp",
      "Enter",
      "open",
      "Escape",
    ]);
    const dialog = {
      ...menu,
      checks: suiteFor([{ check: "Escape closes the dialog", pass: true }]),
    };
    expect(flowOf(dialog, empty)?.flow).toBe("open-tab-escape");
    expect(flowOf(loadPart("excalidraw", "toolbar"), empty)).toEqual({
      flow: "tab-arrow-tab",
      keys: ["Tab", "ArrowRight", "ArrowRight", "Tab"],
    });
    expect(flowOf({ ...menu, checks: [] }, empty)).toBeNull();
  });

  test("a toolbar's transcripts line up on the arrival at the first tool", () => {
    // Excalidraw's page has a menu button before the toolbar; a kit's page may not.
    const original = capturedTranscript({ site: "excalidraw", part: "toolbar" })?.steps ?? [];
    expect(original.map((s) => s.key)).toEqual([
      "Tab",
      "Tab",
      "Tab",
      "ArrowRight",
      "ArrowRight",
      "Tab",
    ]);
    const kit = [
      { key: "Tab", spoken: ["checkbox, Lock"] },
      { key: "Tab", spoken: ["radio, Selection"] },
      { key: "ArrowRight", spoken: ["radio, Rectangle"] },
      { key: "ArrowRight", spoken: ["radio, Diamond"] },
      { key: "Tab", spoken: ["button, More tools"] },
    ];
    const rows = pairTranscripts(original, kit) ?? [];
    expect(rows.map((r) => r.key)).toEqual(original.map((s) => s.key));
    // The original's first Tab has no kit step beside it; every later row has both.
    expect(rows.map((r) => r.kit?.[0])).toEqual([undefined, ...kit.map((s) => s.spoken[0])]);
    expect(rows.map((r) => r.original)).toEqual(original.map((s) => s.spoken));
    // The second arrow: the original says nothing, the kit names the next tool.
    expect(rows[4]).toEqual({ key: "ArrowRight", original: [], kit: ["radio, Diamond"] });
    // Different keys after the Tabs: not the same flow, so nothing is paired.
    expect(
      pairTranscripts(original, [...kit.slice(0, 3), { key: "Escape", spoken: [] }]),
    ).toBeNull();
  });

  test("an original run gets the capture's transcript unless it recorded its own", () => {
    const original = withRecordedTranscript(menu, recordedOriginal(menu));
    expect(original.screenReader).toEqual(capturedTranscript(menu) ?? undefined);
    const own = { ...original, screenReader: { ...original.screenReader, flow: "its-own" } } as Run;
    expect(withRecordedTranscript(menu, own).screenReader?.flow).toBe("its-own");
  });

  test("a transcript is added to stored results without touching the rest of them", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "kesai-verify-"));
    const file = path.join(dir, "command-menu.json");
    const transcript = (): Transcript => ({
      tool: screenReaderTool(),
      flow: "open-arrow-enter-escape",
      steps: [{ key: "ArrowDown", spoken: ["option, Export View"], via: "aria-activedescendant" }],
      checkedAt: "2026-12-06T20:00:00.000Z",
    });
    // No results, or only the original's run: there is no kit run to add it to.
    expect(addTranscript(menu, transcript(), file)).toBeNull();
    const original = recordedOriginal(menu);
    fs.writeFileSync(file, JSON.stringify({ runs: [original] }));
    expect(addTranscript(menu, transcript(), file)).toBeNull();

    const kit = {
      ...original,
      against: "kit",
      url: "http://localhost:5173/",
      visual: { score: 90 },
    };
    const before = { behaviour: kit.behaviour, against: "kit", runs: [kit, original] };
    fs.writeFileSync(file, JSON.stringify(before));
    const added = addTranscript(menu, transcript(), file);
    expect(added?.kit.screenReader?.steps[0]?.via).toBe("aria-activedescendant");
    expect(added?.original?.screenReader).toEqual(capturedTranscript(menu) ?? undefined);

    const after = JSON.parse(fs.readFileSync(file, "utf8"));
    const strip = ({ screenReader: _, ...run }: Record<string, unknown>) => run;
    expect({ ...after, runs: after.runs.map(strip) }).toEqual(before);
    expect(after.runs.map((r: Run) => r.screenReader?.steps.length)).toEqual([1, 7]);
  });
});

describe("the recorder on the fixtures", () => {
  test.skipIf(!BROWSER)(
    "an accessible menu announces each option; the broken one is silent on arrows",
    async () => {
      const good = await heard(fixture("kit.html"), MENU_KEYS);
      expect(arrows(good)).toEqual([
        ["option, Export View, selected"],
        ["option, See deleted Companies, selected"],
        ["option, Export View, selected"],
      ]);
      // Focus never left the search field: the options were read off aria-activedescendant.
      expect(good.map((s) => s.via)).toEqual([
        undefined,
        "aria-activedescendant",
        "aria-activedescendant",
        "aria-activedescendant",
        undefined,
        undefined,
        undefined,
      ]);
      expect(good[0]?.spoken[0]).toBe("dialog, Command menu");
      expect(good[0]?.spoken[1]).toStartWith("combobox, Search, has popup listbox, expanded");

      const broken = await heard(`${fixture("kit.html")}?broken`, MENU_KEYS);
      expect(arrows(broken)).toEqual([[], [], []]);
      expect(broken.some((s) => s.via)).toBe(false);
    },
    120_000,
  );

  test.skipIf(!BROWSER)(
    "a dialog: its name and where focus lands are in what opening announces",
    async () => {
      const keys = ["?", "Tab", "Shift+Tab", "Escape"];
      expect(await heard(fixture("dialog.html"), keys)).toEqual([
        { key: "?", spoken: ["dialog, Help, modal", "link, Documentation"] },
        { key: "Tab", spoken: ["link, Blog"] },
        { key: "Shift+Tab", spoken: ["link, Documentation"] },
        { key: "Escape", spoken: [] },
      ]);
      const broken = await heard(`${fixture("dialog.html")}?broken=name,first`, keys);
      expect(broken[0]).toEqual({ key: "?", spoken: ["dialog, modal", "link, Blog"] });
    },
    120_000,
  );

  test.skipIf(!BROWSER)(
    "a standing part is not opened: Tab is pressed until focus is on a tool, then the keys as written",
    async () => {
      // One leading Tab in the flow; this page needs two to get to the tools.
      const said = await heard(fixture("toolbar.html"), ["Tab", "ArrowRight", "Tab"]);
      expect(said.map((s) => [s.key, s.spoken[0]])).toEqual([
        ["Tab", "button, Menu"],
        ["Tab", "radio, Selection, checked, key shortcuts V 1, position 2, set size 5"],
        ["ArrowRight", "radio, Rectangle, checked, key shortcuts R 2, position 3, set size 5"],
        ["Tab", "button, Library"],
      ]);
      // The hook on a row around each tool: focus on the control inside counts as on the tool.
      const rows = await heard(`${fixture("toolbar.html")}?hook=row`, ["Tab", "ArrowRight"]);
      expect(rows.map((s) => s.key)).toEqual(["Tab", "Tab", "ArrowRight"]);
    },
    120_000,
  );

  test.skipIf(!BROWSER)(
    "a run's transcript has the contract's shape, sits in the results file's runs, and prints beside the original's",
    async () => {
      const screenReader = await recordTranscript(menu, {
        url: fixture("kit.html"),
        adapter: KIT_ADAPTER,
      });
      expect(screenReader?.tool).toBe(screenReaderTool());
      expect(screenReader?.flow).toBe("open-arrow-enter-escape");
      // The contract drops the marker it doesn't know; the rest is what it describes.
      expect(screenReaderSchema.parse(screenReader).steps).toEqual(
        (screenReader?.steps ?? []).map(({ key, spoken }) => ({ key, spoken })),
      );

      const kit: Run = {
        against: "kit",
        url: fixture("kit.html"),
        checkedAt: "2026-12-06T20:00:00.000Z",
        behaviour: { passed: 0, total: 0, checks: [] },
        visual: { score: 90, perState: [] },
        ...(screenReader ? { screenReader } : {}),
      };
      const file = verificationFile(kit, withRecordedTranscript(menu, recordedOriginal(menu)));
      expect(file.runs.map((r) => r.screenReader?.steps.length)).toEqual([7, 7]);
      // The published verification is unchanged: transcripts stay in the raw runs.
      expect("screenReader" in file).toBe(false);

      const printed = formatRun(menu, kit);
      expect(printed).toContain(
        "  ArrowDown  original  (nothing)\n             kit       option, Export View, selected",
      );
    },
    120_000,
  );
});
