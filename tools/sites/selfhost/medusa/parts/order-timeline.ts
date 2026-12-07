/**
 * The order's activity: events newest first, each a dot on a connector with a title, its detail
 * and a relative time (the full date in a tooltip). With more than three events the middle ones
 * fold under "Show N more activities".
 *
 *   cd tools/sites && bun run selfhost/medusa/parts/order-timeline.ts
 *
 * Needs the local instance (../up.sh). Order #1 has six events (placed, paid, fulfilled,
 * shipped, delivered and the payment's capture), so three fold.
 */
import type { Page } from "playwright";
import { type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";
import { orderId, pause, ring, where } from "./common.ts";

const SRC =
  "packages/admin/dashboard/src/routes/orders/order-detail/components/order-activity-section/order-timeline.tsx";
const TIMELINE = `[data-kesai-src="${SRC}:95"]`;
const MORE = `${TIMELINE} button:has-text("more activit")`;

/** Rows: each event's grid (dot column, then the text). */
const rowCount = (page: Page) => page.locator(`${TIMELINE} .grid:visible`).count();

/** Keyboard focus on "Show N more activities": focus the control before it, then Tab. */
async function focusMore(page: Page) {
  await page.locator(MORE).focus();
  await page.keyboard.press("Shift+Tab");
  await page.keyboard.press("Tab");
  await pause(page, 200);
}

const spec: PartSpec = {
  site: "medusa",
  screen: "order",
  part: "order-timeline",
  lock: LOCK,
  checkout: CHECKOUT,
  route: `/orders/${orderId()}`,
  ready: MORE,
  open: async (page) => {
    await page.locator(TIMELINE).scrollIntoViewIfNeeded();
  },
  pad: 8,
  selector: () => TIMELINE,
  states: [
    {
      state: "default",
      variants: ["light", "dark", "phone"],
      note: "Order #1's six events: the latest two, three folded, and Order placed",
    },
    {
      state: "hover",
      variants: ["light", "dark"],
      note: 'Pointer over the first relative time, "about 1 hour ago": the full date shows in a tooltip',
      drive: async (page) => {
        await page.locator(`${TIMELINE} [data-state] p, ${TIMELINE} [data-state]`).first().hover();
        await pause(page, 900);
      },
    },
    {
      state: "focus",
      variants: ["light", "dark"],
      note: 'Keyboard focus on "Show 3 more activities"',
      drive: async (page) => {
        await focusMore(page);
        await page.mouse.move(2, 2);
      },
    },
    {
      state: "open",
      variants: ["light", "dark"],
      note: 'Enter on "Show 3 more activities": every event, and the control is gone',
      drive: async (page) => {
        await focusMore(page);
        await page.keyboard.press("Enter");
        await page.mouse.move(2, 2);
      },
    },
  ],
  notApplicable: {
    selected: "not applicable: events are read, not chosen",
    filled: "not applicable",
    loading: "not captured: the order and its changes arrive before the section paints",
    empty: "not applicable: every order has at least Order placed",
    error: "not applicable",
    disabled: "not applicable",
  },
  keyboard: [
    {
      id: "expand-with-keyboard",
      check: "Enter on Show more reveals the folded events",
      run: async (page) => {
        const before = await rowCount(page);
        await focusMore(page);
        await page.keyboard.press("Enter");
        await pause(page, 500);
        const after = await rowCount(page);
        return {
          pass: after > before,
          note: `rows ${before} → ${after}`,
          observed: { before, after },
        };
      },
    },
    {
      id: "expand-keeps-focus",
      check: "After expanding, focus stays in the timeline",
      run: async (page) => {
        await focusMore(page);
        await page.keyboard.press("Enter");
        await pause(page, 500);
        const inside = await page.evaluate(
          (s) => !!document.querySelector(s)?.contains(document.activeElement),
          TIMELINE,
        );
        return {
          pass: inside,
          note: `focus went to ${await where(page)}: Show more removes itself when it opens, taking focus with it`,
          observed: { focused: await where(page) },
        };
      },
    },
    {
      id: "events-are-a-list",
      check: "The events are exposed as a list",
      run: async (page) => {
        const o = await page.evaluate((s) => {
          const root = document.querySelector(s);
          const list = root?.matches('ol, ul, [role="list"]')
            ? root
            : root?.querySelector('ol, ul, [role="list"]');
          return {
            list: list?.tagName.toLowerCase() ?? null,
            items: list?.querySelectorAll(':scope > li, :scope > [role="listitem"]').length ?? 0,
          };
        }, TIMELINE);
        return {
          pass: !!o.list && o.items > 0,
          note: "the events are plain divs: a screen reader hears one run of text, not a list of six",
          observed: o,
        };
      },
    },
    {
      id: "full-time-reachable",
      check: "Each event's full date is available without a pointer",
      run: async (page) => {
        const o = await page.evaluate((s) => {
          const t = document.querySelector(`${s} [data-state]`) as HTMLElement | null;
          if (!t) return { found: false, focusable: false, exposed: false };
          const time = t.closest("time") ?? t.querySelector("time");
          return {
            found: true,
            text: t.textContent?.trim(),
            focusable: t.tabIndex >= 0,
            exposed: !!(
              t.getAttribute("aria-label") ||
              t.getAttribute("title") ||
              time?.getAttribute("datetime")
            ),
          };
        }, TIMELINE);
        return {
          pass: o.focusable || o.exposed,
          note: `"${"text" in o ? o.text : ""}" shows its full date only in a tooltip on pointer hover; the text isn't focusable and carries no datetime or label`,
          observed: o,
        };
      },
    },
    {
      id: "focus-visible",
      check: "Show more shows a focus indicator",
      run: async (page) => {
        await focusMore(page);
        const shown = await ring(page);
        return {
          pass: shown,
          note: "Show more gains no outline or box-shadow on focus",
          observed: { ring: shown },
        };
      },
    },
  ],
  source: {
    path: SRC,
    component: "OrderTimeline",
    line: /^export const OrderTimeline = /,
    tagged: `${TIMELINE}, ${TIMELINE} [data-kesai-src^="${SRC}"]`,
  },
  anatomy: [
    { element: "timeline", selector: TIMELINE },
    { element: "event", selector: `${TIMELINE} > .grid >> nth=0` },
    { element: "dot", selector: `${TIMELINE} .rounded-full >> nth=0` },
    { element: "connector", selector: `${TIMELINE} .w-px >> nth=0` },
    { element: "time", selector: `${TIMELINE} [data-state] >> nth=0`, trigger: "hover" },
    { element: "show-more", selector: MORE, trigger: "focus" },
  ],
  flow: {
    name: "expand",
    frameSelector: TIMELINE,
    framePad: 12,
    steps: [
      {
        key: "Tab",
        note: "Keyboard focus on Show 3 more activities",
        run: focusMore,
        settleMs: 300,
      },
      {
        key: "Enter",
        note: "Enter: the three folded events open; the control is gone",
        settleMs: 600,
      },
      { key: "Tab", note: "Tab starts again from the top of the page", settleMs: 300 },
    ],
  },
};

if (import.meta.main) await runPart(spec);
