// "Make it look like yours": the page is cut open onto four sheets of coloured paper, torn, with one
// booking page across all of them. It is the same part four times, in four themes, so a day picked
// in one is picked in the others. Choosing a brand pulls the other sheets out of the window.
import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from "react";
import { reduceMotion } from "../../../lib/motion.ts";
import { track } from "../../../lib/track.ts";
import { useNear, useOnScreen } from "../examples/useOnScreen.ts";
import { Later, later } from "../Later.tsx";
import { WORDMARKS } from "../wordmarks.ts";
import { BRANDS, type Brand } from "./brands.ts";
import { TEAR, TEARS } from "./tears.ts";

const Booker = later(() => import("@cc/kits-demo/booker").then((m) => ({ default: m.Booker })));

/** The four together. */
const TORN = -1;
/** What it shows by itself, and for how long (ms). */
const TOUR = [
  { at: TORN, stays: 2600 },
  { at: 0, stays: 2300 },
  { at: 1, stays: 2300 },
  { at: 2, stays: 2300 },
  { at: 3, stays: 2300 },
  { at: TORN },
] as const satisfies readonly { at: number; stays?: number }[];

const TODAY = new Date(2026, 11, 1);
const OPEN = ["09:00", "09:30", "10:00", "11:00", "11:30", "13:00", "14:30", "15:00", "16:00"];
const times = (day: Date) => (day.getDay() % 6 ? OPEN : []);

export function Brands() {
  const hole = useRef<HTMLDivElement>(null);
  const seen = useOnScreen(hole, 0.6);
  const near = useNear(hole);
  const [picked, setPicked] = useState<number>();
  const [over, setOver] = useState<number>();
  const [stop, setStop] = useState(TOUR.length - 1);
  const [day, setDay] = useState(() => new Date(2026, 11, 15));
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
  const at = picked ?? now?.at ?? TORN;
  const pick = (i: number) => {
    if (picked === undefined) track("try_screen", { screen: "brand" });
    setPicked(i === picked ? TORN : i);
  };
  return (
    <section className="brands" aria-labelledby="brands-title">
      <div className="frame brands-words">
        <h2 id="brands-title" className="section-heading">
          Make it look like yours
        </h2>
        <p className="section-lede">
          One booking page on four <span className="whitespace-nowrap">made-up</span> brands. It
          takes its colours and type from their theme.
        </p>
      </div>
      <div
        className="brands-stage"
        data-at={at === TORN ? "torn" : at}
        data-over={over !== undefined || undefined}
        data-picked={picked !== undefined || undefined}
      >
        <div className="brands-names" data-brand={BRANDS[at]?.id}>
          {BRANDS.map(({ id, name }, i) => (
            <button
              key={id}
              type="button"
              data-brand={id}
              aria-pressed={i === at}
              aria-label={name}
              onClick={() => pick(i)}
              onPointerEnter={(e) => setOver(e.pointerType === "mouse" ? i : undefined)}
              onPointerLeave={() => setOver(undefined)}
            >
              <Wordmark id={id} n={i} />
            </button>
          ))}
        </div>
        <div ref={hole} className="brands-hole">
          <div className="brands-sheets" data-kesai-reproduction="calcom/booker">
            {/* The one on the left lies on top, so it comes last. */}
            {BRANDS.map((brand, n) => (
              <Sheet
                key={brand.id}
                brand={brand}
                n={n}
                at={at}
                leans={at === TORN && over !== undefined ? leansBy(n, over) : 0}
              >
                {near ? (
                  <Later instead={<Picture of={brand} />}>
                    <Booker
                      theme="host"
                      event={brand.event}
                      timezone="Europe/London"
                      today={TODAY}
                      selectedDate={day}
                      onSelectDate={setDay}
                      availability={times}
                      stackedHeight="auto"
                    />
                  </Later>
                ) : (
                  <noscript>
                    <Picture of={brand} />
                  </noscript>
                )}
              </Sheet>
            )).reverse()}
          </div>
          <div className="brands-edge" />
          <div className="brands-edge" data-below />
        </div>
      </div>
    </section>
  );
}

/** The page where it can't run: the same part, in no theme of its own. */
const Picture = ({ of: { look } }: { of: Brand }) => (
  <img src={`/media/home/part-${look}.webp`} alt="" />
);

/** The two tears beside the sheet under the pointer give way to it. */
const leansBy = (n: number, over: number) => (n === over ? 1 : n === over - 1 ? -1 : 0);

/** How much paper there is before a tear: more than any window is wide, or any page of it high. */
const BEFORE = { beside: 4000, below: 2000 };

/** What is left of a sheet when its lines are where it was torn. */
const LEFT = TEARS.map(({ beside, below }) => {
  const [x, y] = [BEFORE.beside - TEAR.at, BEFORE.below - TEAR.at];
  return {
    "--beside": `path("${beside.replace(/^M(\d+)/, (_, first) => `M${Number(first) + x}`)}V${TEAR.long}H0V0z")`,
    "--below": `path("${below.replace(/^M0 (\d+)/, (_, first) => `M0 ${Number(first) + y}`)}H${TEAR.long}V0H0z")`,
  } as CSSProperties;
});

function Sheet({
  brand,
  n,
  at,
  leans,
  children,
}: {
  brand: Brand;
  n: number;
  at: number;
  leans: number;
  children: ReactNode;
}) {
  const left = LEFT[n];
  const gone = left && at !== TORN ? (n < at ? "before" : "after") : undefined;
  const print = (
    // Only the page that fills the window can be used; the others are there to be seen.
    <div className="brands-print" inert={n !== at}>
      {BRANDS.map(({ id }, i) => (
        <Wordmark key={id} id={id} n={i} on={i === n} />
      ))}
      <div className="brands-app">{children}</div>
    </div>
  );
  return (
    <div
      className="brands-sheet"
      data-brand={brand.id}
      data-gone={gone}
      data-now={n === at || undefined}
      style={{ "--leans": leans } as CSSProperties}
    >
      {left ? (
        <>
          <div className="brands-tear" />
          <div className="brands-cut" style={left}>
            {print}
          </div>
        </>
      ) : (
        print
      )}
    </div>
  );
}

function Wordmark({ id, n, on }: { id: Brand["id"]; n: number; on?: boolean }) {
  const { path, size = 1, ...drawn } = WORDMARKS[id];
  const width = drawn.width * size;
  return (
    <svg
      viewBox={`0 -76 ${width} 100`}
      className="brands-wordmark"
      data-on={on || undefined}
      style={{ "--from": `var(--from-${n})`, "--width": width / 100 } as CSSProperties}
      aria-hidden="true"
    >
      <path d={path} transform={`scale(${size})`} fill="currentColor" />
    </svg>
  );
}
