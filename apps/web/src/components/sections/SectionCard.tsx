// One curated section as a gallery card: the top of its screenshot in a fixed crop, then its name,
// where it is from and how hard it is to reuse.
import { Link } from "@tanstack/react-router";
import type { SectionCard as SectionCardData } from "../../lib/sections.functions.ts";
import { EXTRACTABILITY_LABELS } from "../../lib/sections.ts";
import { Unbroken } from "../Unbroken.tsx";

export function SectionCard({
  section,
  eager = false,
  opening = false,
}: {
  section: SectionCardData;
  eager?: boolean;
  /** The picture its page opens on. */
  opening?: boolean;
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
          fetchPriority={opening ? "high" : undefined}
          decoding="async"
          draggable={false}
          className="aspect-[16/10] w-full rounded-card bg-stage object-cover object-top"
        />
      </span>
      <span className="flex flex-col gap-1 px-1">
        <span className="text-ui font-medium text-pretty text-fg">
          <Unbroken>{section.name}</Unbroken>
        </span>
        <span className="text-meta text-fg-muted">{section.siteName}</span>
        <span className="text-meta text-fg-subtle">
          {EXTRACTABILITY_LABELS[section.extractability]}
          {section.sourceReady && ", source ready"}
        </span>
      </span>
    </Link>
  );
}
