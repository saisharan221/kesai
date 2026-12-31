// The app an agent builds, from an empty window to a checked page. What happens when is one CSS
// timeline (styles/examples.css): each part (.ex-part, data-lands) waits for its moment and then stays, so
// it needs no script, and the page only ends it early.
import { cn } from "@cc/ui";
import {
  type AnimationEvent,
  type ReactNode,
  type RefObject,
  useEffect,
  useRef,
  useState,
} from "react";
import { reduceMotion } from "../../../lib/motion.ts";
import { SCREENS } from "../world/places.ts";
import { useWorld } from "../world/World.tsx";
import { Agent } from "./Agent.tsx";
import type { Example } from "./example.ts";
import { useOnScreen } from "./useOnScreen.ts";

export interface AppProps {
  /** How often a build has been played on this page before. */
  take: number;
  onAgain: () => void;
}

export interface Build {
  root: RefObject<HTMLDivElement | null>;
  /** Someone can see it. */
  running: boolean;
  /** Enough of it shows to see the parts land. */
  watched: boolean;
  /** The agent is still at work. */
  building: boolean;
  /** It tries out what it has built. */
  checking: boolean;
  check: () => void;
  /** The visitor has started to use what is there. */
  finish: () => void;
}

/** Its upper end has come this far up the window by then. */
const WATCHED = "0px 0px -25%";

export function useBuild(take: number): Build {
  const root = useRef<HTMLDivElement>(null);
  const running = useOnScreen(root);
  const watched = useOnScreen(root, 0, WATCHED);
  const [building, setBuilding] = useState(true);
  const [checks, setChecks] = useState(false);
  useEffect(() => {
    // Where the build doesn't play by itself, there is nothing to wait for.
    if (reduceMotion() || (take === 0 && matchMedia("(max-width: 40rem)").matches))
      setBuilding(false);
  }, [take]);
  return {
    root,
    running,
    watched,
    building,
    checking: building && checks,
    check: () => setChecks(true),
    finish: () => setBuilding(false),
  };
}

/** The check is as long as in examples.css (ms), and ends on what was tried last. */
const CHECK = { begins: 200, tries: 1260 };

/** What the agent does to check the app: it uses it, the way a visitor will. */
export function useCheck({ checking }: Build, tries: readonly (() => void)[]) {
  const all = useRef(tries);
  all.current = tries;
  useEffect(() => {
    if (!checking) return;
    const { length } = all.current;
    const timers = all.current.map((_, i) =>
      window.setTimeout(() => all.current[i]?.(), CHECK.begins + (i * CHECK.tries) / length),
    );
    return () => timers.forEach(window.clearTimeout);
  }, [checking]);
}

export function Room({
  example,
  build: { root, running, watched, building, checking, check, finish },
  take,
  onAgain,
  className,
  children,
}: AppProps & { example: Example; build: Build; className: string; children: ReactNode }) {
  const { read } = useWorld();
  // The first window shows only its upper end. There the agent studies, and it builds once somebody
  // can see it.
  const [wait, setWait] = useState<"on" | "over">();
  useEffect(() => {
    if (wait === "on" && watched) setWait("over");
  }, [wait, watched]);
  // While the agent studies a product, that product's screen rises from the landscape, and it lies
  // down again for somebody who scrolls on.
  const begins = (e: AnimationEvent) => {
    const { capture, step } = (e.target as HTMLElement).dataset;
    if (e.animationName === "ex-pop" && capture && running)
      read(SCREENS.findIndex((s) => s.capture === capture));
    if (e.animationName === "ex-land") read(null);
    if (e.animationName === "ex-say-in" && step === "check") check();
  };
  useEffect(() => (running ? () => read(null) : undefined), [running, read]);
  const last = example.studied.at(-1)?.capture;
  const studied = (e: AnimationEvent) => {
    if ((e.target as HTMLElement).dataset.capture === last && !watched) setWait("on");
  };
  return (
    <div
      ref={root}
      className={cn("ex-app", className)}
      data-building={building ? (take === 0 ? "first" : "again") : undefined}
      data-running={running || undefined}
      data-wait={building ? wait : undefined}
      data-checking={checking || undefined}
      onAnimationStart={begins}
      onAnimationEnd={studied}
    >
      {children}
      <Agent example={example} onAgain={onAgain} onDone={finish} />
    </div>
  );
}
