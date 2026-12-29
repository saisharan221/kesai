// Plane's board, live, moved from the keyboard: the keys under it are real buttons and answer to
// the real keys too. The large line is what the board tells a screen reader, word for word.
import { cn, Icon } from "@cc/ui";
import { type KeyboardEvent, useCallback, useEffect, useId, useRef, useState } from "react";
import { useOnceSeen } from "../useOnceSeen.ts";
import { useScene, useStartNearby, useTried } from "../useScene.ts";
import { LiveScreen } from "./LiveScreen.tsx";

const KEYS = [
  { key: " ", label: "Space, pick up or drop the card" },
  { key: "ArrowLeft", label: "Left arrow, move the card left" },
  { key: "ArrowRight", label: "Right arrow, move the card right" },
] as const;
/** Keys the board understands beyond the ones drawn here. */
const PASSED = new Set<string>([...KEYS.map((k) => k.key), "ArrowUp", "ArrowDown", "Escape"]);

/** Played once when the board comes into view: pick a card up, two columns over, drop it. */
const SHOWN_ONCE = [" ", "ArrowRight", "ArrowRight", " "];

export function Keys() {
  const uid = useId();
  const wrap = useRef<HTMLDivElement>(null);
  const [said, setSaid] = useState("");
  const [down, setDown] = useState<string | null>(null);
  const waiting = useRef<string[]>([]);
  const touched = useRef(false);
  const scene = useScene((m) => {
    if (m.type === "say") setSaid(m.text);
    if (m.type === "point" && m.part) touched.current = true;
  });
  const { frame, src, ready, show, send } = scene;
  const tried = useTried(frame, "board");
  const start = useCallback(() => {
    if (!src) show({ scene: "board" });
  }, [src, show]);
  useStartNearby(wrap, start);

  const press = useCallback(
    (key: string) => {
      setDown(key);
      window.setTimeout(() => setDown((k) => (k === key ? null : k)), 140);
      if (ready) send({ press: key });
      else {
        waiting.current.push(key);
        start();
      }
    },
    [ready, send, start],
  );
  useEffect(() => {
    if (!ready) return;
    for (const key of waiting.current.splice(0)) send({ press: key });
  }, [ready, send]);

  // The one run on its own. Anyone reaching for the board or the keys ends it.
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const latest = useRef(press);
  latest.current = press;
  useOnceSeen(
    wrap,
    () => {
      let step = 0;
      const next = () => {
        const key = SHOWN_ONCE[step++];
        if (!key || touched.current) return;
        latest.current(key);
        timer.current = window.setTimeout(next, 1300);
      };
      timer.current = window.setTimeout(next, 500);
    },
    { when: ready },
  );

  const use = (key: string) => {
    tried();
    touched.current = true;
    press(key);
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (!PASSED.has(e.key) || e.metaKey || e.ctrlKey || e.altKey) return;
    e.preventDefault();
    if (!e.repeat) use(e.key);
  };

  return (
    <section aria-labelledby={`${uid}-title`} className="page-section">
      <div className="frame page-split">
        <h2 id={`${uid}-title`} className="page-heading">
          It works when you use it
        </h2>
        <p className="page-lede">
          Drag a card, or pick it up with Space and move it with the arrow keys.
        </p>
      </div>
      <div ref={wrap} className="home-board">
        <LiveScreen
          scene={scene}
          picture="board"
          alt="A sprint board: cards in columns by state, each with a priority, dates and people"
          title="sprint board"
          width={1720}
          height={480}
          clear
          onStart={() => {
            tried();
            start();
          }}
        />
      </div>
      <div className="frame home-keys-row">
        <div className="min-w-0">
          <p className="text-caption text-fg-muted">A screen reader says</p>
          <p className={cn("home-said", !said && "text-fg-subtle")}>
            {said || "Nothing yet. Press Space."}
          </p>
        </div>
        {/* biome-ignore lint/a11y/noStaticElementInteractions: it passes on the keys its buttons stand for. */}
        <div className="home-keys" onKeyDown={onKeyDown}>
          {KEYS.map((k) => (
            <button
              key={k.key}
              type="button"
              className={cn("home-key", k.key === " " && "home-key-wide")}
              aria-label={k.label}
              data-down={down === k.key || undefined}
              onClick={() => use(k.key)}
            >
              {k.key === " " ? (
                "Space"
              ) : (
                <Icon
                  name="arrowRight"
                  size={20}
                  className={k.key === "ArrowLeft" ? "-scale-x-100" : undefined}
                />
              )}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
