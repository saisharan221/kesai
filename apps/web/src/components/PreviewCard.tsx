import type { CompareEntry } from "@cc/core";
import { Link } from "@tanstack/react-router";
import { LibMark } from "./CompareGrid.tsx";

/** One previewed component in a grid: its thumbnail, library and title. */
export function PreviewCard({
  entry: e,
  showLibrary = true,
  eager = false,
}: {
  entry: CompareEntry;
  showLibrary?: boolean;
  eager?: boolean;
}) {
  const toneStyle = e.tone
    ? ({ "--tone-dark": e.tone.dark, "--tone-light": e.tone.light } as Record<string, string>)
    : undefined;
  // The card image is already 16:10 with the component centred; the plain thumbnail is cropped
  // to the component, so a short one (a marquee, a ticker) would be blown up to fill the tile.
  const image = e.thumbs.card || e.thumbs.light;
  return (
    <Link
      to="/c/$lib/$"
      params={{ lib: e.lib, _splat: e.item }}
      className="group flex min-w-0 flex-col gap-3.5 rounded-card outline-none"
    >
      <div
        className="tone-stage relative aspect-[16/10] overflow-hidden rounded-card bg-stage shadow-tile ring-1 ring-transparent transition-[box-shadow,transform] duration-200 ease-out group-hover:-translate-y-0.5 group-hover:shadow-lift group-hover:ring-line-strong group-focus-visible:ring-2 group-focus-visible:ring-accent group-active:translate-y-0 group-active:shadow-tile motion-reduce:transition-none motion-reduce:group-hover:translate-y-0"
        style={toneStyle}
      >
        {image ? (
          <img
            src={image}
            alt={`${e.library} ${e.title}`}
            loading={eager ? "eager" : "lazy"}
            fetchPriority={eager ? "high" : "auto"}
            decoding="async"
            width={1280}
            height={800}
            className={`size-full object-cover text-transparent ${e.thumbs.card ? "" : "object-top"}`}
          />
        ) : (
          <span className="absolute inset-0 flex items-center justify-center text-meta text-fg-subtle">
            {e.title}
          </span>
        )}
      </div>
      <div className="flex min-w-0 items-center gap-2.5 px-1">
        {showLibrary && <LibMark name={e.library} logo={e.logo} size="sm" />}
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-ui font-medium text-fg">
            {showLibrary ? e.library : e.title}
          </h3>
          <p className="truncate text-meta text-fg-subtle">
            {showLibrary ? e.title : e.adapterLabel}
          </p>
        </div>
      </div>
    </Link>
  );
}
