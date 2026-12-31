// One of Deckle's artworks. The words beside it always say which one it is.
import type { ComponentProps } from "react";
import { PIXELS, type PrintId } from "./data.ts";

export function Print({
  of,
  up,
  ...img
}: {
  of: PrintId;
  /** Lifted off the sheet, with its order. */
  up?: boolean;
} & Pick<ComponentProps<"img">, "style" | "draggable">) {
  return (
    <img
      loading="lazy"
      src={`/media/home/prints/${of}.webp`}
      alt=""
      aria-hidden="true"
      width={PIXELS[of].w}
      height={PIXELS[of].h}
      data-up={up || undefined}
      {...img}
    />
  );
}
