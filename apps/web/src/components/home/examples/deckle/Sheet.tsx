// The sheet on the printer: today's prints as they lie on the paper. What the printer has passed is
// in colour, the rest is still a plan. Picking a print picks its order.
import { type CSSProperties, type MouseEvent, useEffect, useState } from "react";
import { reduceMotion } from "../../../../lib/motion.ts";
import { done, measure, PLACED, PRINTS, SHEET } from "./data.ts";

/** Every pass of the carriage prints this much (cm). */
const PASS = 1.6;

const percent = (cm: number, of: number) => `${((cm / of) * 100).toFixed(3)}%`;
const places = PLACED.map((p) => {
  const { w, h } = measure(p.size);
  return {
    ...p,
    w,
    h,
    style: {
      left: percent(p.x, SHEET.w),
      top: percent(p.y, SHEET.h),
      width: percent(w, SHEET.w),
      height: percent(h, SHEET.h),
    } satisfies CSSProperties,
  };
});

export function Sheet({
  at,
  chosen,
  running,
  onPrint,
  onChoose,
}: {
  /** How much of the sheet is printed (cm). */
  at: number;
  chosen: string;
  running: boolean;
  /** One more pass is done. */
  onPrint: (cm: number) => void;
  onChoose: (order: string) => void;
}) {
  const [still, setStill] = useState(true);
  useEffect(() => setStill(reduceMotion()), []);
  const over = at >= SHEET.w;
  const pick = (e: MouseEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - box.left) / box.width) * SHEET.w;
    const y = ((e.clientY - box.top) / box.height) * SHEET.h;
    const hit = places.find((p) => x >= p.x && x <= p.x + p.w && y >= p.y && y <= p.y + p.h);
    if (hit) onChoose(hit.order);
  };
  return (
    <section aria-label="On the printer" className="dk-part dk-printer ex-part" data-lands={1}>
      <div className="dk-printer-head">
        <span className="dk-title">Sheet 2</span>
        <span>
          {done(at)} of {PLACED.length} printed
        </span>
        <span className="dk-until">{over ? "Done" : "Done at 14:52"}</span>
      </div>
      <div className="dk-table">
        {/* The orders below do the same for the keyboard. */}
        {/* biome-ignore lint/a11y/noStaticElementInteractions lint/a11y/useKeyWithClickEvents: see above */}
        <div
          className="dk-paper"
          style={{ "--dk-at": percent(at, SHEET.w) } as CSSProperties}
          onClick={pick}
        >
          <div className="dk-plan" aria-hidden="true">
            {places.map((p) => (
              <span key={p.x * 100 + p.y} style={p.style}>
                {p.h > 25 && (
                  <small
                    data-narrow={p.w < 40 || undefined}
                    style={{ "--x": p.style.left } as CSSProperties}
                  >
                    <b>{PRINTS[p.print]}</b>
                    <span>{p.size}</span>
                  </small>
                )}
              </span>
            ))}
          </div>
          <div className="dk-ink" aria-hidden="true">
            {places.map((p) => (
              <img
                key={p.x * 100 + p.y}
                loading="lazy"
                src={`/media/home/prints/${p.print}.webp`}
                alt=""
                style={p.style}
                draggable={false}
              />
            ))}
          </div>
          <div className="dk-picked" aria-hidden="true">
            {places
              .filter((p) => p.order === chosen)
              .map((p) => (
                <span key={p.x * 100 + p.y} style={p.style} />
              ))}
          </div>
          <span className="dk-gantry" aria-hidden="true">
            <i
              data-runs={(running && !still && !over) || undefined}
              onAnimationIteration={() => onPrint(Math.min(SHEET.w, at + PASS))}
            />
          </span>
        </div>
      </div>
    </section>
  );
}
