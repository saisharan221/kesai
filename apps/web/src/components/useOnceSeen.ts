// Runs something once, when most of an element is on screen. Used for demonstrations that play by
// themselves, so it never runs for someone who asked for less motion.
import { type RefObject, useEffect, useRef } from "react";
import { reduceMotion } from "../lib/motion.ts";

export function useOnceSeen(
  el: RefObject<HTMLElement | null>,
  run: () => void,
  {
    when = true,
    threshold = 0.6,
  }: {
    /** Hold off until this is true, such as a frame that still has to load. */
    when?: boolean;
    /** How much of the element has to show. Less for one that is taller than the screen. */
    threshold?: number;
  } = {},
) {
  const latest = useRef(run);
  latest.current = run;
  useEffect(() => {
    const target = el.current;
    if (!when || !target || reduceMotion()) return;
    const seen = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        seen.disconnect();
        latest.current();
      },
      { threshold },
    );
    seen.observe(target);
    return () => seen.disconnect();
  }, [el, when, threshold]);
}
