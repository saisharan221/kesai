/**
 * The order's summary card: each line item (thumbnail, title, SKU, variant; unit price × quantity;
 * total), then the cost breakdown (Item Subtotal, Shipping Subtotal with its methods folded under
 * it, Tax Total, Order Total), discounts, and what was paid.
 *
 *   cd tools/sites && bun run selfhost/medusa/parts/order-summary.ts
 *
 * Needs the local instance (../up.sh). Order #1: three lines, standard delivery, paid.
 */
import type { Page } from "playwright";
import { type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";
import { orderId, pause } from "./common.ts";

const SRC =
  "packages/admin/dashboard/src/routes/orders/order-detail/components/order-summary-section/order-summary-section.tsx";
const CARD = `[data-kesai-src="${SRC}:222"]`;
const SHIPPING = `${CARD} span:text-is("Shipping Subtotal")`;

/** The shipping toggle: the element carrying the click handler (the label's wrapper). */
const toggle = (page: Page) => page.locator(SHIPPING).locator("xpath=..");

const methodRows = (page: Page) => page.locator(`${CARD} .pl-5`).count();

const spec: PartSpec = {
  site: "medusa",
  screen: "order",
  part: "order-summary",
  lock: LOCK,
  checkout: CHECKOUT,
  route: `/orders/${orderId()}`,
  ready: SHIPPING,
  open: async () => {},
  pad: 8,
  selector: () => CARD,
  states: [
    {
      state: "default",
      variants: ["light", "dark", "phone"],
      note: "Order #1: three lines, then the costs with shipping folded",
    },
    {
      state: "open",
      variants: ["light", "dark"],
      note: "Shipping Subtotal clicked: its method, Standard delivery, opens beneath it",
      drive: async (page) => {
        await toggle(page).click();
        await page.mouse.move(2, 2);
      },
    },
  ],
  notApplicable: {
    hover: "not captured: nothing in the card changes under the pointer",
    focus: "not reachable: the card's one control, the shipping toggle, isn't focusable",
    selected: "not applicable",
    filled: "not applicable",
    loading: "not captured: the order arrives before the card paints",
    empty: "not applicable: an order has at least one line",
    error: "not applicable",
    disabled: "not applicable",
  },
  keyboard: [
    {
      id: "toggle-focusable",
      check: "The shipping breakdown's toggle is a tab stop",
      run: async (page) => {
        const o = await toggle(page).evaluate((el) => ({
          tag: el.tagName.toLowerCase(),
          role: el.getAttribute("role"),
          tabIndex: (el as HTMLElement).tabIndex,
        }));
        return {
          pass: o.tabIndex >= 0,
          note: `the toggle is a ${o.tag} with a click handler and no tabindex or role: the keyboard can't reach it`,
          observed: o,
        };
      },
    },
    {
      id: "toggle-with-keyboard",
      check: "Enter or Space opens the shipping breakdown",
      run: async (page) => {
        const before = await methodRows(page);
        await toggle(page)
          .focus()
          .catch(() => {});
        await page.keyboard.press("Enter");
        await page.keyboard.press("Space");
        await pause(page, 300);
        const after = await methodRows(page);
        return {
          pass: after > before,
          note: "neither Enter nor Space opened it",
          observed: { before, after },
        };
      },
    },
    {
      id: "toggle-state-exposed",
      check: "The toggle says whether the breakdown is open",
      run: async (page) => {
        const expanded = await toggle(page).getAttribute("aria-expanded");
        return {
          pass: expanded !== null,
          note: "no aria-expanded: only the arrow's rotation shows it",
          observed: { expanded },
        };
      },
    },
    {
      id: "lines-structured",
      check: "Line items are exposed as a list or table",
      run: async (page) => {
        const o = await page.evaluate(
          (s) => ({
            tables: document.querySelectorAll(`${s} table, ${s} [role="table"]`).length,
            lists: document.querySelectorAll(`${s} ul, ${s} ol, ${s} [role="list"]`).length,
          }),
          CARD,
        );
        return {
          pass: o.tables + o.lists > 0,
          note: "lines and totals are divs in a grid: no table or list semantics tie a price to its line",
          observed: o,
        };
      },
    },
  ],
  source: {
    path: SRC,
    component: "OrderSummarySection",
    line: /^export const OrderSummarySection = /,
    tagged: `${CARD}, ${CARD} [data-kesai-src^="${SRC}"]`,
  },
  anatomy: [
    { element: "card", selector: CARD },
    { element: "heading", selector: `${CARD} h2 >> nth=0` },
    { element: "line-item", selector: `${CARD} [data-kesai-component="Item"] >> nth=0` },
    {
      element: "thumbnail",
      selector: `${CARD} img, ${CARD} [data-kesai-component="Thumbnail"] >> nth=0`,
    },
    { element: "shipping-toggle", selector: SHIPPING, trigger: "open" },
    { element: "cost-row", selector: `${CARD} [data-kesai-component="Cost"] >> nth=0` },
  ],
  flow: {
    name: "tab-past",
    frameSelector: CARD,
    framePad: 12,
    steps: [
      {
        key: "Tab",
        note: "From the header's menu, Tab skips the whole card",
        run: async (page) => {
          await page.locator(`${CARD} button`).first().focus();
          await page.keyboard.press("Tab");
        },
        settleMs: 300,
      },
    ],
  },
};

if (import.meta.main) await runPart(spec);
