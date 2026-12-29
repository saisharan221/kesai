import { cn } from "@cc/ui";
import {
  type CloseUp,
  longPicture,
  onDarkPage,
  onPlainPage,
  type PreviewPicture as Picture,
  pictureWidth,
  whiten,
} from "../lib/collage.ts";

/**
 * A preview as a picture, in the theme the page is in: the component in the middle, at its real
 * size when there is room. One that is wide and low runs off the tile instead of shrinking.
 * Captures made on a plain page take on the colour of the tile, so a tile is one surface and not
 * a screenshot on a card.
 */
export function PreviewPicture({
  picture,
  alt,
  zoom = 1.3,
  closeUp,
  eager = false,
  className,
}: {
  picture: Picture;
  alt: string;
  /** How far past its real size a small component may be drawn. */
  zoom?: number;
  /** For a capture that fills the tile: which part of it to show, larger. */
  closeUp?: CloseUp;
  eager?: boolean;
  className?: string;
}) {
  const { light, dark, size, tone, runsOff } = picture;
  // Without a dark capture the light one stands in, on the page it was made on.
  const plain = Boolean(dark) && onPlainPage(tone);
  const blends = Boolean(dark) && onDarkPage(tone);
  const image = (src: string, theme: string, filter?: string) => (
    <img
      src={src}
      alt={alt}
      // Lazy even near the top: the other theme's picture is hidden, and hidden lazy images
      // are never downloaded.
      loading="lazy"
      fetchPriority={eager ? "high" : "auto"}
      decoding="async"
      width={1280}
      height={800}
      draggable={false}
      className={cn(
        "absolute top-1/2 left-1/2 max-w-none -translate-1/2 text-transparent select-none",
        size ? "h-auto" : "size-full object-cover",
        theme,
      )}
      style={{
        filter,
        ...(size && (runsOff ? longPicture(size, runsOff) : { width: pictureWidth(size, zoom) })),
        ...(closeUp && { scale: closeUp.scale, transformOrigin: closeUp.origin }),
      }}
    />
  );
  return (
    <div
      className={cn(
        "relative isolate overflow-hidden [container-type:size]",
        plain ? "bg-white dark:bg-surface" : "tone-stage bg-white",
        className,
      )}
      style={
        plain || !tone
          ? undefined
          : ({
              "--tone-light": tone.light,
              "--tone-dark": blends ? "var(--surface)" : dark ? tone.dark : tone.light,
            } as Record<string, string>)
      }
    >
      {dark ? (
        <>
          {image(light, "dark:hidden", plain ? whiten(tone) : undefined)}
          {image(dark, cn("hidden dark:block", blends && "mix-blend-lighten"))}
        </>
      ) : (
        image(light, "")
      )}
    </div>
  );
}
