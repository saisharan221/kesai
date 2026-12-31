// A menu that scrolls by itself, a list beside the page or a row of chips above it, keeps its
// current entry in view. It never scrolls the page.
import { useRouter } from "@tanstack/react-router";
import { type RefObject, useEffect } from "react";

/** What the fades at the ends of a menu take of it (styles/app.css: .runs-out, chip-row). */
const FADE = 40;

export function useKeepInView(
  menu: RefObject<HTMLElement | null>,
  current: string | undefined,
  behavior: ScrollBehavior = "auto",
) {
  const router = useRouter();
  useEffect(() => {
    const look = () => {
      const box = menu.current;
      const entry = box?.querySelector("[aria-current]:not([aria-current=false])");
      if (!box || !entry) return;
      const outer = box.getBoundingClientRect();
      const inner = entry.getBoundingClientRect();
      const across = box.scrollWidth > box.clientWidth;
      const from = across ? inner.left - outer.left : inner.top - outer.top;
      const size = across ? inner.width : inner.height;
      const room = across ? box.clientWidth : box.clientHeight;
      if (from >= FADE && from + size <= room - FADE) return;
      const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
      box.scrollBy({
        [across ? "left" : "top"]: from + size / 2 - room / 2,
        behavior: calm ? "auto" : behavior,
      });
    };
    look();
    // Once a page has rendered, the router puts its menus back where they were on the last one.
    return router.subscribe("onRendered", look);
  }, [menu, current, behavior, router]);
}
