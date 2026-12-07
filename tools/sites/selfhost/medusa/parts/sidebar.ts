/**
 * The admin's sidebar: the store switcher, Search (⌘K), the main destinations with the current
 * section's pages nested under it, Settings, and the account menu at the foot.
 *
 *   cd tools/sites && bun run selfhost/medusa/parts/sidebar.ts
 *
 * Needs the local instance (../up.sh). A standing part: on the page from load, nothing opens it.
 * The checks are @kesai/verify's own (sidebar.ts, and the toolbar module's standing focus-visible).
 */
import type { Adapter } from "../../../../verify/src/suite.ts";
import { type PartSpec, runPart } from "../../../src/partrun.ts";
import { CHECKOUT, LOCK } from "../lock.ts";
import { suiteCheck } from "./common.ts";

const SIDEBAR = "aside:has(nav)";
const SRC = "packages/admin/dashboard/src/components/layout/main-layout/main-layout.tsx";

const ADAPTER: Adapter = {
  part: SIDEBAR,
  trigger: "[data-kesai-none]",
  openKey: "",
  input: "[data-kesai-none]",
  item: "a[href]",
  highlighted: '[aria-current="page"]',
  expand: "[data-kesai-none]",
  ready: `${SIDEBAR} nav a[href]`,
};

const spec: PartSpec = {
  site: "medusa",
  screen: "products",
  part: "sidebar",
  lock: LOCK,
  checkout: CHECKOUT,
  route: "/products",
  ready: ADAPTER.ready as string,
  open: async () => {},
  pad: 0,
  selector: () => SIDEBAR,
  states: [
    {
      state: "default",
      variants: ["light", "dark"],
      note: "On Products: its pages (Collections, Categories, Options) open beneath it",
    },
    {
      state: "focus",
      variants: ["light", "dark"],
      note: "Tab from the page start, past the store menu and Search, to the first link, Orders",
      drive: async (page) => {
        for (let i = 0; i < 10; i++) {
          await page.keyboard.press("Tab");
          const onLink = await page.evaluate(
            (s) => !!document.activeElement?.closest(`${s} a[href]`),
            SIDEBAR,
          );
          if (onLink) break;
        }
        await page.mouse.move(900, 2);
      },
    },
  ],
  notApplicable: {
    hover: "not captured: a row darkens a step under the pointer",
    selected: "the current page is the default state",
    open: "not applicable: the nested pages open with their section's route, not on a toggle",
    filled: "not applicable",
    loading: "not applicable",
    empty: "not applicable",
    error: "not applicable",
    disabled: "not applicable",
  },
  keyboard: [
    {
      id: "sidebar-named",
      check: "The sidebar is a navigation landmark, named when there are several",
    },
    { id: "sidebar-current-exposed", check: "The current page's link is marked aria-current" },
    { id: "links-reachable", check: "Tab reaches every link" },
    { id: "focus-visible", check: "Every Tab stop shows a focus indicator" },
  ].map((k) => ({ ...k, run: suiteCheck(k.id, ADAPTER) })),
  source: {
    path: SRC,
    component: "MainSidebar",
    line: /^const MainSidebar = /,
    tagged: `${SIDEBAR} [data-kesai-src^="${SRC}"]`,
  },
  anatomy: [
    { element: "sidebar", selector: SIDEBAR },
    { element: "store-menu", selector: `${SIDEBAR} button >> nth=0` },
    { element: "search", selector: `${SIDEBAR} button[data-kesai-component="Searchbar"]` },
    { element: "current-item", selector: `${SIDEBAR} a[aria-current="page"] >> nth=0` },
    { element: "item", selector: `${SIDEBAR} nav a[href] >> nth=0`, trigger: "focus" },
    { element: "nested-item", selector: `${SIDEBAR} a[href$="/collections"]` },
    { element: "account-menu", selector: `${SIDEBAR} button >> nth=-1` },
  ],
  flow: {
    name: "tab-through",
    frameSelector: SIDEBAR,
    framePad: 0,
    steps: [
      { key: "Tab", note: "The store menu" },
      { key: "Tab", note: "Search" },
      { key: "Tab", note: "Orders" },
      { key: "Tab", note: "Products, the current page" },
      { key: "Tab", note: "Collections, nested under it" },
    ],
  },
};

if (import.meta.main) await runPart(spec);
