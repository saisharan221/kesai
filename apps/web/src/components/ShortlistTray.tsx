import { Icon } from "@cc/ui";
import { Link, useRouterState } from "@tanstack/react-router";
import { isPlatformPath } from "../lib/nav.ts";
import { shortlist, shortlistSearch } from "../lib/store.ts";

/** The shortlist and its count, floating over the catalogue once something is starred. Only where
 *  the header has no room for its star and there is no sidebar. */
export function ShortlistTray() {
  const ids = shortlist.use();
  const pathname = useRouterState({ select: (s) => s.location.pathname });
  if (!ids.length || !isPlatformPath(pathname) || pathname.startsWith("/shortlist")) return null;
  return (
    <Link
      to="/shortlist"
      search={shortlistSearch(ids)}
      data-tray
      // Under the header, so its open menu covers it.
      className="fixed right-4 bottom-4 z-30 flex h-12 items-center gap-2.5 rounded-full bg-surface-2 px-4 text-sm font-medium text-fg shadow-pop animate-[pop-in_0.3s_var(--ease-bounce)] lg:hidden"
    >
      <Icon name="star" size={16} filled className="text-star" />
      Shortlist
      <span className="font-mono text-meta text-fg-muted tabular-nums">{ids.length}</span>
    </Link>
  );
}
