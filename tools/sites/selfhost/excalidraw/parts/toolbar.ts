/**
 * Excalidraw's shape toolbar (tool picker), taken all the way.
 *
 *   cd tools/sites && bun run selfhost/excalidraw/parts/toolbar.ts
 *
 * Needs the local instance (../up.sh). See src/partrun.ts for what is written.
 */
import type { Page } from "playwright";
import { activeInfo, type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";

const BAR = ".App-toolbar";
const RADIOS = `${BAR} input[name="editor-current-shape"]`;

const checkedTool = (page: Page) =>
  page.evaluate(
    (sel) =>
      [...document.querySelectorAll<HTMLInputElement>(sel)]
        .find((r) => r.checked)
        ?.getAttribute("aria-label") ?? null,
    RADIOS,
  );

/** Tab from a fresh page until focus is on a tool radio (at most `max` presses). */
const tabToTools = async (page: Page, max = 6) => {
  for (let i = 1; i <= max; i++) {
    await page.keyboard.press("Tab");
    await page.waitForTimeout(100);
    const on = await page.evaluate(
      (sel) => (document.activeElement as HTMLElement | null)?.matches(sel) ?? false,
      RADIOS,
    );
    if (on) return i;
  }
  return 0;
};

/** The ring is drawn on the icon next to the visually hidden radio. */
const toolRing = (page: Page) =>
  page.evaluate(() => {
    const input = document.activeElement as HTMLElement | null;
    const icon = input?.nextElementSibling as HTMLElement | null;
    const visible = (el: HTMLElement | null) => {
      if (!el) return false;
      const cs = getComputedStyle(el);
      return (cs.outlineStyle !== "none" && cs.outlineWidth !== "0px") || cs.boxShadow !== "none";
    };
    return { input: visible(input), icon: visible(icon) };
  });

const spec: PartSpec = {
  site: "excalidraw",
  screen: "canvas",
  part: "toolbar",
  lock: LOCK,
  checkout: CHECKOUT,
  styleRoots: ["packages/excalidraw", "excalidraw-app"],
  route: "/",
  ready: BAR,
  open: async (page) => {
    await page.locator(BAR).first().waitFor({ state: "visible" });
  },
  // Floats over the canvas with a shadow: keep its edge in the crop.
  pad: 16,
  selector: () => BAR,
  states: [
    {
      state: "default",
      variants: ["light", "dark", "phone"],
      note: "Selection is the active tool on load; each tool shows its number key",
    },
    {
      state: "selected",
      variants: ["light", "dark", "phone"],
      note: 'Rectangle made the active tool ("2" on desktop, a tap on phone)',
      drive: async (page, variant) => {
        if (variant === "phone")
          await page.locator(`${BAR} label[title^="Rectangle"]`).first().click();
        else await page.keyboard.press("2");
        await page.mouse.move(700, 600);
      },
    },
    {
      state: "hover",
      variants: ["light", "dark"],
      note: "Pointer over the Ellipse tool",
      drive: async (page) => {
        await page.locator(`${BAR} label[title^="Ellipse"]`).first().hover();
      },
    },
    {
      state: "focus",
      variants: ["light", "dark"],
      note: "Tab from the page start to the active tool: the ring is on its icon",
      drive: async (page) => {
        await tabToTools(page);
        await page.mouse.move(700, 600);
      },
    },
  ],
  notApplicable: {
    loading: "not applicable: the tools are static",
    error: "not applicable: nothing is fetched",
    empty: "not applicable: the tool set is fixed",
    open: "the extra-tools dropdown is a separate part (not captured here)",
    disabled: "not applicable: no tool was rendered disabled",
    filled: "not applicable: there is no input",
  },
  keyboard: [
    {
      id: "number-key-selects",
      check: '"2" on the canvas makes Rectangle the active tool',
      run: async (page) => {
        await page.keyboard.press("2");
        await page.waitForTimeout(200);
        const tool = await checkedTool(page);
        return { pass: tool === "Rectangle", note: `active tool is ${tool}`, observed: { tool } };
      },
    },
    {
      id: "tab-reaches-active-tool",
      check: "Tab from the page start reaches the active tool",
      run: async (page) => {
        const presses = await tabToTools(page);
        const now = await activeInfo(page);
        const checked = await page.evaluate(
          () => (document.activeElement as HTMLInputElement | null)?.checked ?? false,
        );
        return {
          pass: presses > 0 && checked,
          note: presses
            ? `reached ${now.name}, which is not the active tool`
            : "no tool within 6 Tabs",
          observed: { presses, focused: now, checked },
        };
      },
    },
    {
      id: "one-tab-stop",
      check: "The tools are one Tab stop: Tab from the active tool leaves the tool group",
      run: async (page) => {
        await tabToTools(page);
        await page.keyboard.press("Tab");
        await page.waitForTimeout(100);
        const next = await page.evaluate(
          (sel) => (document.activeElement as HTMLElement | null)?.matches(sel) ?? false,
          RADIOS,
        );
        const now = await activeInfo(page);
        return { pass: !next, note: `Tab moved to another tool, ${now.name}`, observed: now };
      },
    },
    {
      id: "arrow-moves",
      check: "Arrow Right from the active tool moves to and selects the next tool",
      run: async (page) => {
        await tabToTools(page);
        const from = await checkedTool(page);
        await page.keyboard.press("ArrowRight");
        await page.waitForTimeout(200);
        const to = await checkedTool(page);
        const focused = await activeInfo(page);
        const inGroup = await page.evaluate(
          (sel) => (document.activeElement as HTMLElement | null)?.matches(sel) ?? false,
          RADIOS,
        );
        return {
          pass: !!to && to !== from && inGroup && focused.name === to,
          note: inGroup
            ? `active tool ${from} → ${to}, but focus is on "${focused.name}"`
            : `Arrow Right makes ${to} the active tool, then focus leaves the toolbar for the shape-properties panel, so a second arrow does nothing`,
          observed: { from, to, focused },
        };
      },
    },
    {
      id: "group-named",
      check: "The tool set is exposed as one named group (toolbar or radio group)",
      run: async (page) => {
        const info = await page.evaluate((sel) => {
          const first = document.querySelector(sel);
          const group = first?.closest('[role="toolbar"], [role="radiogroup"], fieldset');
          return {
            role: group?.getAttribute("role") ?? group?.tagName.toLowerCase() ?? null,
            label:
              group?.getAttribute("aria-label") ??
              group?.querySelector("legend")?.textContent ??
              null,
          };
        }, RADIOS);
        return {
          pass: !!info.role && !!info.label,
          note: "the radios share a name attribute but sit in a plain div: no toolbar or radiogroup role and no group label",
          observed: info,
        };
      },
    },
    {
      id: "tools-named",
      check: "Every tool has an accessible name",
      run: async (page) => {
        const names = await page.evaluate(
          (sel) =>
            [...document.querySelectorAll(sel)].map((r) => r.getAttribute("aria-label") ?? ""),
          RADIOS,
        );
        const missing = names.filter((n) => !n.trim()).length;
        return { pass: missing === 0, note: `${missing} tools have no name`, observed: names };
      },
    },
    {
      id: "shortcuts-exposed",
      check: "Each tool's shortcut is exposed (aria-keyshortcuts)",
      run: async (page) => {
        const keys = await page.evaluate(
          (sel) =>
            [...document.querySelectorAll(sel)].map((r) => ({
              name: r.getAttribute("aria-label"),
              keys: r.getAttribute("aria-keyshortcuts"),
            })),
          RADIOS,
        );
        const missing = keys.filter((k) => !k.keys);
        return {
          pass: missing.length === 0,
          note: `${missing.length} tools have no aria-keyshortcuts: ${missing.map((m) => m.name).join(", ")}`,
          observed: keys,
        };
      },
    },
    {
      id: "focus-visible",
      check: "The focused tool shows a visible focus indicator",
      run: async (page) => {
        await tabToTools(page);
        const r = await toolRing(page);
        return {
          pass: r.input || r.icon,
          note: "neither the radio nor its icon shows an outline or box-shadow",
          observed: r,
        };
      },
    },
  ],
  source: {
    path: "packages/excalidraw/components/Actions.tsx",
    component: "ShapesSwitcher",
    line: /^export const ShapesSwitcher = /,
    // ShapesSwitcher's own divider (LayerUI renders another one before it).
    tagged: '.App-toolbar__divider[data-kesai-src^="packages/excalidraw/components/Actions.tsx"]',
  },
  anatomy: [
    { element: "toolbar", selector: BAR },
    { element: "tool", selector: `${BAR} .ToolIcon.Shape`, trigger: "hover" },
    { element: "icon", selector: `${BAR} .ToolIcon.Shape .ToolIcon__icon`, trigger: "hover" },
    {
      element: "icon-active",
      selector: `${BAR} .ToolIcon_type_radio:checked + .ToolIcon__icon`,
      trigger: "select",
    },
    { element: "key-hint", selector: `${BAR} .ToolIcon__keybinding` },
    { element: "divider", selector: `${BAR} .App-toolbar__divider` },
  ],
  flow: {
    name: "tab-arrow-number",
    frameSelector: BAR,
    framePad: 24,
    steps: [
      { key: "Tab", note: "Page start: first stop" },
      { key: "Tab", note: "Lock toggle" },
      { key: "Tab", note: "The active tool (Selection)" },
      { key: "ArrowRight", note: "Next tool" },
      { key: "ArrowRight", note: "Next tool" },
      { key: "Tab", note: "Leave the tool group" },
    ],
  },
};

if (import.meta.main) await runPart(spec);
