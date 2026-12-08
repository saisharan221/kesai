// Drag the line: the same component from two libraries, both live, stacked in one frame. The line
// clips the top preview, and clipping also limits where clicks land, so each side stays usable.
// The first time the frame is seen, the line sweeps once to show what it does. Frames load only from
// the preview origin, and only ready messages from those frames (origin + source checked) are read.
// Geometry comes from build-time heights only, so nothing resizes or jumps once the frames boot, and
// both sides share one top edge so the two components line up across the line. Each side shows its
// screenshot in the same place until its live preview has rendered, so the frame is never empty.
import { button, chip, cn, Icon } from "@cc/ui";
import { Link } from "@tanstack/react-router";
import { animate, inView } from "motion";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PREVIEW_SANDBOX } from "../../lib/preview-sandbox.ts";
import { EASE_IN_OUT, onceInView, reduceMotion, useReveal } from "../../lib/reveal.ts";
import { ComponentLink, isPreviewUrl, previewOrigin, SplitText, safeImage } from "./primitives.tsx";
import type { SwipePair, SwipeSide } from "./types.ts";

export interface SwipeCompareProps {
  pairs: SwipePair[];
}

type Side = "left" | "right";
type Stopper = { stop: () => void } | null;

const sideHeight = (s: SwipeSide) => Math.max(120, Math.min(900, s.height ?? 0));
/** A frame that loaded but never said it's ready is shown anyway after this long. */
const READY_FALLBACK_MS = 1500;

export function SwipeCompare({ pairs: rawPairs }: SwipeCompareProps) {
  const pairs = useMemo(
    () => rawPairs.filter((p) => isPreviewUrl(p.left.src) && isPreviewUrl(p.right.src)),
    [rawPairs],
  );
  const ref = useReveal<HTMLElement>();
  const frameRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<HTMLDivElement>(null);
  const iframes = useRef<Record<Side, HTMLIFrameElement | null>>({ left: null, right: null });
  const intro = useRef<Stopper>(null);
  const posRef = useRef(50);
  // Dragging: the frame's box is read once when the drag starts (never per move), and moves are
  // coalesced to one write per frame.
  const dragRect = useRef<{ left: number; width: number } | null>(null);
  const dragX = useRef<number | null>(null);
  const dragRaf = useRef(0);
  const [index, setIndex] = useState(0);
  const [armed, setArmed] = useState(false);
  const [loaded, setLoaded] = useState<Record<Side, boolean>>({ left: false, right: false });
  const fallback = useRef<Partial<Record<Side, ReturnType<typeof setTimeout>>>>({});

  const pair = pairs[Math.min(index, pairs.length - 1)];

  // Position lives in a CSS var (no re-render per pointer move).
  const setPos = useCallback((p: number) => {
    const pos = Math.max(0, Math.min(100, p));
    posRef.current = pos;
    frameRef.current?.style.setProperty("--pos", `${pos}%`);
    handleRef.current?.setAttribute("aria-valuenow", String(Math.round(pos)));
  }, []);

  const stopIntro = () => {
    intro.current?.stop();
    intro.current = null;
  };

  // The live previews start loading a screen ahead, so they've usually rendered by the time the
  // frame is seen and the placeholder screenshot never shows.
  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    const stop = inView(
      el,
      () => {
        setArmed(true);
        stop();
      },
      { margin: "100% 0px 100% 0px" },
    );
    return stop;
  }, []);

  // The intro sweep shows what the line does once the frame is actually in view.
  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;
    return onceInView(
      el,
      () => {
        if (reduceMotion()) return;
        intro.current = animate(50, [50, 74, 28, 50], {
          duration: 2.6,
          delay: 0.9,
          ease: EASE_IN_OUT,
          onUpdate: setPos,
        });
      },
      0.3,
    );
  }, [setPos]);

  useEffect(
    () => () => {
      intro.current?.stop();
      cancelAnimationFrame(dragRaf.current);
      for (const t of Object.values(fallback.current)) clearTimeout(t);
    },
    [],
  );

  const reveal = useCallback((side: Side) => {
    clearTimeout(fallback.current[side]);
    setLoaded((l) => (l[side] ? l : { ...l, [side]: true }));
  }, []);

  // A side fades in once its preview says it has rendered (fonts loaded, component mounted), not on
  // the bare iframe load, which fires before the component paints. Only our two frames count.
  useEffect(() => {
    const origin = previewOrigin();
    const onMessage = (event: MessageEvent) => {
      if (!origin || event.origin !== origin) return;
      if ((event.data as { type?: unknown } | null)?.type !== "cmp:ready") return;
      for (const side of ["left", "right"] as const) {
        if (event.source === iframes.current[side]?.contentWindow) reveal(side);
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [reveal]);

  if (!pair) return null;

  // One shared content height: both sides start at the same top edge, so they line up at the line.
  const contentH = Math.max(sideHeight(pair.left), sideHeight(pair.right));
  const frameH = contentH + 96;

  const posAt = (clientX: number) => {
    const r = dragRect.current;
    if (!r?.width) return posRef.current;
    return ((clientX - r.left) / r.width) * 100;
  };

  const endDrag = () => {
    cancelAnimationFrame(dragRaf.current);
    dragRaf.current = 0;
    if (dragX.current !== null) setPos(posAt(dragX.current));
    dragX.current = null;
    dragRect.current = null;
  };

  const choose = (i: number) => {
    if (i === index) return;
    stopIntro();
    for (const t of Object.values(fallback.current)) clearTimeout(t);
    setLoaded({ left: false, right: false });
    setIndex(i);
    if (reduceMotion()) setPos(50);
    // Kept in `intro` so grabbing the line mid-recentre stops it instead of fighting the drag.
    else
      intro.current = animate(posRef.current, 50, {
        duration: 0.5,
        ease: EASE_IN_OUT,
        onUpdate: setPos,
      });
  };

  const sideFrame = (side: Side) => {
    const s = pair[side];
    const thumb = safeImage(s.thumb);
    return (
      <div
        className={cn("swipe-side", side === "left" ? "swipe-a" : "swipe-b")}
        style={{ background: s.tone, "--own": `${contentH}px` } as React.CSSProperties}
      >
        {/* The screenshot holds the place (same geometry) until the live preview has rendered. */}
        {thumb ? (
          <img
            key={`${side}:${thumb}`}
            src={thumb}
            alt=""
            width={1280}
            height={800}
            decoding="async"
            draggable={false}
            className="swipe-thumb"
            data-hidden={loaded[side] ? "" : undefined}
          />
        ) : null}
        {armed ? (
          <iframe
            key={`${side}:${s.src}`}
            ref={(el) => {
              iframes.current[side] = el;
            }}
            title={`${s.library} ${pair.label.toLowerCase()}, live`}
            src={s.src}
            sandbox={PREVIEW_SANDBOX}
            referrerPolicy="no-referrer"
            data-loaded={loaded[side] ? "" : undefined}
            onLoad={() => {
              clearTimeout(fallback.current[side]);
              fallback.current[side] = setTimeout(() => reveal(side), READY_FALLBACK_MS);
            }}
          />
        ) : null}
      </div>
    );
  };

  return (
    <section
      ref={ref}
      className="landing-defer frame py-16 [--cis:52rem] md:py-28"
      aria-labelledby="swipe-title"
    >
      <div className="mb-10 flex flex-wrap items-end justify-between gap-6">
        <div>
          <SplitText id="swipe-title" className="section-title" lines={["Drag the line."]} />
          <p
            className="mt-5 max-w-md text-lg leading-relaxed text-fg-muted"
            data-reveal=""
            data-reveal-delay="0.2"
          >
            Two libraries in one frame, both live. Use either side.
          </p>
        </div>
        {pairs.length > 1 && (
          <fieldset
            className="m-0 flex flex-wrap gap-2 border-0 p-0"
            data-reveal=""
            data-reveal-delay="0.3"
          >
            <legend className="sr-only">Component</legend>
            {pairs.map((p, i) => (
              <button
                key={p.type}
                type="button"
                className={chip(i === index)}
                aria-pressed={i === index}
                onClick={() => choose(i)}
              >
                {p.label}
              </button>
            ))}
          </fieldset>
        )}
      </div>

      <div
        ref={frameRef}
        className="swipe"
        style={{ "--pos": "50%", "--h": `${frameH}px` } as React.CSSProperties}
        data-reveal="lead"
      >
        {/* Once this pair is live, warm the other pairs' pages so switching tabs is quick. */}
        {loaded.left && loaded.right
          ? pairs
              .filter((p) => p !== pair)
              .flatMap((p) => [p.left.src, p.right.src])
              .map((src) => <link key={src} rel="prefetch" href={src} />)
          : null}
        {/* Right sits underneath; left is on top, clipped at the line. */}
        {sideFrame("right")}
        {sideFrame("left")}
        {(["left", "right"] as const).map((side) => {
          const s = pair[side];
          const logo = safeImage(s.logo);
          return (
            <ComponentLink
              key={side}
              id={s.id}
              className={cn("swipe-label", side === "left" ? "left-4" : "right-4")}
              aria-label={`Open ${s.library} ${pair.label.toLowerCase()}`}
            >
              {logo ? (
                <img
                  src={logo}
                  alt=""
                  width={24}
                  height={24}
                  loading="lazy"
                  decoding="async"
                  className="size-6 rounded-full bg-surface-2 object-cover"
                />
              ) : null}
              <span>{s.library}</span>
            </ComponentLink>
          );
        })}
        <div
          ref={handleRef}
          className="swipe-handle"
          role="slider"
          tabIndex={0}
          aria-label={`Divider between ${pair.left.library} and ${pair.right.library}`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={50}
          aria-orientation="horizontal"
          onPointerDown={(e) => {
            if (e.button !== 0) return;
            stopIntro();
            e.currentTarget.setPointerCapture(e.pointerId);
            const r = frameRef.current?.getBoundingClientRect();
            dragRect.current = r ? { left: r.left, width: r.width } : null;
            setPos(posAt(e.clientX));
          }}
          onPointerMove={(e) => {
            if (!dragRect.current || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
            dragX.current = e.clientX;
            if (dragRaf.current) return;
            dragRaf.current = requestAnimationFrame(() => {
              dragRaf.current = 0;
              if (dragX.current !== null) setPos(posAt(dragX.current));
            });
          }}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onLostPointerCapture={endDrag}
          onKeyDown={(e) => {
            const step = e.shiftKey ? 10 : 4;
            const pos = posRef.current;
            const next = (
              { ArrowLeft: pos - step, ArrowRight: pos + step, Home: 0, End: 100 } as Record<
                string,
                number
              >
            )[e.key];
            if (next === undefined) return;
            e.preventDefault();
            // Stop the intro first: stopping reports its current value, which would undo the key.
            stopIntro();
            setPos(next);
          }}
        >
          <span className="swipe-knob">
            <Icon name="chevronRight" size={14} className="rotate-180" />
            <Icon name="chevronRight" size={14} />
          </span>
        </div>
      </div>
      <div className="mt-6 flex justify-end" data-reveal="" data-reveal-delay="0.1">
        <Link
          to="/compare/$type"
          params={{ type: pair.type }}
          className={button("ghost", "md", "sm:-mr-4.5")}
        >
          Compare all {pair.label.toLowerCase()}
          <Icon name="arrowRight" size={15} />
        </Link>
      </div>
    </section>
  );
}
