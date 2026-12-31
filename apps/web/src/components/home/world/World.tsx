// The landscape behind the first screen and the studies (world.ts), and what those two sections know
// about it. Where it never runs, pictures of the same landscape stand in for it.
import {
  createContext,
  type ReactNode,
  type RefObject,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { reduceMotion } from "../../../lib/motion.ts";
import type { World as Flight } from "./world.ts";

/**
 * `live` once the canvas draws the landscape, `still` where it never will: on a phone, without
 * WebGL2 and for someone who asked for less motion. Then the pictures of it show.
 */
export type WorldState = "live" | "still" | undefined;

interface Landscape {
  state: WorldState;
  /** The app on the first screen: the page is cut open above and beside it. */
  app: RefObject<HTMLDivElement | null>;
  /** Where the chosen study lies. */
  stage: RefObject<HTMLDivElement | null>;
  /** What is said about the studies. */
  words: RefObject<HTMLDivElement | null>;
  /** Look at this study. */
  go: (study: number) => void;
  /** The agent reads this screen now (its place in places.ts), or none of them. */
  read: (screen: number | null) => void;
}

const Context = createContext<Landscape | null>(null);

export function useWorld(): Landscape {
  const world = useContext(Context);
  if (!world) throw new Error("useWorld needs a <World> around it");
  return world;
}

/** Whether the camera may fly: not on a phone, nor for someone who asked for less motion. */
const mayFly = () =>
  typeof window !== "undefined" && matchMedia("(min-width: 48rem)").matches && !reduceMotion();

/** Its script, or nothing if it didn't come. */
const load = () => import("./world.ts").catch(() => null);
// Asked for as soon as the page's script runs, so the page opens while the agent is still reading.
const early = mayFly() ? load() : undefined;

/** What the first screen opens onto, where the camera doesn't fly (scripts/world-pictures.ts). */
function Opening() {
  return (
    <div className="world-picture" aria-hidden="true">
      {(["dark", "light"] as const).map((theme) => (
        <picture key={theme} className={`only-${theme}`}>
          <source
            media="(min-width: 48rem)"
            srcSet={`/media/home/opening-${theme}.webp`}
            width={2400}
            height={2110}
          />
          <img
            src={`/media/home/opening-${theme}-phone.webp`}
            alt=""
            aria-hidden="true"
            width={1440}
            height={600}
            loading="lazy"
            decoding="async"
            draggable={false}
          />
        </picture>
      ))}
    </div>
  );
}

export function World({ children }: { children: ReactNode }) {
  const page = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const app = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const words = useRef<HTMLDivElement>(null);
  const flight = useRef<Flight | null>(null);
  // Read when the flight starts, which can be after the visitor has already picked a study.
  const at = useRef(0);
  const [state, setState] = useState<WorldState>();
  const [lost, setLost] = useState(false);
  useEffect(() => {
    const [el, whole, screen, room] = [canvas.current, page.current, app.current, stage.current];
    if (!el || !whole || !screen || !room || lost || !mayFly()) {
      setState("still");
      return;
    }
    let gone = false;
    void (early ?? load()).then((script) => {
      if (gone) return;
      flight.current =
        script?.startWorld(el, {
          page: whole,
          app: screen,
          stage: room,
          words: words.current ?? undefined,
          at: at.current,
          onReady: () => setState("live"),
          onLost: () => setLost(true),
        }) ?? null;
      if (!flight.current) setState("still");
    });
    return () => {
      gone = true;
      flight.current?.stop();
      flight.current = null;
    };
  }, [lost]);
  const world = useMemo<Landscape>(
    () => ({
      state,
      app,
      stage,
      words,
      go: (study) => {
        at.current = study;
        flight.current?.go(study);
      },
      read: (screen) => flight.current?.read(screen),
    }),
    [state],
  );
  return (
    <Context value={world}>
      <div ref={page} className="world" data-world={state}>
        <div className="world-ground" aria-hidden="true">
          <canvas ref={canvas} />
        </div>
        <Opening />
        {children}
      </div>
    </Context>
  );
}
