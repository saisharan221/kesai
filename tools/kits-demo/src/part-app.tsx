// One part on its own page, as it installs. ?part=<site>/<part>, ?theme=dark|light, ?state=<state>
// (gen/states.ts), ?embed for the live frame on its Teardowns page: then the page is told where the
// part really is (gen/frame.ts). The page is marked data-kesai-reproduction, so the design check
// leaves another product's look alone.
import "./parts.css";
import { type JSX, StrictMode, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { reportFrame } from "./gen/frame";
import { PARTS } from "./gen/parts";
import { applyState } from "./gen/states";

function PartApp({
  part,
  params,
  Demo,
}: {
  part: string;
  params: URLSearchParams;
  Demo: () => JSX.Element;
}) {
  useEffect(() => {
    if (params.has("theme")) return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      document.documentElement.className = mq.matches ? "dark" : "light";
    };
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, [params]);
  useEffect(() => {
    let live = true;
    let stop: (() => void) | undefined;
    void applyState(part, params.get("state")).finally(() => {
      if (live && params.has("embed") && window.parent !== window) stop = reportFrame(part);
    });
    return () => {
      live = false;
      stop?.();
    };
  }, [part, params]);
  return (
    <div data-kesai-reproduction={part} className="contents">
      <Demo />
    </div>
  );
}

function Missing({ part }: { part: string }) {
  return (
    <main className="mx-auto max-w-xl p-12 text-[15px]">
      <h1 className="font-semibold text-xl">{part ? `${part} is not here` : "Kesai part demos"}</h1>
      {Object.keys(PARTS).length > 0 && (
        <ul className="mt-6 space-y-3">
          {Object.keys(PARTS).map((p) => (
            <li key={p}>
              <a className="underline" href={`?part=${p}`}>
                {p}
              </a>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}

export async function mount(root: HTMLElement, params: URLSearchParams) {
  const part = params.get("part") ?? "";
  const known = Object.hasOwn(PARTS, part) ? PARTS[part] : undefined;
  if (!known) {
    createRoot(root).render(<Missing part={part} />);
    return;
  }
  const state = params.get("state");
  document.title = `${known.title}${state && state !== "default" ? ` (${state})` : ""}: Kesai demo`;
  document.documentElement.setAttribute("data-kesai-reproduction", part);
  if (params.has("embed")) document.documentElement.setAttribute("data-kesai-embed", "");
  const { default: Demo } = await known.load();
  createRoot(root).render(
    <StrictMode>
      <PartApp part={part} params={params} Demo={Demo} />
    </StrictMode>,
  );
}
