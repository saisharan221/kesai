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
  /** The agent is still at work. */
  building: boolean;
  /** The visitor has started to use what is there. */
  finish: () => void;
}

export function useBuild(take: number): Build {
  const root = useRef<HTMLDivElement>(null);
  const running = useOnScreen(root);
  const [building, setBuilding] = useState(true);
  useEffect(() => {
    // Where the build doesn't play by itself, there is nothing to wait for.
    if (reduceMotion() || (take === 0 && matchMedia("(max-width: 40rem)").matches))
      setBuilding(false);
  }, [take]);
  return { root, running, building, finish: () => setBuilding(false) };
}

export function Room({
  example,
  build: { root, running, building, finish },
  take,
  onAgain,
  className,
  children,
}: AppProps & { example: Example; build: Build; className: string; children: ReactNode }) {
  const { read } = useWorld();
  // While the agent studies a product, that product's screen rises from the landscape.
  const studies = (e: AnimationEvent) => {
    const { capture } = (e.target as HTMLElement).dataset;
    if (e.animationName === "ex-pop" && capture)
      read(SCREENS.findIndex((s) => s.capture === capture));
    if (e.animationName === "ex-land") read(null);
  };
  useEffect(() => () => read(null), [read]);
  return (
    <div
      ref={root}
      className={cn("ex-app", className)}
      data-building={building ? (take === 0 ? "first" : "again") : undefined}
      data-running={running || undefined}
      onAnimationStart={studies}
    >
      {children}
      {building && <span className="ex-lens" aria-hidden="true" />}
      <Agent example={example} onAgain={onAgain} onDone={finish} />
    </div>
  );
}
