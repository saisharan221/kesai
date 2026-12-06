/**
 * Drives a render of the part into each captured state, using only the adapter. These are the
 * same recipes the capture used on the original (see each state's note in site.json):
 *
 *   default   opened from the trigger
 *   selected  Arrow Down ×3
 *   hover     pointer over the 4th row (a dialog: its first link or button)
 *   focus     Tab from the search field until a row has keyboard focus (a dialog: Tab once)
 *   open      the first collapsed section's toggle (aria-expanded="false") clicked
 *   filled    the capture's query typed into the search field
 */
import type { Page } from "playwright";
import type { OriginalState } from "./data.ts";
import { type Adapter, ensureClosed, openPart } from "./suite.ts";

export const FREEZE_CSS =
  "*,*::before,*::after{animation-play-state:paused!important;transition:none!important;caret-color:transparent!important;scroll-behavior:auto!important}";

/** The query the capture typed, from the state's note (`Typed "compan": …`). */
export function queryOf(note: string | undefined): string {
  return /typed\s+"([^"]+)"/i.exec(note ?? "")?.[1] ?? "a";
}

async function open(page: Page, a: Adapter, phone: boolean): Promise<void> {
  if (!phone) {
    await openPart(page, a);
    return;
  }
  // No keyboard shortcut on a phone: tap the trigger.
  if (a.ready) await page.locator(a.ready).first().waitFor({ timeout: 30_000 });
  await ensureClosed(page, a);
  await page
    .locator(a.phoneTrigger ?? a.trigger)
    .first()
    .click();
  await page.locator(a.part).first().waitFor({ state: "visible", timeout: 10_000 });
  await page.waitForTimeout(500);
}

/** Put the part in `state`. Returns why it couldn't, or null when it is there. */
export async function driveState(
  page: Page,
  a: Adapter,
  state: OriginalState,
): Promise<string | null> {
  const phone = state.variant === "phone";
  if (phone && a.phonePart) a = { ...a, part: a.phonePart };
  await open(page, a, phone);
  const part = page.locator(a.part).first();
  switch (state.state) {
    case "default":
      break;
    case "selected":
      for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowDown");
      break;
    case "hover": {
      // A list part: the 4th row, as captured. A dialog (no rows): its first link or button.
      const rows = part.locator(a.item);
      const row = (await rows.count()) ? rows.nth(3) : part.locator("a[href], button").first();
      if (!(await row.count())) return "the part has nothing to hover";
      await row.hover();
      break;
    }
    case "focus": {
      if (!(await part.locator(a.item).count())) {
        // No rows (a dialog): Tab once from where opening put focus, as captured.
        await page.keyboard.press("Tab");
        await page.mouse.move(2, 2);
        break;
      }
      let onRow = false;
      for (let i = 0; i < 6 && !onRow; i++) {
        await page.keyboard.press("Tab");
        onRow = await page.evaluate(
          ({ p, item }) => !!document.activeElement?.closest(`${p} ${item}`),
          { p: a.part, item: a.item },
        );
      }
      if (!onRow) return "Tab from the search field never put keyboard focus on a row";
      await page.mouse.move(2, 2);
      break;
    }
    case "open": {
      const toggle = part.locator(a.expand).first();
      if (!(await toggle.count())) return "the part has no collapsible section (no expand toggle)";
      await toggle.click();
      break;
    }
    case "filled":
      await page.locator(a.input).first().fill(queryOf(state.note));
      break;
    default:
      return `no recipe for the "${state.state}" state`;
  }
  await page.addStyleTag({ content: FREEZE_CSS });
  await page.waitForTimeout(600);
  return null;
}

/** Apply a theme on top of the context's colour scheme: shadcn kits follow `.dark` on <html>. */
export async function applyTheme(page: Page, variant: OriginalState["variant"]): Promise<void> {
  const dark = variant === "dark";
  await page.evaluate((d) => {
    document.documentElement.classList.toggle("dark", d);
    document.documentElement.style.colorScheme = d ? "dark" : "light";
  }, dark);
}
