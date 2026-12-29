// A picture of a screen, and the running screen that replaces it once it is drawn. The pictures are
// made by tools/kits-demo/scripts/posters.ts: one per theme, with a narrower crop for phones.
import { cn } from "@cc/ui";
import { DEMO_SANDBOX } from "../../lib/kit-demo.ts";
import type { SceneHandle } from "../useScene.ts";

export const posterSrc = (name: string, theme: string, phone = false) =>
  `/media/stage/${name}-${theme}${phone ? "-phone" : ""}.webp`;

export function LiveScreen({
  scene,
  picture,
  alt,
  title,
  width,
  height,
  first = false,
  clear = false,
  onStart,
}: {
  scene: SceneHandle;
  /** The picture's name in public/media/stage. */
  picture: string;
  /** What the picture shows, for someone who can't see it. */
  alt: string;
  /** The screen's name, for its frame and its start button. */
  title: string;
  width: number;
  height: number;
  /** On the first screen: load the picture before anything else. */
  first?: boolean;
  /** The screen has no background, so its picture has to go once it runs. */
  clear?: boolean;
  onStart: () => void;
}) {
  return (
    <>
      {(["dark", "light"] as const).map((theme) => (
        <picture
          key={theme}
          className={cn(
            "home-poster",
            theme === "dark" ? "only-dark" : "only-light",
            clear && scene.ready && "invisible",
          )}
        >
          <source media="(max-width: 39.99rem)" srcSet={posterSrc(picture, theme, true)} />
          <img
            src={posterSrc(picture, theme)}
            alt={alt}
            width={width}
            height={height}
            decoding="async"
            fetchPriority={first && theme === "dark" ? "high" : undefined}
            loading={first && theme === "dark" ? undefined : "lazy"}
          />
        </picture>
      ))}
      {scene.src ? (
        <iframe
          ref={scene.frame}
          src={scene.src}
          title={`${title}, running`}
          sandbox={DEMO_SANDBOX}
          className="home-frame"
          data-ready={scene.ready || undefined}
          tabIndex={scene.ready ? undefined : -1}
        />
      ) : (
        <button
          type="button"
          className="absolute inset-0 cursor-pointer"
          onClick={onStart}
          aria-label={`Run the ${title}`}
        />
      )}
    </>
  );
}
