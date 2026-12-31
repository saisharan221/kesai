// "On this page" tracking shared by the long pages: the id of the section crossing a band near the
// top of the viewport, and the first one again at the top of the page.
import { useEffect, useState } from "react";

export function useActiveId(ids: readonly string[], rootMargin = "-20% 0px -70% 0px"): string {
  const [active, setActive] = useState<string>(ids[0] ?? "");
  const key = ids.join(",");
  useEffect(() => {
    if (typeof IntersectionObserver !== "function") return;
    const crossing = new Set<Element>();
    const top = () => {
      if (!crossing.size && scrollY < innerHeight / 2) setActive(ids[0] ?? "");
    };
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) crossing[e.isIntersecting ? "add" : "delete"](e.target);
        const hit = entries.find((e) => e.isIntersecting);
        if (hit) setActive(hit.target.id);
        else top();
      },
      { rootMargin },
    );
    for (const id of ids) {
      const el = document.getElementById(id);
      if (el) io.observe(el);
    }
    // From the end of the page straight back to its top, nothing crosses the band on the way.
    addEventListener("scroll", top, { passive: true });
    return () => {
      io.disconnect();
      removeEventListener("scroll", top);
    };
  }, [key, rootMargin]);
  return active;
}
