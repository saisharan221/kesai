// One curated product UI screen as a gallery card: 16:10 screenshot crop, screen name, product,
// and compact theme/density badges.
import { cn } from "@cc/ui";
import { Link } from "@tanstack/react-router";
import type { ScreenCard as ScreenCardData } from "../../lib/screens.functions.ts";

export function ScreenCard({
  screen,
  showPattern = true,
  eager = false,
}: {
  screen: ScreenCardData;
  /** Off when every card on screen shares the pattern (a filtered gallery or "more of this pattern"). */
  showPattern?: boolean;
  eager?: boolean;
}) {
  return (
    <Link
      to="/screens/$slug"
      params={{ slug: screen.slug }}
      className="group flex min-w-0 flex-col gap-3 rounded-stage outline-none"
    >
      <span className="block rounded-stage bg-surface p-2 shadow-tile transition-[box-shadow,background-color] duration-200 group-hover:bg-surface-2 group-hover:shadow-lift group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-fg">
        <img
          src={screen.image}
          alt={`${screen.name}, from ${screen.productName}`}
          width={800}
          height={500}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          draggable={false}
          className="aspect-[16/10] w-full rounded-card bg-stage object-cover object-top"
        />
      </span>
      <span className="flex flex-col gap-1 px-1">
        <span className="text-ui font-medium text-pretty text-fg">{screen.name}</span>
        <span className="text-meta text-fg-subtle">
          {screen.productName}
          {showPattern && `, ${screen.patternLabel.toLowerCase()}`}
        </span>
        <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
          <span
            className={cn(
              "inline-flex h-6 shrink-0 items-center rounded-full bg-surface-2 px-2.5 text-2xs font-medium text-fg-muted capitalize",
            )}
          >
            {screen.theme}
          </span>
          <span className="inline-flex h-6 shrink-0 items-center rounded-full bg-surface-2 px-2.5 text-2xs font-medium text-fg-muted capitalize">
            {screen.density}
          </span>
        </span>
      </span>
    </Link>
  );
}
