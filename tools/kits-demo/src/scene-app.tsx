// A whole product screen, framed by the landing page. It tells the page when it is drawn, outlines
// the part under the pointer, and reports a part when someone picks it.
//
// frame.ts has the messages that go each way.
//
// Until someone presses something here, the wheel belongs to the page around it: nothing inside
// scrolls (data-still, scenes.css), so scrolling past the screen never gets stuck in it.
import "./scenes.css";
import {
  type JSX,
  StrictMode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { createRoot } from "react-dom/client";
import { framed, keepFocusOnPage, listen, scrollInsideOnly, tell } from "./frame";
import { SCENES, type SceneProps, type SceneTheme } from "./scenes";
import { PART_NAMES, STAGE_SCENES } from "./scenes/names";

interface Box {
  part: string;
  x: number;
  y: number;
  w: number;
  h: number;
}

const boxOf = (el: HTMLElement): Box => {
  const r = el.getBoundingClientRect();
  // A part taller or wider than the frame is outlined where it can be seen.
  const x = Math.max(r.left, 3);
  const y = Math.max(r.top, 3);
  return {
    part: el.dataset.take ?? "",
    x,
    y,
    w: Math.min(r.right, innerWidth - 3) - x,
    h: Math.min(r.bottom, innerHeight + 24) - y,
  };
};

/** A menu, dialog or list the part opened: the outline would only get in its way. */
const OPEN =
  '[role="dialog"],[role="menu"],[role="listbox"],[data-radix-popper-content-wrapper],[data-state="open"][aria-expanded="true"]';

function Outline({ box, label, onTake }: { box: Box | null; label: string; onTake: () => void }) {
  if (!box) return null;
  // The name sits on the top edge, inside when there is no room above.
  const above = box.y > 40;
  return (
    <div
      className="take-outline"
      style={{ left: box.x, top: box.y, width: box.w, height: box.h }}
      data-outline={box.part}
    >
      <button
        type="button"
        className="take-chip"
        style={{ left: 0, top: above ? -34 : 6, marginLeft: above ? 0 : 6 }}
        onClick={onTake}
        tabIndex={-1}
      >
        {label}
      </button>
    </div>
  );
}

function SceneApp({
  name,
  Scene,
  first,
  firstBrand,
}: {
  name: string;
  Scene: (p: SceneProps) => JSX.Element;
  first: SceneTheme;
  firstBrand: string | undefined;
}) {
  const [theme, setTheme] = useState<SceneTheme>(first);
  const [brand, setBrand] = useState(firstBrand);
  const [hovered, setHovered] = useState<string | null>(null);
  const [asked, setAsked] = useState<string | null>(null);
  const [box, setBox] = useState<Box | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const part = asked ?? hovered;
  // Only the stage's screens have parts to pick; the others are one part, there to be used.
  const outlined = STAGE_SCENES.includes(name);

  const find = useCallback(
    (id: string) =>
      root.current?.querySelector<HTMLElement>(`[data-take="${CSS.escape(id)}"]`) ?? null,
    [],
  );

  useLayoutEffect(() => {
    root.current?.querySelectorAll<HTMLElement>("[data-take]").forEach((el, i) => {
      el.style.setProperty("--take-i", String(i));
    });
  }, []);

  // Told after two frames, when the screen has really been painted.
  useEffect(() => {
    const id = requestAnimationFrame(() =>
      requestAnimationFrame(() => tell({ type: "ready", scene: name })),
    );
    return () => cancelAnimationFrame(id);
  }, [name]);

  useEffect(
    () =>
      listen((message) => {
        if (message.theme) {
          document.documentElement.className = message.theme;
          setTheme(message.theme);
        }
        if (message.highlight !== undefined) setAsked(message.highlight);
        if (message.brand) setBrand(message.brand);
      }),
    [],
  );

  useEffect(() => {
    const over = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      const target = e.target as Element | null;
      if (target?.closest(".take-outline")) return;
      const el = target?.closest<HTMLElement>("[data-take]");
      setHovered(document.querySelector(OPEN) ? null : (el?.dataset.take ?? null));
    };
    const out = () => setHovered(null);
    // Pressing something in the part opens or changes it: step aside until the pointer moves on.
    const down = (e: PointerEvent) => {
      if (!(e.target as Element | null)?.closest(".take-outline")) setHovered(null);
    };
    document.addEventListener("pointerover", over);
    document.addEventListener("pointerdown", down);
    document.documentElement.addEventListener("pointerleave", out);
    return () => {
      document.removeEventListener("pointerover", over);
      document.removeEventListener("pointerdown", down);
      document.documentElement.removeEventListener("pointerleave", out);
    };
  }, []);

  useEffect(() => {
    if (!framed) return;
    const doc = document.documentElement;
    const still = () => {
      if (doc.hasAttribute("data-still")) return;
      for (const el of root.current?.querySelectorAll("*") ?? []) {
        const { overflowX, overflowY } = getComputedStyle(el);
        const scrolls = /auto|scroll/.test(`${overflowX} ${overflowY}`);
        el.toggleAttribute("data-scroller", scrolls);
      }
      doc.setAttribute("data-still", "");
    };
    const use = () => doc.removeAttribute("data-still");
    doc.setAttribute("data-framed", "");
    still();
    document.addEventListener("pointerdown", use);
    doc.addEventListener("pointerleave", still);
    return () => {
      use();
      document.removeEventListener("pointerdown", use);
      doc.removeEventListener("pointerleave", still);
    };
  }, []);

  useEffect(() => {
    tell({ type: "point", scene: name, part });
    if (!part || !outlined) {
      setBox(null);
      return;
    }
    const place = () => {
      const el = find(part);
      setBox(el ? boxOf(el) : null);
    };
    find(part)?.scrollIntoView({ block: "nearest" });
    place();
    window.addEventListener("scroll", place, true);
    window.addEventListener("resize", place);
    return () => {
      window.removeEventListener("scroll", place, true);
      window.removeEventListener("resize", place);
    };
  }, [part, name, outlined, find]);

  return (
    <div ref={root} className="h-full">
      <Scene theme={theme} brand={brand} />
      <Outline
        box={box}
        label={PART_NAMES[part ?? ""] ?? ""}
        onTake={() => tell({ type: "take", scene: name, part })}
      />
    </div>
  );
}

export async function mount(root: HTMLElement, params: URLSearchParams) {
  const name = params.get("scene") ?? "";
  const load = SCENES.get(name);
  if (typeof load !== "function") {
    root.textContent = "There is no scene with this name.";
    return;
  }
  const { default: Scene } = await load();
  document.title = `${name}: Kesai demo`;
  // Everything here shows another product's look, so the design check leaves its styles alone.
  document.documentElement.setAttribute("data-kesai-reproduction", name);
  if (params.has("enter")) document.documentElement.setAttribute("data-enter", "");
  if (params.has("flush")) document.documentElement.setAttribute("data-flush", "");
  keepFocusOnPage();
  scrollInsideOnly();
  createRoot(root).render(
    <StrictMode>
      <SceneApp
        name={name}
        Scene={Scene}
        first={document.documentElement.classList.contains("dark") ? "dark" : "light"}
        firstBrand={params.get("brand") ?? undefined}
      />
    </StrictMode>,
  );
}
