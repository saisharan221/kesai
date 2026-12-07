/**
 * The property pills on a work item row (ORB-17) share one shape: a pill that opens a popup list,
 * with or without a search field. This builds the part spec for one of them.
 */
import type { Page } from "playwright";
import type { PartSpec } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";
import { pause, pill, popupChecks, prepare, READY, ROUTE, restoreRow } from "./common.ts";

type Opts = {
  part: string;
  /** The start of the pill's aria-label ("State", "Priority", …). */
  name: string;
  /** The popup's aria-label. */
  popupLabel: string;
  search: boolean;
  states: PartSpec["states"];
  notApplicable: PartSpec["notApplicable"];
  source: { path: string; component: string; line: RegExp; tagLine: number };
  flowNote: string;
};

export function selectPart(
  o: Opts,
): PartSpec & { sel: { trigger: string; popup: string; input: string; option: string } } {
  const TRIGGER = pill(o.name);
  const POPUP = `[role="dialog"][aria-label="${o.popupLabel}"]`;
  const INPUT = `${POPUP} input[role="combobox"]`;
  const OPTION = `${POPUP} [role="option"]`;
  const open = async (page: Page, variant?: Parameters<typeof prepare>[1]) => {
    await prepare(page, variant);
    await page.locator(TRIGGER).click();
    await page.locator(POPUP).waitFor({ state: "visible" });
    await pause(page, 600);
    await page.mouse.move(2, 2);
  };
  return {
    sel: { trigger: TRIGGER, popup: POPUP, input: INPUT, option: OPTION },
    site: "plane",
    screen: "work-items",
    part: o.part,
    lock: LOCK,
    checkout: CHECKOUT,
    route: ROUTE,
    ready: READY,
    open,
    pad: 12,
    selector: () => POPUP,
    states: o.states,
    notApplicable: o.notApplicable,
    keyboard: popupChecks({
      focusTrigger: async (page) => {
        // Earlier states and checks may have changed ORB-17: put the seed back and reload.
        await restoreRow();
        await page.reload();
        await page.locator(READY).first().waitFor({ timeout: 30_000 });
        await pause(page, 400);
        await prepare(page);
        await page.locator(TRIGGER).focus();
      },
      trigger: TRIGGER,
      popup: POPUP,
      item: OPTION,
      highlighted: '[role="option"][data-highlighted]',
      input: o.search ? INPUT : undefined,
      afterEnter: restoreRow,
    }),
    source: {
      path: o.source.path,
      component: o.source.component,
      line: o.source.line,
      tagged: `${TRIGGER} [data-kesai-src="${o.source.path}:${o.source.tagLine}"]`,
    },
    anatomy: [
      { element: "popover", selector: POPUP, trigger: "open" },
      ...(o.search ? [{ element: "search", selector: INPUT, trigger: "focus" as const }] : []),
      { element: "list", selector: `${POPUP} [role="listbox"]` },
      { element: "option", selector: OPTION, trigger: "hover" },
      { element: "option-icon", selector: `${OPTION} svg >> nth=0` },
      {
        element: "option-selected",
        selector: `${POPUP} [role="option"][aria-selected="true"]`,
        trigger: "select",
      },
    ],
    flow: {
      name: "open-arrow-escape",
      frameSelector: POPUP,
      framePad: 24,
      steps: [
        {
          key: "Enter",
          note: o.flowNote,
          run: async (page) => {
            await page.locator(TRIGGER).focus();
            await page.keyboard.press("Enter");
          },
          settleMs: 700,
        },
        { key: "ArrowDown", note: "First row highlighted" },
        { key: "ArrowDown", note: "Next row" },
        { key: "Escape", note: "Close; focus back on the pill", settleMs: 600 },
      ],
    },
  };
}
