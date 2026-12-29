// A component type as a card: a few libraries' versions on one surface, arranged the way that type
// of component fits, with the type's name and how many libraries have one.
import { cn } from "@cc/ui";
import { Link } from "@tanstack/react-router";
import type { Collage } from "../lib/catalog.server.ts";
import { onPlainPage, picturePlacement, whiten } from "../lib/collage.ts";
import { PreviewPicture } from "./PreviewPicture.tsx";

export interface TypeCardProps {
  type: string;
  label: string;
  /** Libraries with one. */
  count: number;
  collage: Collage;
  /** Where the card leads: the type's compare page (default) or its components page. */
  to?: "compare" | "components";
  eager?: boolean;
}

const GRID: Record<Collage["layout"], string> = {
  quad: "grid-cols-2 grid-rows-2",
  rows: "grid-cols-1 grid-rows-2",
  columns: "grid-cols-2 grid-rows-1",
  single: "grid-cols-1 grid-rows-1",
  whole: "grid-cols-1 grid-rows-1",
};

export function TypeCard({
  type,
  label,
  count,
  collage: { layout, tiles, closeUp },
  to = "compare",
  eager = false,
}: TypeCardProps) {
  const [first] = tiles;
  return (
    <Link
      to={to === "components" ? "/components/$type" : "/compare/$type"}
      params={{ type }}
      className="group flex flex-col rounded-card outline-offset-4"
      data-type={type}
    >
      <div className="relative aspect-[16/10] overflow-hidden rounded-card bg-white shadow-tile transition-[box-shadow,translate] duration-300 ease-out group-hover:-translate-y-0.5 group-hover:shadow-lift motion-reduce:group-hover:translate-y-0 dark:bg-surface">
        {!first ? (
          <span className="absolute inset-0 flex items-center justify-center text-meta text-fg-subtle">
            {label}
          </span>
        ) : layout === "single" ? (
          <Crop tile={first} label={label} eager={eager} />
        ) : layout === "whole" ? (
          <PreviewPicture
            picture={{ ...first.picture, size: null }}
            alt={`${first.library} ${label.toLowerCase()}`}
            closeUp={closeUp}
            eager={eager}
            className="size-full"
          />
        ) : (
          <div className={cn("grid size-full p-3", GRID[layout])}>
            {tiles.map((t) => (
              <PreviewPicture
                key={t.id}
                picture={t.picture}
                alt={`${t.library} ${label.toLowerCase()}`}
                zoom={1}
                eager={eager}
              />
            ))}
          </div>
        )}
      </div>
      <div className="mt-3 flex items-baseline gap-3 px-1 sm:mt-3.5">
        <h3 className="min-w-0 flex-1 truncate text-ui font-medium text-fg">{label}</h3>
        <span className="shrink-0 text-meta text-fg-subtle tabular-nums">
          {count.toLocaleString("en")} {count === 1 ? "library" : "libraries"}
        </span>
      </div>
    </Link>
  );
}

/** One large component, big enough to read, running off the card's right and bottom edges. */
function Crop({
  tile,
  label,
  eager,
}: {
  tile: Collage["tiles"][number];
  label: string;
  eager: boolean;
}) {
  const { light, dark, size, tone } = tile.picture;
  const at = size ? picturePlacement(size, 28) : null;
  const filter = onPlainPage(tone) ? whiten(tone) : undefined;
  return ([light, dark] as const).map((src, i) => (
    <img
      key={src}
      src={src}
      alt={`${tile.library} ${label.toLowerCase()}`}
      loading="lazy"
      fetchPriority={eager ? "high" : "auto"}
      decoding="async"
      width={1280}
      height={800}
      draggable={false}
      className={cn(
        "absolute h-auto max-w-none text-transparent select-none",
        i === 0 ? "dark:hidden" : "hidden mix-blend-lighten dark:block",
      )}
      style={{ ...at, ...(i === 0 && { filter }) }}
    />
  ));
}
