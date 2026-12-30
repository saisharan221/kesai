import { type RefObject, useEffect, useState } from "react";

/** Whether something can be seen, so nothing moves for nobody. `share` is how much must show, and
    `margin` is what doesn't count of the window. */
export function useOnScreen(el: RefObject<HTMLElement | null>, share = 0, margin = "0px"): boolean {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const target = el.current;
    if (!target) return;
    const watch = new IntersectionObserver(
      (entries) => {
        setSeen(entries.some((e) => e.isIntersecting && e.intersectionRatio >= share));
      },
      { threshold: share, rootMargin: margin },
    );
    watch.observe(target);
    return () => watch.disconnect();
  }, [el, share, margin]);
  return seen;
}

/** True from when something is less than a screen away: time to get what it needs. */
export function useNear(el: RefObject<HTMLElement | null>): boolean {
  const [near, setNear] = useState(false);
  useEffect(() => {
    const target = el.current;
    if (!target) return;
    const watch = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        watch.disconnect();
        setNear(true);
      },
      { rootMargin: "100% 0px" },
    );
    watch.observe(target);
    return () => watch.disconnect();
  }, [el]);
  return near;
}
