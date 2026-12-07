// Proof app entry: one page per installed kit, chosen with ?part=<site>/<part>.
// Theme: ?theme=dark|light, else the system preference; it sets `.dark` on <html>.
// ?state=<state>: the captured state to show (states.ts). ?embed: no demo chrome, for the web
// page's live "See it" frame. The page is marked data-kesai-reproduction: everything on it is the
// kit reproducing another product's look, so the design check leaves its styles alone.
import { type JSX, useEffect, useState } from "react";
import ExcalidrawColourPickerDemo from "./demos/excalidraw-colour-picker";
import ExcalidrawHelpDialogDemo from "./demos/excalidraw-help-dialog";
import ExcalidrawToolbarDemo from "./demos/excalidraw-toolbar";
import MedusaCommandBarDemo from "./demos/medusa-command-bar";
import MedusaCreateProductDemo from "./demos/medusa-create-product";
import MedusaDateFilterDemo from "./demos/medusa-date-filter";
import MedusaFilterMenuDemo from "./demos/medusa-filter-menu";
import MedusaOrderSummaryDemo from "./demos/medusa-order-summary";
import MedusaOrderTimelineDemo from "./demos/medusa-order-timeline";
import MedusaPromptDialogDemo from "./demos/medusa-prompt-dialog";
import MedusaSearchDemo from "./demos/medusa-search";
import MedusaSidebarDemo from "./demos/medusa-sidebar";
import TwentyCommandMenuDemo from "./demos/twenty-command-menu";
import TwentyCommandMenuBare from "./demos/twenty-command-menu-bare";
import UmamiDateRangeDemo from "./demos/umami-date-range";
import { applyState } from "./states";

const TITLES: Record<string, string> = {
  "twenty/command-menu": "Twenty command menu",
  "excalidraw/colour-picker": "Excalidraw colour picker",
  "excalidraw/help-dialog": "Excalidraw help dialog",
  "excalidraw/toolbar": "Excalidraw toolbar",
  "umami/date-range": "Umami custom date range",
  "medusa/command-bar": "Medusa command bar",
  "medusa/create-product": "Medusa create product",
  "medusa/date-filter": "Medusa date filter",
  "medusa/filter-menu": "Medusa filter menu",
  "medusa/order-summary": "Medusa order summary",
  "medusa/order-timeline": "Medusa order timeline",
  "medusa/prompt-dialog": "Medusa delete prompt",
  "medusa/search": "Medusa search",
  "medusa/sidebar": "Medusa sidebar",
  "twenty/command-menu/bare": "Twenty command menu, bare host",
};

const DEMOS: Record<string, () => JSX.Element> = {
  "twenty/command-menu": TwentyCommandMenuDemo,
  "excalidraw/colour-picker": ExcalidrawColourPickerDemo,
  "excalidraw/help-dialog": ExcalidrawHelpDialogDemo,
  "excalidraw/toolbar": ExcalidrawToolbarDemo,
  "umami/date-range": UmamiDateRangeDemo,
  "medusa/command-bar": MedusaCommandBarDemo,
  "medusa/create-product": MedusaCreateProductDemo,
  "medusa/date-filter": MedusaDateFilterDemo,
  "medusa/filter-menu": MedusaFilterMenuDemo,
  "medusa/order-summary": MedusaOrderSummaryDemo,
  "medusa/order-timeline": MedusaOrderTimelineDemo,
  "medusa/prompt-dialog": MedusaPromptDialogDemo,
  "medusa/search": MedusaSearchDemo,
  "medusa/sidebar": MedusaSidebarDemo,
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
