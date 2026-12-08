// The part page's hero: the component itself, then where it lives in the product.
//
// "Component" is the kit running in a frame sized to the part (where the demo says it drew it, else
// its box on the captured screen), in the page's theme, so people can click and type into it. The screenshot shows first and stays
// when there is no kit, when the kit host can't be reached, or when the demo there never says it
// has this part (a stale build). "In <product>" is the whole captured screen with the part outlined.
import { chip, cn, Icon } from "@cc/ui";
import { type KeyboardEvent, type RefObject, useEffect, useId, useRef, useState } from "react";
import type { PartView, ScreenView } from "../../lib/sites.server.ts";
import type { PartKit } from "../../lib/teardown.ts";
import { CropStage } from "./Crop.tsx";
import { useDocumentTheme } from "./useDocumentTheme.ts";
import { kitDemoUrl, useKitDemo } from "./useKitDemo.ts";

/** Room kept around the demo's reported part inside the live frame, in real px. */
const PAD = 12;
/** Around a dialog: enough of its backdrop that it reads as a dialog, not a thick border. */
const MODAL_PAD = 32;
/** Tallest the live frame gets; a taller part shows its top and fades out at the bottom. */
const MAX_H = 720;
/** A part only this much over that is scaled down to show whole instead. */
const FIT_OVER = 1.15;
/** Below this frame width the kit runs at the frame's own width (its phone layout). */
const NARROW = 640;
/** Phone layout with no reported rect: the frame's height at most. */
const PHONE_H = 560;
/** Phone layout: the demo's viewport height, so dialogs and sheets have room to open. */
const PHONE_VIEWPORT_H = 900;
/** Widest the phone viewport grows (then scales down) for a part wider than the frame. */
const PHONE_VIEWPORT_MAX_W = 1280;
/** How long to wait for the demo to say it has this part before keeping the screenshot. */
const READY_MS = 8000;

type View = "component" | "product";

/** The part's box inside the demo's own viewport, in px. */
export type KitRect = { x: number; y: number; w: number; h: number; modal?: boolean };

function kitRect(r: unknown): KitRect | null {
  const v = r as Partial<KitRect> | null | undefined;
  const ok = v && [v.x, v.y, v.w, v.h].every((n) => Number.isFinite(n));
  return ok && (v.w as number) > 0 && (v.h as number) > 0 ? (v as KitRect) : null;
}

/**
 * Ready once the demo inside the frame posts that it rendered `part` (see the kit proof app), with
 * the part's rect when the demo sends one, kept current as it settles.
 */
function useKitReady(src: string | null, part: string | null) {
  const [state, setState] = useState<{ src: string; rect: KitRect | null } | null>(null);
  useEffect(() => {
    setState(null);
    if (!src || !part) return;
    const origin = new URL(src).origin;
    let heard = false;
    const onMessage = (e: MessageEvent) => {
      const d = e.data as {
        source?: string;
        part?: string;
        ready?: boolean;
        rect?: unknown;
      } | null;
      if (e.origin === origin && d?.source === "kesai-kit" && d.part === part && d.ready) {
        heard = true;
        setState({ src, rect: kitRect(d.rect) });
      }
    };
    window.addEventListener("message", onMessage);
    const timer = window.setTimeout(() => {
      if (!heard) window.removeEventListener("message", onMessage);
    }, READY_MS);
    return () => {
      window.removeEventListener("message", onMessage);
      window.clearTimeout(timer);
    };
  }, [src, part]);
  const current = state && state.src === src ? state : null;
  return { ready: current !== null, rect: current?.rect ?? null };
}

/** The element's content width, kept current (0 until measured, so SSR renders the still). */
function useWidth<T extends HTMLElement>(): [RefObject<T | null>, number] {
  const ref = useRef<T>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const observer = new ResizeObserver(([entry]) => setWidth(entry?.contentRect.width ?? 0));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);
  return [ref, width];
}

/** The `<site>/<part>` id the demo answers to, from the kit's registry path. */
function demoPart(src: string | null): string | null {
  return src ? new URL(src).searchParams.get("part") : null;
}

/**
 * Where the frame looks. The demo runs at the captured screen's size on a wide frame and at the
 * frame's own width on a narrow one (`minWidth` widens that for a part that doesn't fit). With the
 * demo's `rect`, the frame shows that; without it, the part's captured box (wide) or the demo's top
 * (narrow). Either way it only scales down to fit.
 */
export function liveLayout(
  part: Pick<PartView, "box" | "boxPhone">,
  screen: Pick<ScreenView, "width" | "height" | "phoneHeight">,
  available: number,
  rect: KitRect | null = null,
  minWidth = 0,
) {
  const narrow = available < NARROW;
  const viewport = narrow
    ? { w: Math.max(available, minWidth), h: PHONE_VIEWPORT_H }
    : { w: screen.width, h: screen.height };
  let area: { x0: number; y0: number; x1: number; y1: number };
  if (rect) {
    const pad = rect.modal ? MODAL_PAD : PAD;
    // Padding never pushes a part that fits past the tallest frame.
    const padY = Math.max(0, Math.min(pad, (MAX_H - rect.h) / 2));
    area = {
      x0: Math.max(0, rect.x - pad),
      y0: Math.max(0, rect.y - padY),
      x1: Math.min(viewport.w, rect.x + rect.w + pad),
      y1: Math.min(viewport.h, rect.y + rect.h + padY),
    };
  } else if (narrow) {
    const phoneH = part.boxPhone && screen.phoneHeight ? part.boxPhone.h * screen.phoneHeight : 0;
    const height = phoneH ? Math.round(Math.min(Math.max(phoneH, 240), PHONE_H)) : PHONE_H;
    area = { x0: 0, y0: 0, x1: viewport.w, y1: height };
  } else {
    area = {
      x0: part.box.x * screen.width,
      y0: part.box.y * screen.height,
      x1: Math.min(screen.width, (part.box.x + part.box.w) * screen.width),
      y1: Math.min(screen.height, (part.box.y + part.box.h) * screen.height),
    };
  }
  let scale = Math.min(1, available / (area.x1 - area.x0));
  const over = ((area.y1 - area.y0) * scale) / MAX_H;
  if (rect && over > 1 && over <= FIT_OVER) scale /= over;
  const height = Math.round((area.y1 - area.y0) * scale);
  return {
    viewport,
    width: Math.round((area.x1 - area.x0) * scale),
    height: Math.min(height, MAX_H),
    // The part goes on below what the frame shows.
    clipped: height > MAX_H || (rect !== null && rect.y + rect.h > viewport.h),
    scale,
    x: area.x0,
    y: area.y0,
  };
}

function LiveKit({
  kit,
  part,
  screen,
  siteName,
}: {
  kit: PartKit;
  part: PartView;
  screen: ScreenView;
  siteName: string;
}) {
  const theme = useDocumentTheme();
  const src = kitDemoUrl(kit, { theme });
  const framed = src ? `${src}&embed` : null;
  const { ready, rect } = useKitReady(framed, demoPart(src));
  const [ref, available] = useWidth<HTMLDivElement>();
  const [grown, setGrown] = useState<{ src: string | null; width: number }>({
    src: null,
    width: 0,
  });
  const minWidth = grown.src === framed ? grown.width : 0;
  const box = available ? liveLayout(part, screen, available, rect, minWidth) : null;
  // Phone: a part wider than the frame gets a viewport that holds it, scaled down to fit.
  const overflow =
    box && rect && available < NARROW && rect.x + rect.w > box.viewport.w + 1
      ? Math.min(
          PHONE_VIEWPORT_MAX_W,
          Math.ceil(rect.x + rect.w + Math.min(Math.max(rect.x, 0), 16)),
        )
      : 0;
  useEffect(() => {
    if (overflow > minWidth) setGrown({ src: framed, width: overflow });
  }, [overflow, minWidth, framed]);
  // An older demo that sends no rect keeps the phone layout it had: a viewport the frame's height.
  const plain = box && ready && !rect && available < NARROW;
  const still = part.crop ? (
    <CropStage
      crop={part.crop}
      alt={`${siteName} ${part.label}`}
      eager
      pad="p-6 sm:p-10"
      className="min-h-64 w-full"
    />
  ) : null;
  return (
    <div ref={ref} className="relative w-full">
      {!ready && still}
      {framed && box && (
        <div
          className={cn(
            // clip, not hidden: focus inside the demo must not scroll this box.
            "mx-auto overflow-clip rounded-tile border border-line transition-opacity duration-200",
            ready
              ? "relative opacity-100"
              : "pointer-events-none absolute inset-x-0 top-0 opacity-0",
          )}
          style={{
            width: box.width,
            height: box.height,
            ...(box.clipped
              ? { maskImage: "linear-gradient(to bottom, #000 85%, transparent)" }
              : {}),
          }}
        >
          <iframe
            key={framed}
            src={framed}
            title={`${part.label}, live`}
            sandbox="allow-scripts allow-same-origin allow-forms"
            tabIndex={ready ? undefined : -1}
            aria-hidden={ready ? undefined : true}
            className="absolute top-0 left-0 block border-0"
            style={{
              width: box.viewport.w,
              height: plain ? box.height : box.viewport.h,
              transformOrigin: "0 0",
              transform: `scale(${box.scale}) translate(${-box.x}px, ${-box.y}px)`,
            }}
          />
        </div>
      )}
    </div>
  );
}

/** The whole captured screen, the part outlined and everything around it dimmed. */
function InProduct({
  part,
  screen,
  siteName,
}: {
  part: PartView;
  screen: ScreenView;
  siteName: string;
}) {
  const b = part.box;
  const img = (src: string, cls: string) => (
    <img
      src={src}
      alt={`${siteName}, ${screen.title}, with the ${part.label.toLowerCase()} outlined`}
      width={screen.width}
      height={screen.height}
      decoding="async"
      className={cn("block h-auto w-full", cls)}
    />
  );
  return (
    <div className="relative mx-auto w-full max-w-5xl overflow-hidden rounded-tile shadow-tile">
      {screen.imageDark ? (
        <>
          {img(screen.imageLight, "dark:hidden")}
          {img(screen.imageDark, "hidden dark:block")}
        </>
      ) : (
        img(screen.imageLight, "")
      )}
      <span
        aria-hidden
        className="pointer-events-none absolute rounded-item ring-2 ring-accent shadow-[0_0_0_200vmax_rgb(0_0_0/0.32)]"
        style={{
          left: `${b.x * 100}%`,
          top: `${b.y * 100}%`,
          width: `${b.w * 100}%`,
          height: `${b.h * 100}%`,
        }}
      />
    </div>
  );
}

export function PartHero({
  part,
  screen,
  siteName,
}: {
  part: PartView;
  screen: ScreenView;
  siteName: string;
}) {
  const kit = part.teardown?.kit ?? null;
  const reachable = useKitDemo(kit);
  const [view, setView] = useState<View>("component");
  useEffect(() => setView("component"), [part.key]);
  const id = useId();
  const tabs = useRef<HTMLDivElement>(null);
  const views: { key: View; label: string }[] = [
    { key: "component", label: "Component" },
    { key: "product", label: `In ${siteName}` },
  ];
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
    e.preventDefault();
    const next = view === "component" ? "product" : "component";
    setView(next);
    tabs.current?.querySelector<HTMLButtonElement>(`[data-view="${next}"]`)?.focus();
  };
  const demo = kit && reachable ? kitDemoUrl(kit) : null;
  return (
    <figure className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          ref={tabs}
          role="tablist"
          aria-label="View"
          onKeyDown={onKeyDown}
          className="flex gap-2"
        >
          {views.map((v) => (
            <button
              key={v.key}
              type="button"
              role="tab"
              data-view={v.key}
              id={`${id}-${v.key}`}
              aria-selected={view === v.key}
              aria-controls={`${id}-panel`}
              tabIndex={view === v.key ? 0 : -1}
              onClick={() => setView(v.key)}
              className={chip(view === v.key)}
            >
              {v.label}
            </button>
          ))}
        </div>
        {demo && view === "component" && (
          <a
            href={demo}
            target="_blank"
            rel="noreferrer noopener"
            className="inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-meta font-medium text-fg-muted transition-colors hover:text-fg pointer-coarse:min-h-11"
            data-tip="Open the running kit in a new tab"
          >
            Open
            <Icon name="arrowUpRight" size={13} />
          </a>
        )}
        {!kit && view === "component" && part.crop && (
          <span className="text-meta text-fg-muted">Screenshot, no kit yet</span>
        )}
      </div>
      <div
        id={`${id}-panel`}
        role="tabpanel"
        aria-labelledby={`${id}-${view}`}
        data-kesai-specimen
        className="flex min-w-0 justify-center"
      >
        {view === "product" ? (
          <InProduct part={part} screen={screen} siteName={siteName} />
        ) : kit && reachable ? (
          <LiveKit key={part.key} kit={kit} part={part} screen={screen} siteName={siteName} />
        ) : part.crop ? (
          <CropStage
            crop={part.crop}
            alt={`${siteName} ${part.label}`}
            eager
            pad="p-6 sm:p-10"
            className="min-h-64 w-full"
          />
        ) : null}
      </div>
    </figure>
  );
}
