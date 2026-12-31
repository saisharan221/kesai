// A picture that comes in both themes. The page shows its own and never downloads the other.
import type { ComponentProps } from "react";

const LIGHT = "(prefers-color-scheme: light)";

interface Pair {
  light: string;
  dark: string;
}

interface ThemedPictureProps
  extends Omit<ComponentProps<"img">, "src" | "srcSet" | "loading" | "fetchPriority"> {
  light: string;
  /** Without one, the light picture stands in for both. */
  dark: string | null;
  /** A different crop for some windows: `(max-width: 39.99rem)`. */
  crop?: Pair & { media: string };
  /**
   * The picture its page opens on, one or two to a page: it starts with the page. Which theme that
   * is, only the visitor's system can say this early, so it picks. Whoever chose the other theme on
   * the site gets the second picture, and nobody else downloads that one.
   */
  opening?: boolean;
}

/** A story page's screen, made in both themes and again as a narrower crop for a phone. */
export const screen = (src: string) => ({
  light: `${src}-light.webp`,
  dark: `${src}-dark.webp`,
  crop: {
    media: "(max-width: 39.99rem)",
    light: `${src}-light-phone.webp`,
    dark: `${src}-dark-phone.webp`,
  },
});

export function ThemedPicture({
  light,
  dark,
  crop,
  opening = false,
  alt,
  ...img
}: ThemedPictureProps) {
  const first = { loading: "eager", fetchPriority: "high" } as const;
  if (!dark) return <img src={light} alt={alt} loading="lazy" {...(opening && first)} {...img} />;
  if (opening) {
    const inSystem = (other: boolean) => (
      <picture className={other ? "hidden own-theme:contents" : "contents own-theme:hidden"}>
        {crop && (
          <>
            <source media={`${crop.media} and ${LIGHT}`} srcSet={other ? crop.dark : crop.light} />
            <source media={crop.media} srcSet={other ? crop.light : crop.dark} />
          </>
        )}
        <source media={LIGHT} srcSet={other ? dark : light} />
        <img src={other ? light : dark} alt={alt} loading="lazy" {...(!other && first)} {...img} />
      </picture>
    );
    return (
      <>
        {inSystem(false)}
        {inSystem(true)}
      </>
    );
  }
  // Lazy, because a hidden lazy picture is never downloaded.
  return (
    <>
      <picture className="contents dark:hidden">
        {crop && <source media={crop.media} srcSet={crop.light} />}
        <img src={light} alt={alt} loading="lazy" {...img} />
      </picture>
      <picture className="hidden dark:contents">
        {crop && <source media={crop.media} srcSet={crop.dark} />}
        <img src={dark} alt={alt} loading="lazy" {...img} />
      </picture>
    </>
  );
}
