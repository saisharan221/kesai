// A calendar to tear pages off. Every page is the same month, as another library draws it.
import { type PointerEvent, useEffect, useRef, useState } from "react";
import { reduceMotion } from "../../../lib/motion.ts";
import { track } from "../../../lib/track.ts";
import { useOnceSeen } from "../../useOnceSeen.ts";
import { useNear } from "../examples/useOnScreen.ts";
import { type Pad, pad } from "./moves.ts";
import { LIBRARIES, PAGE } from "./papers.ts";

const pictureOf = (id: string) => `/media/home/calendar-${id}.webp`;

export function Calendar() {
  const box = useRef<HTMLDivElement>(null);
  const stack = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const machine = useRef<Pad>(undefined);
  const near = useNear(box);
  const [at, setAt] = useState(0);
  const [live, setLive] = useState(false);
  const from = useRef<{ x: number; y: number; moved: boolean }>(undefined);
  const used = useRef(false);

  useEffect(() => {
    const [el, page, field] = [box.current, stack.current, canvas.current];
    if (!near || !el || !page || !field) return;
    const place = () => {
      const [a, b, c] = [field, el, page].map((e) => e.getBoundingClientRect()) as [
        DOMRect,
        DOMRect,
        DOMRect,
      ];
      return {
        x: c.left - a.left,
        w: page.clientWidth,
        h: page.clientHeight,
        top: c.top - a.top,
        bottom: b.bottom - a.top - 4,
      };
    };
    let gone = false;
    const again = () => machine.current?.draw();
    const watch = new MutationObserver(again);
    pad(
      field,
      LIBRARIES.map((l) => pictureOf(l.id)),
      place,
    ).then(
      (made) => {
        if (gone || !made) return made?.stop();
        machine.current = made;
        made.show(0, "once");
        setLive(true);
        window.addEventListener("resize", again);
        watch.observe(document.documentElement, { attributeFilter: ["data-theme"] });
      },
      () => undefined,
    );
    return () => {
      gone = true;
      watch.disconnect();
      window.removeEventListener("resize", again);
      machine.current?.stop();
      machine.current = undefined;
    };
  }, [near]);

  const show = (n: number) => {
    if (n === at) return;
    setAt(n);
    machine.current?.show(n, reduceMotion() ? "once" : undefined);
  };
  const next = () => show((at + 1) % LIBRARIES.length);
  const use = () => {
    if (used.current) return;
    used.current = true;
    track("try_screen", { screen: "calendar" });
  };
  // The first page comes off by itself, so that it shows what it is.
  useOnceSeen(
    box,
    () => {
      window.setTimeout(() => {
        if (!used.current) next();
      }, 2600);
    },
    { when: live, threshold: 0.6 },
  );

  const move = (e: PointerEvent) => {
    const f = from.current;
    if (!f) return;
    const [x, y] = [e.clientX - f.x, e.clientY - f.y];
    if (!f.moved && Math.hypot(x, y) < 4) return;
    f.moved = true;
    if (!machine.current?.lift(x, y)) return;
    from.current = undefined;
    next();
  };
  const library = LIBRARIES[at] as (typeof LIBRARIES)[number];

  return (
    <div ref={box} className="pad">
      <i className="slot" />
      <fieldset className="pad-tabs">
        <legend className="sr-only">Library</legend>
        {LIBRARIES.map((l, n) => (
          <button
            key={l.id}
            type="button"
            aria-pressed={n === at}
            onClick={() => {
              use();
              show(n);
            }}
          >
            {l.name}
          </button>
        ))}
      </fieldset>
      <div ref={stack} className="pad-stack">
        <img
          src={pictureOf(library.id)}
          alt={`May 2026 as ${library.name} draws it`}
          width={PAGE.w}
          height={PAGE.h}
          loading="lazy"
        />
      </div>
      <div aria-hidden="true">
        <canvas ref={canvas} />
      </div>
      <i className="pad-band" />
      {/* The names do the same. */}
      <div
        aria-hidden="true"
        className="pad-hand"
        onPointerEnter={(e) => e.pointerType === "mouse" && machine.current?.near(true)}
        onPointerLeave={() => machine.current?.near(false)}
        onPointerDown={(e) => {
          use();
          e.currentTarget.setPointerCapture(e.pointerId);
          from.current = { x: e.clientX, y: e.clientY, moved: false };
        }}
        onPointerMove={move}
        onPointerUp={() => {
          if (from.current && !from.current.moved) next();
          else if (from.current) machine.current?.letGo();
          from.current = undefined;
        }}
        onPointerCancel={() => {
          from.current = undefined;
          machine.current?.letGo();
        }}
      />
    </div>
  );
}
