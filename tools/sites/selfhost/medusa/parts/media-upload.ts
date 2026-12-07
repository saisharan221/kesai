/**
 * Create product → Media: a dashed drop zone (a button that opens the file chooser) and, once
 * images are chosen, a sortable list of them (dnd-kit: drag handle, thumbnail, name, ⋯ menu).
 *
 *   cd tools/sites && bun run selfhost/medusa/parts/media-upload.ts
 *
 * Needs the local instance (../up.sh). The two images are plain colour swatches made here; they
 * are only chosen in the form, never saved.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import type { Page } from "playwright";
import sharp from "sharp";
import { type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";
import { pause, ring, where } from "./common.ts";

/** The modal on top (the products list renders its child route twice; see create-product.ts). */
const DIALOG = '[role="dialog"]:not(:has(~ [role="dialog"]))';
const MEDIA = `${DIALOG} #media`;
const ZONE = `${MEDIA} button[data-kesai-src*="file-upload.tsx"]`;
const ITEMS = `${MEDIA} ul > li`;
const SRC = "packages/admin/dashboard/src/components/common/file-upload/file-upload.tsx";

/** Two swatches (oat, moss), 600×800, in a temp folder. */
async function swatches(): Promise<string[]> {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "kesai-medusa-media-"));
  const out: string[] = [];
  for (const [name, background] of [
    ["ashby-oat.png", { r: 214, g: 200, b: 172 }],
    ["ashby-moss.png", { r: 112, g: 128, b: 92 }],
  ] as const) {
    const file = path.join(dir, name);
    await sharp({ create: { width: 600, height: 800, channels: 3, background } })
      .png()
      .toFile(file);
    out.push(file);
  }
  return out;
}
const FILES = await swatches();

/** Keyboard: focus the drop zone, Space (Enter does nothing here), choose both swatches. */
async function choose(page: Page) {
  await page.locator(ZONE).focus();
  const chooser = page.waitForEvent("filechooser", { timeout: 3_000 });
  await page.keyboard.press("Space");
  await (await chooser).setFiles(FILES);
  await page.locator(ITEMS).nth(1).waitFor();
  await pause(page, 600);
}

const names = (page: Page) =>
  page.locator(`${ITEMS} p:first-of-type, ${ITEMS} .txt-compact-small`).allTextContents();

const spec: PartSpec = {
  site: "medusa",
  screen: "create-product",
  part: "media-upload",
  lock: LOCK,
  checkout: CHECKOUT,
  route: "/products/create",
  ready: ZONE,
  open: async (page) => {
    await page.locator(MEDIA).scrollIntoViewIfNeeded();
  },
  pad: 8,
  selector: () => MEDIA,
  states: [
    {
      state: "default",
      variants: ["light", "dark", "phone"],
      note: "The empty drop zone: Upload images, drag and drop or click",
    },
    {
      state: "hover",
      variants: ["light", "dark"],
      note: "Pointer over the drop zone: its dashed border takes the interactive colour",
      drive: async (page) => {
        await page.locator(ZONE).hover();
      },
    },
    {
      state: "focus",
      variants: ["light", "dark"],
      note: "Keyboard focus on the drop zone: solid border and focus ring",
      drive: async (page) => {
        await page.locator(ZONE).focus();
        await page.keyboard.press("Shift+Tab");
        await page.keyboard.press("Tab");
        await page.mouse.move(2, 2);
      },
    },
    {
      state: "filled",
      variants: ["light", "dark"],
      note: "Two images chosen from the keyboard (Space): listed under the zone, the first marked Thumbnail",
      drive: async (page) => {
        await choose(page);
        await page.mouse.move(2, 2);
      },
    },
  ],
  notApplicable: {
    selected: "not captured: a lifted item (Space on its handle) moves at once",
    open: "not applicable",
    loading: "not applicable: chosen files show at once; upload waits for Save",
    empty: "the default state is the empty zone",
    error: "not captured: a wrong file type is rejected with a toast",
    disabled: "not applicable",
  },
  keyboard: [
    {
      id: "opens-chooser-with-keyboard",
      check: "Enter on the drop zone opens the file chooser",
      run: async (page) => {
        await page.locator(ZONE).focus();
        const chooser = page
          .waitForEvent("filechooser", { timeout: 3_000 })
          .then(() => true)
          .catch(() => false);
        await page.keyboard.press("Enter");
        const opened = await chooser;
        return {
          pass: opened,
          note: "Enter does nothing on the drop zone (the product form takes Enter); only Space opens the chooser",
          observed: { opened },
        };
      },
    },
    {
      id: "chosen-files-listed",
      check: "Chosen images are listed by name",
      run: async (page) => {
        await choose(page);
        const listed = await names(page);
        const all = ["ashby-oat.png", "ashby-moss.png"].every((n) =>
          listed.some((l) => l.includes(n)),
        );
        return { pass: all, note: `listed: ${listed.join(", ")}`, observed: { listed } };
      },
    },
    {
      id: "handle-named",
      check: "Each image's drag handle has an accessible name",
      run: async (page) => {
        await choose(page);
        const o = await page
          .locator(`${ITEMS} button`)
          .first()
          .evaluate((el) => ({
            label: el.getAttribute("aria-label"),
            roledescription: el.getAttribute("aria-roledescription"),
            text: el.textContent?.trim() ?? "",
          }));
        return {
          pass: !!(o.label || o.text),
          note: `the handle (${o.roledescription ?? "button"}) has no name: a screen reader says only "${o.roledescription ?? "button"}"`,
          observed: o,
        };
      },
    },
    {
      id: "reorder-with-keyboard",
      check: "Space on a handle, Arrow Down, Space moves the image down",
      run: async (page) => {
        await choose(page);
        const before = await names(page);
        await page.locator(`${ITEMS} button`).first().focus();
        await page.keyboard.press("Space");
        await pause(page, 200);
        await page.keyboard.press("ArrowDown");
        await pause(page, 300);
        await page.keyboard.press("Space");
        await pause(page, 500);
        const after = await names(page);
        return {
          pass: before[0] !== after[0] && after.length === before.length,
          note: `order stayed ${before.join(", ")}`,
          observed: { before, after },
        };
      },
    },
    {
      id: "reorder-announced",
      check: "Moving an image is announced by its name",
      run: async (page) => {
        await choose(page);
        await page.locator(`${ITEMS} button`).first().focus();
        await page.keyboard.press("Space");
        await pause(page, 200);
        await page.keyboard.press("ArrowDown");
        await pause(page, 400);
        const said = await page.evaluate(() =>
          [...document.querySelectorAll('[id^="DndLiveRegion"]')]
            .map((el) => el.textContent?.trim() ?? "")
            .filter(Boolean)
            .join(" "),
        );
        await page.keyboard.press("Escape");
        const named = /ashby-(oat|moss)/.test(said);
        return {
          pass: named,
          note: `the live region says "${said.slice(0, 140)}": ids, not the image's name`,
          observed: { said },
        };
      },
    },
    {
      id: "focus-visible",
      check: "The drop zone, handles and menus show a focus indicator",
      run: async (page) => {
        await choose(page);
        const seen: { at: string; ring: boolean }[] = [];
        await page.locator(ZONE).focus();
        await page.keyboard.press("Shift+Tab");
        for (let i = 0; i < 5; i++) {
          await page.keyboard.press("Tab");
          await pause(page, 150);
          seen.push({ at: await where(page), ring: await ring(page) });
        }
        const ringless = seen.filter((s) => !s.ring);
        return {
          pass: ringless.length === 0,
          note: `no ring on ${ringless.map((s) => s.at).join(", ")}`,
          observed: seen,
        };
      },
    },
  ],
  source: {
    path: SRC,
    component: "FileUpload",
    line: /^export const FileUpload = /,
    tagged: ZONE,
  },
  anatomy: [
    { element: "media", selector: MEDIA },
    { element: "drop-zone", selector: ZONE, trigger: "hover" },
    { element: "label", selector: `${MEDIA} label >> nth=0` },
    { element: "item", selector: `${ITEMS} >> nth=0`, trigger: "filled" },
  ],
  flow: {
    name: "choose-and-reorder",
    frameSelector: MEDIA,
    framePad: 12,
    steps: [
      {
        key: "Space",
        note: "Space on the drop zone opens the chooser (Enter doesn't); two images are chosen",
        run: choose,
        settleMs: 600,
      },
      {
        key: "Space",
        note: "Space on the first image's handle lifts it",
        run: async (page) => {
          await page.locator(`${ITEMS} button`).first().focus();
          await page.keyboard.press("Space");
        },
        settleMs: 300,
      },
      { key: "ArrowDown", note: "Arrow Down moves it below the second", settleMs: 300 },
      { key: "Space", note: "Space drops it", settleMs: 500 },
    ],
  },
};

if (import.meta.main) await runPart(spec);
