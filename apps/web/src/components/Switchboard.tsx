// The wordmark as a wall of live toggle switches, from one edge of the page to the other
// (lib/switchboard.ts). The canvas has its height from the server, mounts on the client and cleans up
// on unmount.
import { cn } from "@cc/ui";
import { type CSSProperties, useEffect, useMemo, useRef, useState } from "react";
import { site } from "../lib/site.ts";
import { boardSize, mountSwitchboard, wordmarkLines } from "../lib/switchboard.ts";

export function Switchboard({
  words: wordsProp,
  className,
}: {
  /** One word per line; defaults to the site name split at camel-case ("KESAI"). */
  words?: readonly string[];
  className?: string;
}) {
  const key = (wordsProp?.length ? wordsProp : wordmarkLines(site.SITE_NAME)).join("|") || "KESAI";
  const words = useMemo(() => key.split("|"), [key]);
  const { cols, rows } = boardSize(words);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [flipped, setFlipped] = useState(0);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    return mountSwitchboard(el, words, setFlipped);
  }, [words]);

  return (
    <div className={cn("overflow-x-clip", className)}>
      <div className="frame mb-5 flex items-baseline justify-between gap-4 text-sm text-fg-subtle">
        <p>Every switch works</p>
        {flipped > 0 && <p className="tabular-nums">{flipped.toLocaleString("en")} flipped</p>}
      </div>
      <canvas
        ref={canvas}
        className="block h-[calc(var(--rows)*min(100vw/(var(--cols)+4),3.25rem))] w-full cursor-pointer touch-pan-y max-sm:h-[calc(var(--rows)*100vw/(var(--cols)+2))]"
        style={{ "--rows": rows, "--cols": cols } as CSSProperties}
        role="img"
        aria-label={`${words.join(" ")} spelled in toggle switches`}
      />
    </div>
  );
}
