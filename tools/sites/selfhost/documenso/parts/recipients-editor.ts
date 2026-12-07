/**
 * Documenso's recipients editor (envelope editor, step 1 → Recipients): signing-order options,
 * then one card per signing group with a drag handle, email, name, a role menu and remove, and a
 * last "Receives Copy" group for CC recipients.
 *
 *   cd tools/sites && bun run selfhost/documenso/parts/recipients-editor.ts
 *
 * Needs the local instance (../up.sh). Checks that change the form (add a signer, reorder, change
 * a role) run on fresh page loads and never save: the editor autosaves, so `up.sh --seed` is run
 * before a capture to put the draft back.
 */
import type { Page } from "playwright";
import { activeInfo, type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";
import { ENVELOPES, TEAM } from "../session.ts";
import { focusedName, pause, readOnly, ring } from "./common.ts";

const FILE = "apps/remix/app/components/general/envelope-editor/envelope-editor-recipient-form.tsx";
/** The Recipients card (a CSS-only selector: checks query it with querySelector). */
const CARD =
  'div[data-kesai-src="packages/ui/primitives/card.tsx:21"]:has([data-kesai-src="' +
  FILE +
  ':380"])';
const EMAILS = `${CARD} input[name$=".email"], ${CARD} input[type="email"]`;
const ROLE = `${CARD} button[role="combobox"]`;
const LISTBOX = '[role="listbox"]';
const HANDLES = `${CARD} span[role="button"]`;

const ready = async (page: Page) => {
  await readOnly(page);
  await page.locator(CARD).first().waitFor({ state: "visible", timeout: 30_000 });
  await page
    .locator(CARD)
    .first()
    .evaluate((el) => el.scrollIntoView({ block: "start" }));
  await pause(page, 500);
};

const emails = (page: Page) =>
  page
    .locator(`${CARD} input`)
    .evaluateAll((es) =>
      es
        .filter(
          (e) =>
            (e as HTMLInputElement).type === "email" || /email/i.test(e.getAttribute("name") ?? ""),
        )
        .map((e) => (e as HTMLInputElement).value),
    );

const spec: PartSpec = {
  site: "documenso",
  screen: "editor",
  part: "recipients-editor",
  lock: LOCK,
  checkout: CHECKOUT,
  route: `${TEAM}/documents/${ENVELOPES.venue}/edit`,
  ready: CARD,
  open: async (page) => {
    await ready(page);
    await page.mouse.move(2, 2);
  },
  pad: 8,
  selector: () => CARD,
  states: [
    // No phone capture: at 390 wide the editor keeps its steps sidebar full width and the card
    // sits off screen to the right.
    {
      state: "default",
      variants: ["light", "dark"],
      note: "Four recipients in signing order: three numbered groups (two signers, one approver) and a CC under Receives Copy",
    },
    {
      state: "hover",
      variants: ["light", "dark"],
      note: "Pointer over Jonah Bramwell's role menu button",
      drive: async (page) => {
        await page.locator(ROLE).first().hover();
        await pause(page, 300);
      },
    },
    {
      state: "focus",
      variants: ["light", "dark"],
      note: "Keyboard focus in Jonah Bramwell's email field",
      drive: async (page) => {
        await page.keyboard.press("Shift");
        await page.locator(`${CARD} input`).first().focus();
        await pause(page, 200);
      },
    },
    {
      state: "open",
      variants: ["light", "dark"],
      note: "Jonah Bramwell's role menu open: Needs to sign (checked), approve, view, Receives copy, Can prepare",
      drive: async (page) => {
        await page.locator(ROLE).first().click();
        await page.locator(LISTBOX).first().waitFor({ state: "visible" });
        await pause(page, 500);
        await page.mouse.move(2, 2);
      },
    },
    {
      state: "filled",
      variants: ["light", "dark"],
      note: "Add Signer pressed and a fourth signer typed in: rui@achterberg.example, Rui Achterberg",
      drive: async (page) => {
        await page.locator(`${CARD} button:has-text("Add Signer")`).click();
        await pause(page, 600);
        const inputs = page.locator(`${CARD} input`);
        const n = await inputs.count();
        // The new group is the last numbered one, just above Receives Copy: email then name.
        await inputs.nth(n - 4).fill("rui@achterberg.example");
        await inputs.nth(n - 3).fill("Rui Achterberg");
        await page.locator(`${CARD} h3`).first().click();
        await pause(page, 400);
        await page.mouse.move(2, 2);
      },
    },
  ],
  notApplicable: {
    selected:
      "not listed separately: the chosen role shows as the icon on each role button (default)",
    empty: "not captured: the draft always has recipients; removing them all leaves one blank row",
    loading: "not captured: recipients load with the page",
    error: "not captured: an invalid email only shows after the step is submitted",
    disabled: "not applicable while the document is a draft",
  },
  keyboard: [
    {
      id: "rec-fields-named",
      check: "Every email and name field has an accessible name",
      run: async (page) => {
        await ready(page);
        const names = await page
          .locator(`${CARD} input`)
          .evaluateAll((es) =>
            es.map(
              (e) =>
                (e as HTMLInputElement).labels?.[0]?.textContent?.trim() ??
                e.getAttribute("aria-label") ??
                "",
            ),
          );
        return {
          pass: names.length > 0 && names.every((n) => !!n),
          note: `labels ${JSON.stringify(names)}`,
          observed: { names },
        };
      },
    },
    {
      id: "rec-buttons-named",
      check: "Every button in the editor (drag handles, role menus, remove) has an accessible name",
      run: async (page) => {
        await ready(page);
        const unnamed: string[] = [];
        const n = await page.locator(`${CARD} button, ${CARD} [role="button"]`).count();
        for (let i = 0; i < n; i++) {
          const el = page.locator(`${CARD} button, ${CARD} [role="button"]`).nth(i);
          if (!(await el.isVisible())) continue;
          await el.focus();
          const name = await focusedName(page);
          if (!name)
            unnamed.push(
              await el.evaluate((e) => e.getAttribute("data-kesai-src") ?? e.tagName.toLowerCase()),
            );
        }
        return {
          pass: unnamed.length === 0,
          note: `${unnamed.length} of ${n} have no name: the drag handles, the remove buttons and the AI recipient button are icons only`,
          observed: { unnamed, total: n },
        };
      },
    },
    {
      id: "rec-role-keyboard",
      check: "Enter on a role button opens its options; Arrow Down and Enter pick another role",
      run: async (page) => {
        await ready(page);
        const role = page.locator(ROLE).first();
        await role.focus();
        await page.keyboard.press("Enter");
        const opened = await page
          .locator(LISTBOX)
          .first()
          .waitFor({ state: "visible", timeout: 3000 })
          .then(() => true)
          .catch(() => false);
        await page.keyboard.press("ArrowDown");
        await pause(page);
        const picked = await focusedName(page);
        await page.keyboard.press("Enter");
        await pause(page, 400);
        const closed = !(await page
          .locator(LISTBOX)
          .first()
          .isVisible()
          .catch(() => false));
        const back = await role.evaluate((e) => e === document.activeElement);
        // The role shows as an icon; read the picked option's value from the combobox itself.
        const after = await role
          .evaluate(
            (e) =>
              `${e.getAttribute("aria-label") ?? ""} ${e.textContent ?? ""} ${e.innerHTML.length}`,
          )
          .catch(() => "");
        return {
          pass: opened && closed && back && /approve/i.test(picked),
          note: `opened ${opened}, picked "${picked}", closed ${closed}, focus back ${back}`,
          observed: { opened, picked, closed, back, after },
        };
      },
    },
    {
      id: "rec-add-focuses",
      check: "Enter on Add Signer adds a recipient and moves focus to its email field",
      run: async (page) => {
        await ready(page);
        const before = (await emails(page)).length;
        await page.locator(`${CARD} button:has-text("Add Signer")`).focus();
        await page.keyboard.press("Enter");
        await pause(page, 600);
        const after = (await emails(page)).length;
        const f = await activeInfo(page);
        const onEmail = await page.evaluate(() => {
          const e = document.activeElement as HTMLInputElement | null;
          return !!e && e.tagName === "INPUT" && !e.value;
        });
        return {
          pass: after === before + 1 && onEmail,
          note: `recipients ${before} → ${after}; focus stayed on ${f.tag} "${f.name}", so a keyboard user has to Tab back up to the new row`,
          observed: { before, after, focus: f },
        };
      },
    },
    {
      id: "rec-reorder-keyboard",
      check:
        "A recipient can be moved down the signing order with the keyboard (Space, Arrow Down, Space on its handle)",
      run: async (page) => {
        await ready(page);
        const before = await emails(page);
        await page.locator(HANDLES).first().focus();
        await page.keyboard.press("Space");
        await pause(page, 300);
        await page.keyboard.press("ArrowDown");
        await pause(page, 300);
        await page.keyboard.press("Space");
        await pause(page, 700);
        const after = await emails(page);
        return {
          pass: before[0] === after[1] && before[1] === after[0],
          note: `${JSON.stringify(before.slice(0, 2))} → ${JSON.stringify(after.slice(0, 2))}`,
          observed: { before, after },
        };
      },
    },
    {
      id: "rec-order-toggle",
      check: "Space on Enable signing order turns it off and the numbered groups go away",
      run: async (page) => {
        await ready(page);
        const box = page.locator(`${CARD} [role="checkbox"]`).first();
        await box.focus();
        await page.keyboard.press("Space");
        await pause(page, 500);
        const state = await box.getAttribute("aria-checked");
        const groups = await page.locator(`${CARD} [role="status"]:has-text("Group")`).count();
        return {
          pass: state === "false" && groups === 0,
          note: `aria-checked ${state}, ${groups} group labels left`,
          observed: { state, groups },
        };
      },
    },
    {
      id: "rec-focus-visible",
      check: "Every Tab stop in the editor shows a visible focus ring",
      run: async (page) => {
        await ready(page);
        await page.locator(`${CARD} button`).first().focus();
        const missing: string[] = [];
        let stops = 0;
        for (let i = 0; i < 40; i++) {
          const inside = await page.evaluate(
            (s) => !!document.querySelector(s)?.contains(document.activeElement),
            CARD,
          );
          if (!inside) break;
          stops++;
          if (!(await ring(page)))
            missing.push((await activeInfo(page)).name || (await activeInfo(page)).tag);
          await page.keyboard.press("Tab");
          await pause(page, 60);
        }
        return {
          pass: missing.length === 0,
          note: `${missing.length} of ${stops} stops show no ring: ${missing.slice(0, 4).join(", ")}`,
          observed: { stops, missing },
        };
      },
    },
  ],
  source: {
    path: FILE,
    component: "EnvelopeEditorRecipientForm",
    line: /^export const EnvelopeEditorRecipientForm = /,
    tagged: `${CARD} [data-kesai-src="${FILE}:380"]`,
  },
  anatomy: [
    { element: "card", selector: CARD },
    { element: "title", selector: `${CARD} h3` },
    { element: "add-signer", selector: `${CARD} button:has-text("Add Signer")`, trigger: "hover" },
    { element: "options", selector: `${CARD} [role="checkbox"] >> xpath=../..` },
    { element: "group", selector: `${CARD} [role="status"] >> nth=0 >> xpath=..` },
    { element: "group-label", selector: `${CARD} [role="status"] >> nth=0` },
    { element: "handle", selector: `${HANDLES} >> nth=0` },
    { element: "email", selector: `${CARD} input >> nth=0`, trigger: "focus" },
    { element: "role", selector: `${ROLE} >> nth=0`, trigger: "hover" },
    { element: "copy-group", selector: `${CARD} [role="status"]:has-text("Receives Copy")` },
  ],
  flow: {
    name: "tab-role-escape",
    frameSelector: CARD,
    framePad: 16,
    steps: [
      {
        key: "Tab",
        note: "Into Jonah Bramwell's email",
        run: async (page) => {
          await page.locator(`${CARD} input`).first().focus();
        },
      },
      { key: "Tab", note: "Name" },
      { key: "Tab", note: "Role menu" },
      { key: "Enter", note: "Open the roles", settleMs: 500 },
      { key: "ArrowDown", note: "Next role" },
      { key: "Escape", note: "Close", settleMs: 400 },
      { key: "Tab", note: "Remove" },
    ],
  },
};

if (import.meta.main) await runPart(spec);
