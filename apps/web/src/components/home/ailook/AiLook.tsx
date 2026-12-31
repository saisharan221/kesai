// "Switch off the AI look", one switch per habit. The screen starts as a generator draws it. Each
// switch pulls one habit off it, and with all of them off it is an ordinary, good screen. The habits
// are from Kesai's own list (/design/tells), which the check looks for on a finished page.
import { button } from "@cc/ui";
import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { reduceMotion } from "../../../lib/motion.ts";
import { track } from "../../../lib/track.ts";
import { useOnceSeen } from "../../useOnceSeen.ts";
import { flight, scrapsOf } from "./flight.ts";
import { HABITS, type Habit, TELL_COUNT } from "./habits.ts";
import { Invoices } from "./Invoices.tsx";

const ALL = HABITS.map((h) => h.id);
/** Between one switch and the next (ms): when it plays by itself, and when all are asked for. */
const PACE = { shown: 640, asked: 90 };

export function AiLook() {
  const stage = useRef<HTMLDivElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const air = useRef<HTMLDivElement>(null);
  const slots = useRef<Partial<Record<Habit, HTMLSpanElement | null>>>({});
  const flying = useRef<Partial<Record<Habit, () => void>>>({});
  const timers = useRef<number[]>([]);
  const touched = useRef(false);
  const [on, setOn] = useState<ReadonlySet<Habit>>(() => new Set(ALL));
  const now = useRef(on);

  const stop = () => {
    for (const t of timers.current.splice(0)) window.clearTimeout(t);
  };
  const use = () => {
    if (touched.current) return;
    touched.current = true;
    track("try_screen", { screen: "ai_look" });
  };
  useEffect(() => stop, []);

  const set = (id: Habit, value: boolean) => {
    if (now.current.has(id) === value) return;
    const next = new Set(now.current);
    if (value) next.add(id);
    else next.delete(id);
    const show = (state: ReadonlySet<Habit>) => {
      now.current = state;
      setOn(state);
    };
    const [from, over, slot] = [screen.current, air.current, slots.current[id]];
    if (!from || !over || !slot || reduceMotion()) return show(next);
    flying.current[id]?.();
    let scraps = value ? [] : scrapsOf(from, id);
    if (value) {
      // Where they will be once there is room for them again: go there without moving, and back.
      const was = now.current;
      from.dataset.still = "";
      flushSync(() => show(next));
      scraps = scrapsOf(from, id);
      flushSync(() => show(was));
      from.getBoundingClientRect();
      delete from.dataset.still;
    }
    flying.current[id] = flight(over, scraps, slot.getBoundingClientRect(), value);
    show(next);
  };
  /** Every switch the same way, one after another. */
  const setAll = (value: boolean, pace: number, wait = 0) => {
    stop();
    const order = ALL.filter((id) => now.current.has(id) !== value);
    timers.current = order.map((id, i) => window.setTimeout(() => set(id, value), wait + i * pace));
  };
  // Played once when the screen and its switches are there, unless someone got to one first.
  useOnceSeen(
    stage,
    () => {
      if (!touched.current) setAll(false, PACE.shown, 900);
    },
    { threshold: 0.7 },
  );

  return (
    <section className="ailook" aria-labelledby="ailook-title">
      <div className="frame">
        <div className="ailook-words">
          <h2 id="ailook-title" className="section-heading">
            Switch off the AI look
          </h2>
          <p className="section-lede">
            Kesai checks the finished page for these habits, and your agent fixes what it finds.
          </p>
        </div>
        <div ref={stage} className="ailook-stage" data-lit={on.has("glow") || undefined}>
          <Invoices ref={screen} on={on} />
          <ul className="ailook-switches" aria-label="Habits on the example screen">
            {HABITS.map(({ id, before, word, after }) => (
              <li key={id}>
                <button
                  type="button"
                  role="switch"
                  aria-checked={on.has(id)}
                  className="ailook-switch"
                  onClick={() => {
                    use();
                    stop();
                    set(id, !now.current.has(id));
                  }}
                >
                  <span
                    ref={(el) => {
                      slots.current[id] = el;
                    }}
                    className="ailook-slot"
                  />
                  <span className="ailook-name">
                    <span>{before}</span>
                    <b>{word}</b>
                    <span>{after}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <div
            ref={air}
            className="ailook-air"
            aria-hidden="true"
            data-kesai-reproduction="the AI look"
          />
        </div>
        <div className="ailook-actions">
          <button
            type="button"
            className={button("primary", "md", "min-w-32")}
            onClick={() => {
              use();
              setAll(on.size === 0, PACE.asked);
            }}
          >
            {on.size ? `Fix all ${on.size}` : "Bring it back"}
          </button>
          <Link to="/design/tells" className={button("secondary", "md")}>
            See all {TELL_COUNT}
          </Link>
        </div>
      </div>
    </section>
  );
}
