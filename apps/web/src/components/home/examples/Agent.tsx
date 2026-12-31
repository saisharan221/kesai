// What the agent is doing, in a capsule on top of the screen it builds. The steps are a CSS timeline
// (styles/examples.css), in time with the parts as they land; without it only the last one shows.
import { Icon } from "@cc/ui";
import type { CSSProperties } from "react";
import type { Example } from "./example.ts";

const inWords = (names: readonly string[]) =>
  `${names.slice(0, -1).join(", ")} and ${names.at(-1) ?? ""}`;

export function Agent({
  example: { prompt, studied, adds, widths },
  onAgain,
  onDone,
}: {
  example: Example;
  onAgain: () => void;
  onDone: () => void;
}) {
  const wide = Object.fromEntries(widths.map((w, i) => [`--w${i}`, `${w}rem`]));
  return (
    <div className="ex-agent" style={{ ...wide, "--letters": prompt.length } as CSSProperties}>
      <span className="ex-mark" aria-hidden="true">
        <b />
        <b />
      </span>
      <span className="ex-says" aria-hidden="true">
        <span className="ex-say" data-step="ask">
          <span className="ex-typed">{prompt}</span>
        </span>
        <span className="ex-say" data-step="study">
          Studying {inWords(studied.map((s) => s.name))}
          <span className="ex-studied">
            {studied.map((s) => (
              <img
                key={s.id}
                src={`/media/home/logo-${s.id}.webp`}
                alt=""
                aria-hidden="true"
                width={22}
                height={22}
                data-capture={s.capture}
              />
            ))}
          </span>
        </span>
        {adds.map((part, i) => (
          <span key={part} className="ex-say" data-step={`add-${i + 1}`}>
            {part}
          </span>
        ))}
        <span className="ex-say" data-step="check">
          Checking the page
        </span>
        <span
          className="ex-say"
          data-step="done"
          onAnimationEnd={(e) => e.animationName === "ex-say-in" && onDone()}
        >
          Nothing to fix
        </span>
      </span>
      <button type="button" className="ex-again" aria-label="Play it again" onClick={onAgain}>
        <Icon name="reload" size={15} />
      </button>
    </div>
  );
}
