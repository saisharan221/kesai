// Proof app entry: one page per installed kit, chosen with ?part=<site>/<part>.
// Theme: ?theme=dark|light, else the system preference; it sets `.dark` on <html>.
import { type JSX, useEffect, useState } from "react";
import ExcalidrawHelpDialogDemo from "./demos/excalidraw-help-dialog";
import ExcalidrawToolbarDemo from "./demos/excalidraw-toolbar";
import TwentyCommandMenuDemo from "./demos/twenty-command-menu";
import TwentyCommandMenuBare from "./demos/twenty-command-menu-bare";
import UmamiDateRangeDemo from "./demos/umami-date-range";

const DEMOS: Record<string, () => JSX.Element> = {
  "twenty/command-menu": TwentyCommandMenuDemo,
  "excalidraw/help-dialog": ExcalidrawHelpDialogDemo,
  "excalidraw/toolbar": ExcalidrawToolbarDemo,
  "umami/date-range": UmamiDateRangeDemo,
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
  const [part] = useState(() => new URLSearchParams(location.search).get("part") ?? "");
  const Demo = DEMOS[part];
  if (Demo) return <Demo />;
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
