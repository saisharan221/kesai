// A component type as a card: a few libraries' versions on one surface, arranged the way that type
// of component fits, with the type's name and how many there are of it.
import { midSentence } from "@cc/core";
import { cn } from "@cc/ui";
import { Link } from "@tanstack/react-router";
import type { CSSProperties } from "react";
import type { Collage } from "../lib/catalog.server.ts";
import { onPlainPage, picturePlacement, whiten } from "../lib/collage.ts";
import { PreviewPicture } from "./PreviewPicture.tsx";
import { ThemedPicture } from "./ThemedPicture.tsx";

export interface TypeCardProps {
  type: string;
  label: string;
  /** How many there are: "35 libraries". */
  fact: string;
  collage: Collage;
  /** Where the card leads: the type's compare page (default) or its components page. */
  to?: "compare" | "components";
  /** Its pictures are among the ones the page opens on. */
  opening?: boolean;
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
  fact,
  collage: { layout, tiles, closeUp },
  to = "compare",
  opening = false,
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
          <Crop tile={first} label={label} opening={opening} />
        ) : layout === "whole" ? (
          <PreviewPicture
            picture={{ ...first.picture, size: null }}
            alt={`${first.library} ${midSentence(label)}`}
            closeUp={closeUp}
            opening={opening}
            className="size-full"
          />
        ) : (
          <div className={cn("grid size-full p-3", GRID[layout])}>
            {tiles.map((t) => (
              <PreviewPicture
                key={t.id}
                picture={t.picture}
                alt={`${t.library} ${midSentence(label)}`}
                zoom={1}
                opening={opening}
              />
            ))}
          </div>
        )}
      </div>
      <div className="mt-3 flex flex-wrap items-baseline gap-x-2.5 px-1 sm:mt-3.5">
        <h3 className="text-ui font-medium text-fg">{label}</h3>
        <span className="text-meta text-fg-subtle">{fact}</span>
      </div>
    </Link>
  );
}

/** One large component, big enough to read, running off the card's right and bottom edges. */
function Crop({
  tile,
  label,
  opening,
}: {
  tile: Collage["tiles"][number];
  label: string;
  opening: boolean;
}) {
  const { light, dark, size, tone } = tile.picture;
  const at = size ? picturePlacement(size, 28) : null;
  const plain = onPlainPage(tone);
  return (
    <ThemedPicture
      light={light}
      dark={dark}
      opening={opening}
      alt={`${tile.library} ${midSentence(label)}`}
      decoding="async"
      width={1280}
      height={800}
      draggable={false}
      className={cn(
        "absolute h-auto max-w-none text-transparent select-none dark:mix-blend-lighten",
        plain && "[filter:var(--whiten)] dark:[filter:none]",
      )}
      style={{ ...at, ...(plain && { "--whiten": whiten(tone) }) } as CSSProperties}
    />
  );
}
