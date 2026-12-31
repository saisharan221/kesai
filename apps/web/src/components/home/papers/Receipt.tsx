// The papers of a part come out of a slot in the page. They can be torn off, and fall into another.
import { type PointerEvent, useEffect, useRef, useState } from "react";
import { reduceMotion } from "../../../lib/motion.ts";
import { track } from "../../../lib/track.ts";
import { useOnceSeen } from "../../useOnceSeen.ts";
import { useNear } from "../examples/useOnScreen.ts";
import { LICENCE, PAPERS, RECEIPT_W, type Papers as Record } from "./papers.ts";
import { type Printer, printer } from "./printer.ts";

const pictureOf = (id: string) => `/media/home/receipt-${id}.webp`;

export function Receipt() {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const machine = useRef<Printer>(undefined);
  const near = useNear(box);
  const [at, setAt] = useState(0);
  const [live, setLive] = useState(false);
  const from = useRef<number>(undefined);
  const used = useRef(false);

  useEffect(() => {
    const [el, field] = [box.current, canvas.current];
    if (!near || !el || !field) return;
    const place = () => {
      const [a, b] = [field.getBoundingClientRect(), el.getBoundingClientRect()];
      const w = Math.min(RECEIPT_W, el.clientWidth - 24);
      return {
        x: b.left - a.left + (el.clientWidth - w) / 2,
        w,
        top: b.top - a.top + 9,
        bottom: b.bottom - a.top - 4,
      };
    };
    let gone = false;
    const again = () => machine.current?.draw();
    const watch = new MutationObserver(again);
    printer(
      field,
      PAPERS.map((p) => pictureOf(p.id)),
      place,
    ).then(
      (made) => {
        if (gone || !made) return made?.stop();
        machine.current = made;
        if (reduceMotion()) made.print(0, "once");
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

  // The first ones are printed when somebody can see it.
  useOnceSeen(box, () => machine.current?.print(0), { when: live, threshold: 0.45 });

  const print = (n: number) => {
    setAt(n);
    machine.current?.print(n, reduceMotion() ? "once" : undefined);
    if (used.current) return;
    used.current = true;
    track("try_screen", { screen: "papers" });
  };
  const next = () => print((at + 1) % PAPERS.length);
  const pull = (e: PointerEvent) => {
    if (from.current === undefined) return;
    if (!machine.current?.pull(e.clientY - from.current)) return;
    from.current = undefined;
    next();
  };
  const letGo = (e: PointerEvent) => {
    if (from.current === undefined) return;
    const click = e.type === "pointerup" && Math.abs(e.clientY - from.current) < 4;
    from.current = undefined;
    machine.current?.letGo();
    if (click) next();
  };
  const papers = PAPERS[at] as Record;

  return (
    <div className="papers-desk">
      <fieldset className="papers-keys">
        <legend className="sr-only">Whose papers to print</legend>
        {PAPERS.map((p, n) => (
          <button
            key={p.id}
            type="button"
            className="keycap papers-key"
            aria-pressed={n === at}
            aria-label={`${p.name}, ${p.product}`}
            onClick={() => print(n)}
          >
            <span>
              <img
                src={`/media/home/logo-${p.id}.webp`}
                alt=""
                aria-hidden="true"
                width={30}
                height={30}
              />
            </span>
          </button>
        ))}
      </fieldset>
      <div ref={box} className="printer">
        <i className="slot" />
        <i className="slot" />
        <img
          className="printer-still"
          src={pictureOf(papers.id)}
          alt=""
          aria-hidden="true"
          width={RECEIPT_W}
          height={papers.h}
          loading="lazy"
          hidden={live}
        />
        <div aria-hidden="true">
          <canvas ref={canvas} />
        </div>
        {/* The keys do the same. */}
        <div
          aria-hidden="true"
          className="printer-hand"
          onPointerDown={(e) => {
            if (!live) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            from.current = e.clientY;
          }}
          onPointerMove={pull}
          onPointerUp={letGo}
          onPointerCancel={letGo}
        />
      </div>
      <dl className="sr-only" aria-live="polite">
        <dt>Part</dt>
        <dd>{papers.name}</dd>
        <dt>{papers.own ? "From" : "Modelled on"}</dt>
        <dd>{papers.product}</dd>
        <dt>Licence</dt>
        <dd>{LICENCE}</dd>
        <dt>Code</dt>
        <dd>
          {papers.code}
          {!papers.own && `, with no ${papers.product} code in it`}
        </dd>
        <dt>Fixed on the way</dt>
        {papers.fixed.map((fix) => (
          <dd key={fix}>{fix}</dd>
        ))}
      </dl>
    </div>
  );
}
