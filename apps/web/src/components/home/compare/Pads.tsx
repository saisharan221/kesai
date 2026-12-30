// Two pads of paper side by side: a component, as one library draws it and as another. A page comes
// off for the next library; for another component one comes off of each.
import { type PointerEvent, useEffect, useRef, useState } from "react";
import { reduceMotion } from "../../../lib/motion.ts";
import { useNear } from "../examples/useOnScreen.ts";
import { type Pads as Machine, pads } from "./leaves.ts";
import { DRAWN, type Library, PAGE, type Part, pageOf } from "./parts.ts";

const after = (libraries: readonly Library[], library: Library) =>
  libraries[(libraries.indexOf(library) + 1) % libraries.length] as Library;

export function Pads({
  part,
  onUse,
  onLive,
}: {
  part: Part;
  onUse: () => void;
  /** Once the pages can come off. */
  onLive: () => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const machine = useRef<Machine>(undefined);
  const near = useNear(box);
  const [live, setLive] = useState(false);
  const from = useRef<{ x: number; y: number; moved: boolean }>(undefined);
  // The library somebody chose stays for the next component, if it has that one.
  const [chosen, setChosen] = useState<readonly Library[]>([]);
  const on = part.pads.map((libraries, n) => {
    const kept = chosen[n];
    return kept && libraries.includes(kept) ? kept : (libraries[0] as Library);
  });
  const told = useRef(onLive);
  told.current = onLive;

  useEffect(() => {
    const [el, field] = [box.current, canvas.current];
    if (!near || !el || !field) return;
    const stacks = [...el.querySelectorAll<HTMLElement>(".pads-one")];
    const made = pads(field, () => {
      const [a, b] = [field.getBoundingClientRect(), el.getBoundingClientRect()];
      return stacks.map((stack) => {
        const { left, top, width: w, height: h } = stack.getBoundingClientRect();
        return w
          ? { x: left - a.left, w, h, top: top - a.top, bottom: b.bottom - a.top - 4 }
          : undefined;
      });
    });
    if (!made) return;
    machine.current = made;
    setLive(true);
    told.current();
    const again = () => made.draw();
    const watch = new MutationObserver(again);
    window.addEventListener("resize", again);
    watch.observe(document.documentElement, { attributeFilter: ["data-theme"] });
    return () => {
      watch.disconnect();
      window.removeEventListener("resize", again);
      made.stop();
      machine.current = undefined;
      setLive(false);
    };
  }, [near]);

  // Whatever changed comes off: the pad on the left first.
  const pages = on.map((library, n) => [
    pageOf(part.type, library),
    pageOf(part.type, after(part.pads[n] as readonly Library[], library)),
  ]);
  const shown = useRef<readonly (string | undefined)[]>([]);
  const wanted = JSON.stringify(pages);
  useEffect(() => {
    if (!live) {
      shown.current = [];
      return;
    }
    const now = JSON.parse(wanted) as [string, string][];
    const other = now.map(([page], n) => page !== shown.current[n]);
    const both = other.every(Boolean);
    for (const [n, [page, next]] of now.entries())
      if (other[n])
        machine.current?.show(n, page, next, { once: reduceMotion(), after: both ? n * 0.09 : 0 });
    shown.current = now.map(([page]) => page);
  }, [live, wanted]);

  const next = (n: number) => {
    onUse();
    setChosen(on.map((l, i) => (i === n ? after(part.pads[i] as readonly Library[], l) : l)));
  };
  const move = (e: PointerEvent, n: number) => {
    const f = from.current;
    if (!f) return;
    const [x, y] = [e.clientX - f.x, e.clientY - f.y];
    if (!f.moved && Math.hypot(x, y) < 4) return;
    f.moved = true;
    if (!machine.current?.lift(n, x, y)) return;
    from.current = undefined;
    next(n);
  };

  return (
    <div ref={box} className="pads">
      {on.map((library, n) => (
        <div key={n} className="pads-one">
          <img
            src={pageOf(part.type, library)}
            alt={`${part.name} in ${DRAWN[library]}`}
            width={PAGE.w}
            height={PAGE.h}
            loading="lazy"
          />
          <button
            type="button"
            aria-label={`${DRAWN[library]}. Show the next library`}
            onPointerEnter={(e) => e.pointerType === "mouse" && machine.current?.near(n, true)}
            onPointerLeave={() => machine.current?.near(n, false)}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              from.current = { x: e.clientX, y: e.clientY, moved: false };
            }}
            onPointerMove={(e) => move(e, n)}
            onPointerUp={() => {
              if (from.current?.moved) machine.current?.letGo(n);
            }}
            onPointerCancel={() => {
              from.current = undefined;
              machine.current?.letGo(n);
            }}
            onClick={(e) => {
              // A page that was pulled at has either come off by now or was put back.
              const pulled = e.detail > 0 && from.current?.moved !== false;
              from.current = undefined;
              if (!pulled) next(n);
            }}
          />
        </div>
      ))}
      <i className="slot" />
      <div aria-hidden="true">
        <canvas ref={canvas} />
      </div>
      <i className="pads-band" />
    </div>
  );
}
