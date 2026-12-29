// The run in one picture. It opens on the seven parts as they arrived, in Umami's look; then each one
// moves to its place and turns into what the agent made of it. Once the screen stands, the real app
// takes over from its picture and can be used. Taking it apart plays it backwards.
//
// Each piece is a window that moves from one box to another (styles/run.css has both), showing the
// part as it came and as it ended up, one fading into the other. Without motion or a script the
// finished screen is what shows.
import { button, cn } from "@cc/ui";
import { useEffect, useRef, useState } from "react";
import { RUN, RUN_PARTS } from "../../content/run.ts";
import { DEMO_SANDBOX } from "../../lib/kit-demo.ts";
import { reduceMotion } from "../../lib/motion.ts";
import { track } from "../../lib/track.ts";
import { useOnceSeen } from "../useOnceSeen.ts";
import { useScene, useStartNearby } from "../useScene.ts";

/** How long the last piece takes to arrive (run.css: the longest delay plus the move). */
const MOVE_MS = 1350;
/** The app's own layout width, and how much smaller the stage shows it (run.css: 1088 of 1216). */
const APP_WIDTH = 1280;
const APP_SHARE = 1088 / 1216;
/** Narrower than this, the app would be too small to use, so its picture stays. */
const LIVE_FROM = 1000;

type State = "waiting" | "apart" | "built";

export function Assembly() {
  const stage = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<State>("waiting");
  const [moving, setMoving] = useState(false);
  const [scale, setScale] = useState(0);
  const tried = useRef(false);
  const timer = useRef(0);
  const scene = useScene(undefined, RUN.build);

  const go = (next: State) => {
    setState(next);
    if (reduceMotion()) return;
    setMoving(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setMoving(false), MOVE_MS);
  };
  useEffect(() => {
    if (reduceMotion()) setState("built");
    return () => window.clearTimeout(timer.current);
  }, []);
  // Long enough to see that these are parts; the stage is taller than most screens, so half will do.
  useOnceSeen(
    stage,
    () => {
      timer.current = window.setTimeout(() => {
        if (!tried.current) go("built");
      }, 1100);
    },
    { threshold: 0.4 },
  );

  useStartNearby(stage, () => {
    if ((stage.current?.clientWidth ?? 0) >= LIVE_FROM) scene.show({});
  });
  const loads = scene.src !== null;
  useEffect(() => {
    const el = stage.current;
    if (!el || !loads) return;
    const size = new ResizeObserver(() => setScale((el.clientWidth * APP_SHARE) / APP_WIDTH));
    size.observe(el);
    return () => size.disconnect();
  }, [loads]);

  const built = state === "built";
  const live = built && !moving && scene.ready;
  return (
    <div className="page-stage page-rise [--step:3]">
      <div
        ref={stage}
        className="run-stage"
        data-state={state}
        data-moving={moving || undefined}
        data-live={live || undefined}
      >
        <img
          src="/media/stage/overcast.webp"
          alt=""
          width={1824}
          height={1080}
          fetchPriority="high"
          className="page-photo"
        />
        <div className="run-app">
          {(["dark", "light"] as const).map((theme) => (
            <picture key={theme} className={theme === "dark" ? "only-dark" : "only-light"}>
              <source
                media="(max-width: 39.99rem)"
                srcSet={`/media/run/built-${theme}-phone.webp`}
              />
              <img
                src={`/media/run/built-${theme}.webp`}
                alt="Kelpline's dashboard: five numbers with their change, a bar chart of the last 30 days, top pages and a map of visitors by country"
                width={1280}
                height={979}
                decoding="async"
                loading={theme === "dark" ? undefined : "lazy"}
              />
            </picture>
          ))}
        </div>
        <div aria-hidden="true">
          {RUN_PARTS.map(({ id }) => (
            <div key={id} className="run-piece" data-part={id.split("/")[1]}>
              <i className="run-came" />
              <i className="run-became" />
            </div>
          ))}
        </div>
        {scene.src && (
          <div className="run-live" inert={!live}>
            <iframe
              ref={scene.frame}
              src={scene.src}
              title="Kelpline's dashboard, running"
              sandbox={DEMO_SANDBOX}
              scrolling="no"
              style={{ transform: `scale(${scale})` }}
            />
          </div>
        )}
      </div>
      <div className="run-stage-foot">
        <p>Seven parts from Umami, MIT licence</p>
        <div className="flex gap-3">
          <button
            type="button"
            className={cn(button("secondary", "md"), "min-w-36")}
            onClick={() => {
              if (!tried.current) track("try_screen", { screen: "run" });
              tried.current = true;
              go(built ? "apart" : "built");
            }}
          >
            {built ? "Take it apart" : "Put it together"}
          </button>
          <a
            href={RUN.build}
            target="_blank"
            rel="noreferrer"
            className={button("secondary", "md")}
          >
            Open full size
          </a>
        </div>
      </div>
    </div>
  );
}
