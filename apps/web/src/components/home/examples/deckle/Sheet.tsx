// The sheet on the printer: today's prints as they lie on the paper. They come out in colour from
// under the print bar, the rest is still a plan. Picking a print picks its order.
import { type CSSProperties, type MouseEvent, useEffect } from "react";
import { reduceMotion } from "../../../../lib/motion.ts";
import { done, measure, PLACED, PRINTS, SHEET } from "./data.ts";

/** The bar glides on by this much (cm) in this time (ms, as in deckle.css), without a stop between. */
const STEP = { cm: 3, ms: 1500 };

const percent = (cm: number, of: number) => `${((cm / of) * 100).toFixed(3)}%`;
const places = PLACED.map((p) => {
  const { w, h } = measure(p.size);
  return {
    ...p,
    w,
    h,
    id: `${p.x}-${p.y}`,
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
  /** The bar goes on. */
  onPrint: (next: (cm: number) => number) => void;
  onChoose: (order: string) => void;
}) {
  const over = at >= SHEET.w;
  const prints = running && !over;
  useEffect(() => {
    if (!prints || reduceMotion()) return;
    const on = () => onPrint((cm) => Math.min(SHEET.w, cm + STEP.cm));
    on();
    const timer = window.setInterval(on, STEP.ms);
    return () => window.clearInterval(timer);
  }, [prints, onPrint]);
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
          style={{ "--dk-at": at / SHEET.w } as CSSProperties}
          onClick={pick}
        >
          <div className="dk-face" aria-hidden="true">
            <div className="dk-plan">
              {places.map((p) => (
                <span key={p.id} style={p.style} data-up={p.order === chosen || undefined}>
                  {p.h > 25 && (
                    <small
                      data-narrow={p.w < 40 || undefined}
                      style={{ "--x": p.x / SHEET.w } as CSSProperties}
                    >
                      <b>{PRINTS[p.print]}</b>
                      <span>{p.size}</span>
                    </small>
                  )}
                </span>
              ))}
            </div>
            {/* The printed end of the sheet, cut off where the bar is. */}
            <div className="dk-ink">
              <div>
                {places.map((p) => (
                  <img
                    key={p.id}
                    loading="lazy"
                    src={`/media/home/prints/${p.print}.webp`}
                    alt=""
                    style={p.style}
                    data-up={p.order === chosen || undefined}
                    draggable={false}
                  />
                ))}
              </div>
            </div>
          </div>
          <span className="dk-head" aria-hidden="true">
            <i />
          </span>
        </div>
      </div>
    </section>
  );
}
