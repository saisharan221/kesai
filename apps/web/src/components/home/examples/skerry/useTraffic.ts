// Moves the boats along their crossings, only while someone can see them.
import { type RefObject, useEffect } from "react";
import { reduceMotion } from "../../../../lib/motion.ts";
import { AFLOAT } from "./data.ts";
import { along } from "./geometry.ts";

/** One crossing in the scene takes this long (ms): slow enough that you notice it, not watch it. */
const CROSSING = 110_000;
/** How long a boat lies still before it turns round. */
const TURNAROUND = 5_000;
/** A boat at sea moves less than a pixel in this time, so drawing more often shows nothing. */
const FRAME = 40;

export function useTraffic(svg: RefObject<SVGSVGElement | null>, running: boolean) {
  useEffect(() => {
    const root = svg.current;
    if (!root || !running || reduceMotion()) return;
    const boats = AFLOAT.filter((b) => b.at > 0).flatMap((b) => {
      const g = root.querySelector<SVGGElement>(`[data-boat="${b.vessel}"]`);
      const hull = g?.querySelector<SVGGElement>("[data-hull]");
      const wake = g?.querySelector<SVGPathElement>("[data-wake]");
      return g && hull && wake
        ? [
            {
              g,
              hull,
              wake,
              route: b.route,
              at: b.at as number,
              dir: b.heading === "in" ? -1 : 1,
              rest: 0,
            },
          ]
        : [];
    });
    let last = 0;
    let frame = 0;
    const step = (now: number) => {
      frame = requestAnimationFrame(step);
      if (now - last < FRAME) return;
      const dt = last === 0 ? 0 : Math.min(now - last, 200);
      last = now;
      for (const b of boats) {
        if (b.rest > 0) {
          b.rest -= dt;
          if (b.rest <= 0) b.dir = -b.dir;
          continue;
        }
        b.at = Math.min(1, Math.max(0, b.at + (b.dir * dt) / CROSSING));
        if (b.at === 0 || b.at === 1) b.rest = TURNAROUND;
        const p = along(b.route, b.at);
        b.g.setAttribute("transform", `translate(${p.x.toFixed(2)} ${p.y.toFixed(2)})`);
        b.hull.setAttribute("transform", `rotate(${(p.angle + (b.dir < 0 ? 180 : 0)).toFixed(1)})`);
        // The wake shortens as the boat slows down for the pier.
        b.wake.style.opacity = String(Math.min(1, Math.min(b.at, 1 - b.at) * 9));
      }
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [svg, running]);
}
