// What the skill leads to, before a word about how: two pages Claude Code built with it, each from
// the one prompt shown under it. First a picture; once the page is idle the app itself, as the agent
// left it, takes over and can be used.
import { button, cn, Icon } from "@cc/ui";
import { Link } from "@tanstack/react-router";
import { useEffect, useId, useRef, useState } from "react";
import { SKILL_RESULTS, type SkillResult } from "../../content/skill-page.ts";
import { DEMO_SANDBOX } from "../../lib/kit-demo.ts";
import { track } from "../../lib/track.ts";
import { useCopied } from "../mcp-ui.ts";
import { Tabs } from "../Tabs.tsx";
import { useScene, useStartNearby } from "../useScene.ts";

/** The width the app is laid out at, and the stage width from which it is large enough to use. */
const APP_WIDTH = 1280;
const LIVE_FROM = 1000;

const FIRST = SKILL_RESULTS[0] as SkillResult;

export function Results() {
  const uid = useId();
  const [shown, setShown] = useState<SkillResult>(FIRST);
  const { copied, copy, reset } = useCopied();
  return (
    <div className="page-stage page-rise [--step:3]">
      <Tabs
        items={SKILL_RESULTS}
        value={shown.id}
        onChange={(id) => {
          setShown(SKILL_RESULTS.find((r) => r.id === id) ?? FIRST);
          reset();
        }}
        label="Page it built"
        panelId={`${uid}-stage`}
        idPrefix={`${uid}-tab`}
      />
      <div
        id={`${uid}-stage`}
        role="tabpanel"
        aria-labelledby={`${uid}-tab-${shown.id}`}
        className="skill-stage"
      >
        <img
          key={shown.light}
          src={`/media/stage/${shown.light}.webp`}
          alt=""
          width={1824}
          height={1080}
          fetchPriority="high"
          className="page-photo"
        />
        <App key={shown.id} result={shown} first={shown === FIRST} />
      </div>
      <div className="skill-made">
        <p className="skill-prompt">{shown.prompt[0]}</p>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            className={button("secondary", "md", "min-w-32")}
            onClick={() => {
              copy(shown.id, shown.prompt.join("\n\n"), "Prompt copied");
              track("copy_prompt", { placement: "skill" });
            }}
          >
            {copied === shown.id && <Icon name="check" size={15} />}
            <span aria-live="polite">{copied === shown.id ? "Copied" : "Copy prompt"}</span>
          </button>
          <a
            href={shown.build}
            target="_blank"
            rel="noreferrer"
            className={button("secondary", "md")}
          >
            Open full size
          </a>
        </div>
      </div>
      <p className="mt-6 max-w-2xl text-caption text-fg-muted">
        Claude Code built both with the skill and the MCP server, each from one prompt. Nobody has
        edited them since.{" "}
        <Link
          to="/design"
          className="text-fg underline decoration-fg-subtle underline-offset-4 transition-colors hover:decoration-fg"
        >
          See how the dashboard was made
        </Link>
      </p>
    </div>
  );
}

function App({ result, first }: { result: SkillResult; first: boolean }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  const tried = useRef(false);
  const scene = useScene(undefined, result.build);
  useStartNearby(box, () => {
    if ((box.current?.parentElement?.clientWidth ?? 0) >= LIVE_FROM) scene.show({});
  });
  const loads = scene.src !== null;
  useEffect(() => {
    const el = box.current;
    if (!el || !loads) return;
    const size = new ResizeObserver(() => setScale(el.clientWidth / APP_WIDTH));
    size.observe(el);
    return () => size.disconnect();
  }, [loads]);
  return (
    <div
      ref={box}
      className="skill-app"
      onPointerEnter={() => {
        if (tried.current || !scene.ready) return;
        tried.current = true;
        track("try_screen", { screen: `skill_${result.id}` });
      }}
    >
      {(["dark", "light"] as const).map((theme) => (
        <picture key={theme} className={theme === "dark" ? "only-dark" : "only-light"}>
          <source media="(max-width: 39.99rem)" srcSet={`${result.picture}-${theme}-phone.webp`} />
          <img
            src={`${result.picture}-${theme}.webp`}
            alt={result.alt}
            width={APP_WIDTH}
            height={979}
            decoding="async"
            fetchPriority={first && theme === "dark" ? "high" : undefined}
            loading={first && theme === "dark" ? undefined : "lazy"}
          />
        </picture>
      ))}
      {scene.src && (
        <iframe
          ref={scene.frame}
          src={scene.src}
          title={`${result.app}, running`}
          sandbox={DEMO_SANDBOX}
          className={cn("skill-frame", scene.ready && "skill-frame-ready")}
          style={{ transform: `scale(${scale})` }}
          tabIndex={scene.ready ? undefined : -1}
        />
      )}
    </div>
  );
}
