// A braille display: a row of cells whose pins come up for what the board says.
import { type CSSProperties, useEffect, useRef, useState } from "react";
import { braille } from "./braille.ts";

const CELLS = 40;
const NEXT_LINE = 1500;
/** The pins of a cell as they lie: 1 and 4 at the top, 3 and 6 at the bottom. */
const PINS = [1, 8, 2, 16, 4, 32];

export function Braille({ text }: { text: string }) {
  const row = useRef<HTMLSpanElement>(null);
  const [line, setLine] = useState<number[]>([]);
  useEffect(() => {
    if (!row.current || !text) return;
    // A narrow window has fewer of them (styles/board.css).
    const long = Number(getComputedStyle(row.current).getPropertyValue("--cells")) || CELLS;
    const timers = braille(text, long).map((next, n) =>
      window.setTimeout(() => setLine(next), n * NEXT_LINE),
    );
    return () => {
      for (const timer of timers) window.clearTimeout(timer);
    };
  }, [text]);
  return (
    // Its pins are not the dots Kesai's own design check looks for.
    <span ref={row} className="braille" data-kesai-ignore="">
      {Array.from({ length: CELLS }, (_, cell) => (
        <span
          // biome-ignore lint/suspicious/noArrayIndexKey: a display has its cells where they are.
          key={cell}
          className="braille-cell"
          style={{ "--i": cell } as CSSProperties}
        >
          {PINS.map((pin) => (
            <i key={pin} data-up={((line[cell] ?? 0) & pin) > 0 || undefined} />
          ))}
        </span>
      ))}
    </span>
  );
}
