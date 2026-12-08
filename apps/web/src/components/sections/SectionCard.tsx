// One curated section as a gallery card: the top of its screenshot in a fixed crop, then its name,
// where it is from and how hard it is to reuse.
import { cn, Icon } from "@cc/ui";
import { Link } from "@tanstack/react-router";
import type { SectionCard as SectionCardData } from "../../lib/sections.functions.ts";

export const EXTRACTABILITY_LABELS: Record<SectionCardData["extractability"], string> = {
  clean: "Easy to reuse",
  moderate: "Some rework",
  hard: "Hard to reuse",
};

/** How much work reuse takes, as one quiet label. */
export function ExtractabilityBadge({
  level,
  className,
}: {
  level: SectionCardData["extractability"];
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex h-6 shrink-0 items-center rounded-full bg-surface-2 px-2.5 text-2xs font-medium text-fg-muted",
        className,
      )}
    >
      {EXTRACTABILITY_LABELS[level]}
    </span>
  );
}

export function SectionCard({
  section,
  showKind = true,
  eager = false,
}: {
  section: SectionCardData;
  /** Off when every card on screen shares the kind (a filtered gallery, "more of this kind"). */
  showKind?: boolean;
  eager?: boolean;
}) {
  return (
    <Link
      to="/sections/$slug"
      params={{ slug: section.slug }}
      className="group flex min-w-0 flex-col gap-3 rounded-stage outline-none"
    >
      <span className="block rounded-stage bg-surface p-2 shadow-tile transition-[box-shadow,background-color] duration-200 group-hover:bg-surface-2 group-hover:shadow-lift group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-fg">
        <img
          src={section.image}
          alt={`${section.name}, from ${section.siteName}`}
          width={800}
          height={500}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          draggable={false}
          className="aspect-[16/10] w-full rounded-card bg-stage object-cover object-top"
        />
      </span>
      <span className="flex flex-col gap-1 px-1">
        <span className="text-ui font-medium text-pretty text-fg">{section.name}</span>
        <span className="text-meta text-fg-subtle">
          {section.siteName}
          {showKind && `, ${section.kindLabel.toLowerCase()}`}
        </span>
        <span className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <ExtractabilityBadge level={section.extractability} />
          {section.sourceReady && (
            <span className="inline-flex items-center gap-1 text-meta text-fg-muted">
              <Icon name="check" size={13} />
              Source ready
            </span>
          )}
        </span>
      </span>
    </Link>
  );
}
