/**
 * A part that opens from a button on the work items page into a popup (a menu, a filter list, a
 * date picker). The caller gives the selectors; this builds the part spec around popupChecks.
 */
import type { Page } from "playwright";
import type { PartSpec } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";
import { pause, popupChecks, prepare, READY, ROUTE, restoreRow } from "./common.ts";

type Opts = {
  part: string;
  screen?: string;
  trigger: string;
  popup: string;
  item: string;
  highlighted?: string;
  input?: string;
  states: PartSpec["states"];
  notApplicable: PartSpec["notApplicable"];
  source: PartSpec["source"];
  anatomy: PartSpec["anatomy"];
  flowNote: string;
  flowSteps?: NonNullable<PartSpec["flow"]>["steps"];
  skip?: string[];
  pad?: number;
  /** Runs before opening (after the page is ready), e.g. hover the row to show its button. */
  before?: (page: Page) => Promise<void>;
};

export function popupPart(o: Opts): PartSpec {
  const open = async (page: Page, variant?: Parameters<typeof prepare>[1]) => {
    await prepare(page, variant);
    await o.before?.(page);
    await page.locator(o.trigger).first().click();
    await page.locator(o.popup).first().waitFor({ state: "visible" });
    await pause(page, 700);
    await page.mouse.move(2, 2);
  };
  return {
    site: "plane",
    screen: o.screen ?? "work-items",
    part: o.part,
    lock: LOCK,
    checkout: CHECKOUT,
    route: ROUTE,
    ready: READY,
    open,
    pad: o.pad ?? 12,
    selector: () => o.popup,
    states: o.states,
    notApplicable: o.notApplicable,
    keyboard: popupChecks({
      focusTrigger: async (page) => {
        await restoreRow();
        await page.reload();
        await page.locator(READY).first().waitFor({ timeout: 30_000 });
        await pause(page, 400);
        await prepare(page);
        await o.before?.(page);
        await page.locator(o.trigger).first().focus();
      },
      trigger: o.trigger,
      popup: o.popup,
      item: o.item,
      highlighted: o.highlighted ?? "[data-highlighted]",
      input: o.input,
      afterEnter: restoreRow,
      skip: o.skip,
    }),
    source: o.source,
    anatomy: o.anatomy,
    flow: {
      name: "open-arrow-escape",
      frameSelector: o.popup,
      framePad: 24,
      steps: o.flowSteps ?? [
        {
          key: "Enter",
          note: o.flowNote,
          run: async (page) => {
            await o.before?.(page);
            await page.locator(o.trigger).first().focus();
            await page.keyboard.press("Enter");
          },
          settleMs: 700,
        },
        { key: "ArrowDown", note: "Next row" },
        { key: "ArrowDown", note: "Next row" },
        { key: "Escape", note: "Close; focus back on the button", settleMs: 600 },
      ],
    },
  };
}
