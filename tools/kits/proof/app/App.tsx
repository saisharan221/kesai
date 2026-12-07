// Proof app entry: one page per installed kit, chosen with ?part=<site>/<part>.
// Theme: ?theme=dark|light, else the system preference; it sets `.dark` on <html>.
// ?state=<state>: the captured state to show (states.ts). ?embed: no demo chrome, for the web
// page's live "See it" frame. The page is marked data-kesai-reproduction: everything on it is the
// kit reproducing another product's look, so the design check leaves its styles alone.
import { type JSX, useEffect, useState } from "react";
import DocumensoCommandMenuDemo from "./demos/documenso-command-menu";
import DocumensoDocumentActionsDemo from "./demos/documenso-document-actions";
import DocumensoDocumentsTableDemo from "./demos/documenso-documents-table";
import DocumensoRecipientsEditorDemo from "./demos/documenso-recipients-editor";
import DocumensoSendDialogDemo from "./demos/documenso-send-dialog";
import DocumensoSignaturePadDemo from "./demos/documenso-signature-pad";
import DocumensoStatusFilterDemo from "./demos/documenso-status-filter";
import ExcalidrawColourPickerDemo from "./demos/excalidraw-colour-picker";
import ExcalidrawHelpDialogDemo from "./demos/excalidraw-help-dialog";
import ExcalidrawToolbarDemo from "./demos/excalidraw-toolbar";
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
  "documenso/signature-pad": "Documenso signature pad",
  "documenso/recipients-editor": "Documenso recipients editor",
  "documenso/documents-table": "Documenso documents table",
  "documenso/status-filter": "Documenso status filter",
  "documenso/document-actions": "Documenso document actions",
  "documenso/send-dialog": "Documenso send dialog",
  "documenso/command-menu": "Documenso command menu",
  "twenty/command-menu/bare": "Twenty command menu, bare host",
};

const DEMOS: Record<string, () => JSX.Element> = {
  "twenty/command-menu": TwentyCommandMenuDemo,
  "excalidraw/colour-picker": ExcalidrawColourPickerDemo,
  "excalidraw/help-dialog": ExcalidrawHelpDialogDemo,
  "excalidraw/toolbar": ExcalidrawToolbarDemo,
  "umami/date-range": UmamiDateRangeDemo,
  "documenso/signature-pad": DocumensoSignaturePadDemo,
  "documenso/recipients-editor": DocumensoRecipientsEditorDemo,
  "documenso/documents-table": DocumensoDocumentsTableDemo,
  "documenso/status-filter": DocumensoStatusFilterDemo,
  "documenso/document-actions": DocumensoDocumentActionsDemo,
  "documenso/send-dialog": DocumensoSendDialogDemo,
  "documenso/command-menu": DocumensoCommandMenuDemo,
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
