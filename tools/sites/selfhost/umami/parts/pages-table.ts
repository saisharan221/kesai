/**
 * Umami's Pages panel (overview → Pages: Path / URL / Entry page / Exit page), taken all the way.
 *
 *   cd tools/sites && bun run selfhost/umami/parts/pages-table.ts
 *
 * Needs the local instance (../up.sh). See src/partrun.ts for what is written. The rows are the
 * seed's fictional paths on docs.tidepool.example.
 */
import type { Page } from "playwright";
import { activeInfo, type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";
import { WEBSITE } from "../session.ts";

const H2 = '[data-kesai-src="src/app/(main)/websites/[websiteId]/WebsitePanels.tsx:25"]';
const PANEL = `[data-kesai-src^="src/components/common/Panel.tsx"]:has(> ${H2})`;
const TABS = `${PANEL} [role="tab"]`;
const LIST = `${PANEL} [data-kesai-src="src/components/metrics/ListTable.tsx:72"]`;
const ROW = `${PANEL} [data-kesai-src="src/components/metrics/ListTable.tsx:130"]`;
const HEADER = `${PANEL} [data-kesai-src="src/components/metrics/ListTable.tsx:79"]`;
const MORE = `${PANEL} a[data-kesai-src="src/components/common/LinkButton.tsx:38"]`;

const show = async (page: Page) => {
  await page.locator(PANEL).scrollIntoViewIfNeeded();
  await page.locator(ROW).first().waitFor({ state: "visible", timeout: 15_000 });
  await page.waitForTimeout(800);
};

// biome-ignore lint/performance/useDomNodeTextContent: the rendered text, as a reader sees it
const selectedTab = (page: Page) => page.locator(`${TABS}[aria-selected="true"]`).innerText();

const ring = (page: Page) =>
  page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    if (!el || el === document.body) return false;
    const cs = getComputedStyle(el);
    return (cs.outlineStyle !== "none" && cs.outlineWidth !== "0px") || cs.boxShadow !== "none";
  });

const spec: PartSpec = {
  site: "umami",
  screen: "overview",
  part: "pages-table",
  lock: LOCK,
  checkout: CHECKOUT,
  // The overview screen's viewport: the panel sits unscrolled, so its box fits the screen image.
  viewport: { width: 1440, height: 1700 },
  route: `/websites/${WEBSITE}`,
  ready: H2,
  open: show,
  pad: 8,
  selector: () => PANEL,
  roleSelector: LIST,
  axeSelector: PANEL,
  states: [
    {
      state: "default",
      variants: ["light", "dark", "phone"],
      note: "Path tab: seven paths ranked by visitors, each with its share",
    },
    {
      state: "hover",
      variants: ["light", "dark"],
      note: "Pointer over the second row: the row gets a sunken background",
      drive: async (page) => {
        await page.locator(ROW).nth(1).hover();
      },
    },
    {
      state: "focus",
      variants: ["light", "dark"],
      note: "Keyboard focus on the Path tab, then Arrow Right to URL (not yet active)",
      drive: async (page) => {
        await page.locator(TABS).first().focus();
        await page.keyboard.press("ArrowRight");
      },
    },
    {
      state: "selected",
      variants: ["light", "dark"],
      note: "Entry page tab chosen: the column header and rows change",
      drive: async (page) => {
        await page.locator(TABS).nth(2).click();
        await page.locator(HEADER).first().waitFor();
        await page.waitForTimeout(1200);
        await page.mouse.move(2, 2);
      },
    },
    {
      state: "loading",
      variants: ["light", "dark"],
      note: "Exit page tab chosen with the metrics request held back: the panel's spinner",
      drive: async (page) => {
        await page.route("**/api/websites/*/metrics**", () => {
          // Held, never answered: the capture shows the loading panel.
        });
        await page.locator(TABS).nth(3).click();
        await page.waitForTimeout(700);
        await page.mouse.move(2, 2);
      },
    },
  ],
  notApplicable: {
    open: "not applicable: the panel is always shown",
    filled: "not applicable: there is no input",
    empty:
      "not captured: the seed has visits on every tab; a website with none shows the shared Empty component",
    error: "not captured: it would need a failing server",
    disabled: "not applicable: nothing in the panel is ever disabled",
  },
  keyboard: [
    {
      id: "tabs-exposed",
      check: "The tabs are a tablist with the current tab selected and its panel labelled",
      run: async (page) => {
        await show(page);
        const info = await page.locator(PANEL).evaluate((p) => {
          const list = p.querySelector('[role="tablist"]');
          const tabs = [...p.querySelectorAll('[role="tab"]')];
          const sel = tabs.find((t) => t.getAttribute("aria-selected") === "true");
          const panel = p.querySelector('[role="tabpanel"]');
          return {
            tablist: !!list,
            tabs: tabs.length,
            selected: sel?.textContent ?? null,
            controls: sel?.getAttribute("aria-controls") === panel?.id,
            labelledby: panel?.getAttribute("aria-labelledby") === sel?.id,
          };
        });
        return {
          pass:
            info.tablist && info.tabs === 4 && !!info.selected && info.controls && info.labelledby,
          note: `tablist ${info.tablist}, ${info.tabs} tabs, selected ${info.selected}, panel linked ${info.controls && info.labelledby}`,
          observed: info,
        };
      },
    },
    {
      id: "tab-arrows",
      check: "Arrow Right and Left move between tabs, wrapping at the ends",
      run: async (page) => {
        await show(page);
        await page.locator(TABS).first().focus();
        await page.keyboard.press("ArrowRight");
        const right = await activeInfo(page);
        await page.keyboard.press("ArrowLeft");
        await page.keyboard.press("ArrowLeft");
        const wrapped = await activeInfo(page);
        return {
          pass: right.name === "URL" && wrapped.name === "Exit page",
          note: `Arrow Right → "${right.name}"; Arrow Left twice → "${wrapped.name}"`,
          observed: { right, wrapped },
        };
      },
    },
    {
      id: "tab-enter-activates",
      check: "Enter on a focused tab shows its table",
      run: async (page) => {
        await show(page);
        await page.locator(TABS).first().focus();
        await page.keyboard.press("ArrowRight");
        const before = await selectedTab(page);
        await page.keyboard.press("Enter");
        await page.waitForTimeout(1200);
        const after = await selectedTab(page);
        // biome-ignore lint/performance/useDomNodeTextContent: the rendered text, as a reader sees it
        const header = await page.locator(HEADER).first().innerText();
        return {
          pass: before === "Path" && after === "URL" && header === "URL",
          note: `selected "${before}" → "${after}", column header "${header}"`,
          observed: { before, after, header, activation: "manual: arrows move focus only" },
        };
      },
    },
    {
      id: "rows-are-a-table",
      check: "The ranked rows expose table semantics (rows, cells, column headers)",
      run: async (page) => {
        await show(page);
        const roles = await page.locator(LIST).evaluate((el) => {
          const found = new Set<string>();
          for (const n of el.querySelectorAll("[role]")) found.add(n.getAttribute("role") ?? "");
          for (const n of el.querySelectorAll("table, tr, td, th, ul, ol, li"))
            found.add(n.tagName.toLowerCase());
          return [...found];
        });
        const tree = await page.locator(LIST).ariaSnapshot();
        const pass = roles.some((r) => ["table", "grid", "row", "list", "listitem"].includes(r));
        return {
          pass,
          note: "the rows are plain divs (zen Grid): a screen reader hears a link, then a bare count and percentage, with no row or column header to say they are visitors",
          observed: { roles, tree: tree.slice(0, 600) },
        };
      },
    },
    {
      id: "row-links-reachable",
      check: "Tab reaches each row's filter link",
      run: async (page) => {
        await show(page);
        await page.locator(TABS).first().focus();
        const seen: string[] = [];
        for (let i = 0; i < 4; i++) {
          await page.keyboard.press("Tab");
          await page.waitForTimeout(120);
          const a = await activeInfo(page);
          seen.push(`${a.tag} "${a.name.slice(0, 20)}"`);
        }
        const links = seen.filter((s) => s.startsWith("a ") && !s.includes("More")).length;
        return {
          pass: links >= 2,
          note: `Tab from the Path tab went ${seen.join(" → ")}`,
          observed: { seen },
        };
      },
    },
    {
      id: "row-link-purpose",
      check: "A row's link says what it does (filter the dashboard by that page)",
      run: async (page) => {
        await show(page);
        const link = await page
          .locator(`${ROW} a`)
          .first()
          .evaluate((a) => ({
            text: a.textContent,
            label: a.getAttribute("aria-label"),
            title: a.getAttribute("title") ?? a.parentElement?.getAttribute("title") ?? null,
            href: a.getAttribute("href"),
          }));
        const pass = /filter/i.test(`${link.label ?? ""} ${link.title ?? ""}`);
        return {
          pass,
          note: `the link is named only "${link.text}"; it filters the whole dashboard to that path (${link.href?.replace(/^.*\?/, "?")}), which nothing tells a screen reader`,
          observed: link,
        };
      },
    },
    {
      id: "more-activates",
      check: "Enter and Space on More open the full list",
      run: async (page) => {
        await show(page);
        await page.locator(MORE).focus();
        const role = await page.locator(MORE).getAttribute("role");
        await page.keyboard.press("Space");
        await page.waitForTimeout(1200);
        const url = new URL(page.url()).search;
        return {
          pass: url.includes("view="),
          note: `Space on More (an <a role="${role}">) left the URL at "${url}"`,
          observed: { role, url },
        };
      },
    },
    {
      id: "focus-visible",
      check: "Tabs, row links and More show a visible focus ring",
      run: async (page) => {
        await show(page);
        await page.locator(TABS).first().focus();
        await page.keyboard.press("ArrowRight");
        const tab = await ring(page);
        await page.keyboard.press("ArrowLeft");
        await page.keyboard.press("Tab");
        await page.keyboard.press("Tab");
        const a = await activeInfo(page);
        const link = await ring(page);
        await page.locator(MORE).focus();
        await page.keyboard.press("Shift+Tab");
        await page.keyboard.press("Tab");
        const more = await ring(page);
        return {
          pass: tab && link && more,
          note: `ring on a tab ${tab}, a row link ("${a.name.slice(0, 20)}") ${link}, More ${more}`,
          observed: { tab, link, linkOn: a, more },
        };
      },
    },
  ],
  source: {
    path: "src/components/metrics/ListTable.tsx",
    component: "ListTable",
    line: /^export function ListTable\(/,
    tagged: LIST,
  },
  anatomy: [
    { element: "panel", selector: PANEL },
    { element: "heading", selector: H2 },
    { element: "tablist", selector: `${PANEL} [role="tablist"]` },
    { element: "tab-active", selector: `${TABS}[aria-selected="true"]`, trigger: "select" },
    { element: "tab", selector: `${TABS}[aria-selected="false"]`, trigger: "hover" },
    { element: "table", selector: LIST },
    {
      element: "header-row",
      selector: `${PANEL} [data-kesai-src="src/components/metrics/ListTable.tsx:73"]`,
    },
    { element: "header-label", selector: HEADER },
    {
      element: "rows",
      selector: `${PANEL} [data-kesai-src="src/components/metrics/ListTable.tsx:84"]`,
    },
    { element: "row", selector: ROW, trigger: "hover" },
    { element: "row-link", selector: `${ROW} a` },
    {
      element: "count",
      selector: `${PANEL} [data-kesai-src="src/components/metrics/ListTable.tsx:149"]`,
    },
    {
      element: "share",
      selector: `${PANEL} [data-kesai-src="src/components/metrics/ListTable.tsx:156"]`,
    },
    { element: "more", selector: MORE, trigger: "hover" },
  ],
  flow: {
    name: "tabs-then-rows",
    frameSelector: PANEL,
    framePad: 16,
    steps: [
      {
        key: "Tab",
        note: "Focus the Path tab",
        run: async (page) => {
          await show(page);
          await page.locator(TABS).first().focus();
        },
        settleMs: 400,
      },
      { key: "ArrowRight", note: "URL tab focused, not yet shown" },
      { key: "Enter", note: "Show URL", settleMs: 1200 },
      { key: "ArrowLeft", note: "Back to Path" },
      { key: "Enter", note: "Show Path", settleMs: 1200 },
      { key: "Tab", note: "Into the panel" },
      { key: "Tab", note: "First row: only its path is read" },
      { key: "Tab", note: "Second row" },
    ],
  },
};

if (import.meta.main) await runPart(spec);
