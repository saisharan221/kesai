// Proof app entry: one page per installed kit, chosen with ?part=<site>/<part>.
// Theme: ?theme=dark|light, else the system preference; it sets `.dark` on <html>.
// ?state=<state>: the captured state to show (states.ts). ?embed: no demo chrome, for the web
// page's live "See it" frame. The page is marked data-kesai-reproduction: everything on it is the
// kit reproducing another product's look, so the design check leaves its styles alone.
import { type JSX, useEffect, useState } from "react";
import ExcalidrawColourPickerDemo from "./demos/excalidraw-colour-picker";
import ExcalidrawHelpDialogDemo from "./demos/excalidraw-help-dialog";
import ExcalidrawToolbarDemo from "./demos/excalidraw-toolbar";
import TwentyCommandMenuDemo from "./demos/twenty-command-menu";
import TwentyCommandMenuBare from "./demos/twenty-command-menu-bare";
import TwentyFilterMenuDemo from "./demos/twenty-filter-menu";
import TwentyKanbanBoardDemo from "./demos/twenty-kanban-board";
import TwentyNavigationDrawerDemo from "./demos/twenty-navigation-drawer";
import TwentyRecordFieldsDemo from "./demos/twenty-record-fields";
import TwentyRecordTableDemo from "./demos/twenty-record-table";
import UmamiDateFilterDemo from "./demos/umami-date-filter";
import UmamiDateRangeDemo from "./demos/umami-date-range";
import UmamiFilterBarDemo from "./demos/umami-filter-bar";
import UmamiMetricsBarDemo from "./demos/umami-metrics-bar";
import UmamiPagesTableDemo from "./demos/umami-pages-table";
import UmamiPageviewsChartDemo from "./demos/umami-pageviews-chart";
import UmamiWebsiteSettingsDemo from "./demos/umami-website-settings";
import UmamiWebsiteSwitcherDemo from "./demos/umami-website-switcher";
import UmamiWorldMapDemo from "./demos/umami-world-map";
import { applyState } from "./states";

const TITLES: Record<string, string> = {
  "twenty/command-menu": "Twenty command menu",
  "twenty/filter-menu": "Twenty filter menu",
  "twenty/navigation-drawer": "Twenty navigation drawer",
  "twenty/kanban-board": "Twenty kanban board",
  "twenty/record-fields": "Twenty record fields",
  "twenty/record-table": "Twenty record table",
  "excalidraw/colour-picker": "Excalidraw colour picker",
  "excalidraw/help-dialog": "Excalidraw help dialog",
  "excalidraw/toolbar": "Excalidraw toolbar",
  "umami/date-range": "Umami custom date range",
  "umami/date-filter": "Umami date filter",
  "umami/filter-bar": "Umami filter bar",
  "umami/metrics-bar": "Umami metrics bar",
  "umami/pages-table": "Umami pages table",
  "umami/pageviews-chart": "Umami pageviews chart",
  "umami/website-settings": "Umami website settings form",
  "umami/website-switcher": "Umami website switcher",
  "umami/world-map": "Umami world map",
  "twenty/command-menu/bare": "Twenty command menu, bare host",
};

const DEMOS: Record<string, () => JSX.Element> = {
  "twenty/command-menu": TwentyCommandMenuDemo,
  "twenty/filter-menu": TwentyFilterMenuDemo,
  "twenty/navigation-drawer": TwentyNavigationDrawerDemo,
  "twenty/kanban-board": TwentyKanbanBoardDemo,
  "twenty/record-fields": TwentyRecordFieldsDemo,
  "twenty/record-table": TwentyRecordTableDemo,
  "excalidraw/colour-picker": ExcalidrawColourPickerDemo,
  "excalidraw/help-dialog": ExcalidrawHelpDialogDemo,
  "excalidraw/toolbar": ExcalidrawToolbarDemo,
  "umami/date-range": UmamiDateRangeDemo,
  "umami/date-filter": UmamiDateFilterDemo,
  "umami/filter-bar": UmamiFilterBarDemo,
  "umami/metrics-bar": UmamiMetricsBarDemo,
  "umami/pages-table": UmamiPagesTableDemo,
  "umami/pageviews-chart": UmamiPageviewsChartDemo,
  "umami/website-settings": UmamiWebsiteSettingsDemo,
  "umami/website-switcher": UmamiWebsiteSwitcherDemo,
  "umami/world-map": UmamiWorldMapDemo,
  // The same kit in a bare host with no wiring (what a fresh install gets).
  "twenty/command-menu/bare": TwentyCommandMenuBare,
};

function useTheme() {
  useEffect(() => {
    const param = new URLSearchParams(location.search).get("theme");
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () =>
      document.documentElement.classList.toggle("dark", param ? param === "dark" : mq.matches);
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);
}

export default function App() {
  useTheme();
  const [params] = useState(() => new URLSearchParams(location.search));
  const part = params.get("part") ?? "";
  const Demo = DEMOS[part];
  const known = part in DEMOS;
  useEffect(() => {
    const state = params.get("state");
    document.title = known
      ? `${TITLES[part] ?? part}${state && state !== "default" ? ` (${state})` : ""}: Kesai kit demo`
      : "Kesai kits: proof app";
    if (!known) return;
    const root = document.documentElement;
    root.setAttribute("data-kesai-reproduction", part);
    if (params.has("embed")) root.setAttribute("data-kesai-embed", "");
    void applyState(part, state).finally(() => {
      // Tell the framing page this part is really here: a stale or wrong demo build never says
      // so, and the page keeps its screenshot.
      if (params.has("embed") && window.parent !== window) {
        window.parent.postMessage({ source: "kesai-kit", part, ready: true }, "*");
      }
    });
  }, [known, part, params]);
  if (Demo && known)
    return (
      <div data-kesai-reproduction={part} className="contents">
        <Demo />
      </div>
    );
  return (
    <main className="mx-auto max-w-xl p-12 text-[15px]">
      <h1 className="mb-6 text-xl font-semibold">Kesai kits: proof app</h1>
      <ul className="space-y-3">
        {Object.keys(DEMOS).map((p) => (
          <li key={p}>
            <a className="underline" href={`?part=${p}`}>
              {p}
            </a>
          </li>
        ))}
      </ul>
    </main>
  );
}
