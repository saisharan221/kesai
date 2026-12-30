// "Then it installs the code": one real part, taken apart into the sheets it is made of. It lies
// closed until the section is on screen. Then it comes apart and shows one sheet after the other,
// until the visitor picks one.
import {
  type ComponentType,
  type CSSProperties,
  type PointerEvent,
  useEffect,
  useRef,
  useState,
} from "react";
import { reduceMotion } from "../../../lib/motion.ts";
import { useNear, useOnScreen } from "../examples/useOnScreen.ts";
import { OUTLINES, SHEET } from "./outlines.ts";
import {
  Code,
  CodeUnder,
  Finished,
  Keys,
  KeysOver,
  KeysUnder,
  Licence,
  Sheet,
  States,
  StatesOver,
} from "./sheets.tsx";

interface Layer {
  name: string;
  lesson: string;
  Drawing: ComponentType<{ near: boolean }>;
  Under?: ComponentType;
  Over?: ComponentType;
}
const SHEETS: readonly Layer[] = [
  { name: "The finished part", lesson: "Runs before you wire anything", Drawing: Finished },
  {
    name: "Its states",
    lesson: "Open, closed, hover, focus, picked",
    Drawing: States,
    Over: StatesOver,
  },
  {
    name: "Its keys",
    lesson: "By the day, the week and the month",
    Drawing: Keys,
    Under: KeysUnder,
    Over: KeysOver,
  },
  {
    name: "Its code and test",
    lesson: "Two files in your project",
    Drawing: Code,
    Under: CodeUnder,
  },
  { name: "Its licence", lesson: "Shown before anything is installed", Drawing: Licence },
];

/** All of them at once, apart from each other. */
const APART = -1;
/** What it shows by itself, and for how long (ms). */
const TOUR = [
  { at: 0, stays: 1500 },
  { at: APART, stays: 2400 },
  { at: 1, stays: 3700 },
  { at: 2, stays: 4300 },
  { at: 3, stays: 4000 },
  { at: 4, stays: 2800 },
  { at: APART },
] as const satisfies readonly { at: number; stays?: number }[];

export function Apart() {
  const stage = useRef<HTMLDivElement>(null);
  const seen = useOnScreen(stage, 0.55);
  const near = useNear(stage);
  const [picked, setPicked] = useState<number>();
  // Without a script, or for someone who asked for less motion, it is apart from the start.
  const [stop, setStop] = useState(TOUR.length - 1);
  useEffect(() => {
    if (!reduceMotion()) setStop(0);
  }, []);
  const now = TOUR[stop];
  const stays = now && "stays" in now ? now.stays : undefined;
  useEffect(() => {
    if (!seen || stays === undefined || picked !== undefined) return;
    const timer = window.setTimeout(() => setStop(stop + 1), stays);
    return () => window.clearTimeout(timer);
  }, [seen, stays, picked, stop]);
  const at = picked ?? now?.at ?? APART;
  /** The pile leans a little towards the pointer. */
  const lean = (e: PointerEvent<HTMLElement>) => {
    if (e.pointerType !== "mouse") return;
    const { left, top, width, height } = e.currentTarget.getBoundingClientRect();
    stage.current?.style.setProperty("--lean-x", ((e.clientX - left) / width - 0.5).toFixed(3));
    stage.current?.style.setProperty("--lean-y", ((e.clientY - top) / height - 0.5).toFixed(3));
  };
  return (
    <section className="apart" aria-labelledby="apart-title" onPointerMove={lean}>
      <div className="frame apart-frame">
        <div className="apart-head">
          <h2 id="apart-title" className="section-heading">
            Then it installs the code
          </h2>
          <p className="section-lede">
            Each part comes whole: its states, its keys, a test and a licence.
          </p>
        </div>
        <div
          ref={stage}
          className="apart-stage"
          data-at={at === APART ? "apart" : at}
          data-seen={seen || undefined}
        >
          <div className="apart-pile">
            <div className="apart-ground" />
            {SHEETS.map(({ name, Drawing, Under, Over }, i) => (
              <div
                key={name}
                className="apart-sheet"
                data-n={i}
                data-is={i < at ? "away" : i === at ? "top" : undefined}
                style={{ "--i": i } as CSSProperties}
              >
                <Sheet n={i} under={Under && <Under />} over={Over && <Over />}>
                  <Drawing near={near} />
                </Sheet>
              </div>
            ))}
          </div>
        </div>
        <ul className="apart-list">
          {SHEETS.map(({ name, lesson }, i) => (
            <li key={name}>
              <button
                type="button"
                className="apart-choice"
                aria-pressed={i === at}
                onClick={() => setPicked(i)}
              >
                <svg
                  className="apart-swatch"
                  data-n={i}
                  viewBox={`0 0 ${SHEET.w * 2} ${SHEET.h * 2}`}
                  aria-hidden="true"
                >
                  <path d={OUTLINES[4]} />
                </svg>
                <span>
                  <span className="studied-name">{name}</span>
                  <span className="studied-lesson">{lesson}</span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
