// The hero's stage: a whole product screen, running, on one place in the desert at the hour that
// goes with it. Pick another kind of app and the light changes with it. The screen is built from
// Teardowns' own parts: point at one (in the screen or in the list below) to outline it, pick it to
// see what it is and how to add it.
//
// First paint is a picture of the screen. The running one replaces it once the page is idle, or as
// soon as someone reaches for it; on a phone it waits for a tap, so scrolling past stays free.
import { cn } from "@cc/ui";
import { useEffect, useId, useRef, useState } from "react";
import { Tabs } from "../Tabs.tsx";
import { useScene, useStartNearby, useTried } from "../useScene.ts";
import { LiveScreen, posterSrc } from "./LiveScreen.tsx";
import { PartCard } from "./PartCard.tsx";
import { type PartFacts, SCREENS, type Screen } from "./screens.ts";

const FIRST = SCREENS[0] as Screen;
const TABS = SCREENS.map(({ id, label }) => ({ id, label }));
const photo = (light: string) => `/media/stage/${light}.webp`;

/** Fetch what a tab will show before it is picked, once. */
const warmed = new Set<string>([FIRST.id]);
function warm(id: string) {
  const screen = SCREENS.find((s) => s.id === id);
  if (!screen || warmed.has(id)) return;
  warmed.add(id);
  const theme = document.documentElement.dataset.theme === "light" ? "light" : "dark";
  const phone = matchMedia("(max-width: 39.99rem)").matches;
  for (const src of [photo(screen.light), posterSrc(id, theme, phone)]) new Image().src = src;
}

export function Stage({ parts }: { parts: Readonly<Record<string, PartFacts>> }) {
  const uid = useId();
  const stage = useRef<HTMLDivElement>(null);
  const [screen, setScreen] = useState<Screen>(FIRST);
  const [before, setBefore] = useState<Screen | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const scene = useScene((m) => {
    if (m.type === "take" && m.part) setOpen(m.part);
  });
  const { frame, src, ready, show, send } = scene;
  const tried = useTried(frame, screen.id);
  const start = () => {
    if (!src) show({ scene: screen.id });
  };
  useStartNearby(stage, start);

  useEffect(() => {
    if (ready) send({ highlight: open });
  }, [open, ready, send]);

  const pick = (id: string) => {
    const next = SCREENS.find((s) => s.id === id);
    if (!next || next.id === screen.id) return;
    setBefore(screen);
    setScreen(next);
    setOpen(null);
    if (src) show({ scene: next.id });
  };
  const cardId = `${uid}-part`;
  const partId = (id: string) => `${uid}-${id}`;
  const close = () => {
    // Focus inside the card would be lost with it, so it goes to the button of the same part.
    if (open && document.getElementById(cardId)?.contains(document.activeElement))
      document.getElementById(partId(open))?.focus({ preventScroll: true });
    setOpen(null);
  };
  const part = screen.parts.find((p) => p.id === open) ?? null;
  const own = screen.parts.every((p) => parts[p.id]?.own);

  return (
    <div className="page-stage page-rise [--step:3]">
      <Tabs
        items={TABS}
        value={screen.id}
        onChange={pick}
        onIntent={warm}
        label="Kind of app"
        panelId={`${uid}-stage`}
        idPrefix={`${uid}-tab`}
        className="max-sm:-mx-(--frame-x) max-sm:max-w-none max-sm:px-(--frame-x)"
      />

      <div className="home-stage-grid">
        <div
          ref={stage}
          id={`${uid}-stage`}
          role="tabpanel"
          aria-labelledby={`${uid}-tab-${screen.id}`}
          className="home-stage"
          onPointerEnter={(e) => e.pointerType === "mouse" && start()}
        >
          {before && <img src={photo(before.light)} alt="" className="page-photo" />}
          <img
            key={screen.light}
            src={photo(screen.light)}
            alt=""
            width={1824}
            height={1080}
            fetchPriority="high"
            className={cn("page-photo", before && "page-photo-in")}
          />
          <div key={screen.id} className={cn("home-app", before && "home-app-in")}>
            <LiveScreen
              scene={scene}
              picture={screen.id}
              alt={screen.alt}
              title={`${screen.label} screen`}
              width={1088}
              height={640}
              first
              onStart={() => {
                tried();
                start();
              }}
            />
          </div>
        </div>

        <div className="home-parts">
          <p id={`${uid}-parts`} className="home-parts-lead">
            {own ? `Parts from ${screen.product}` : `Parts modelled on ${screen.product}`}
          </p>
          <ul aria-labelledby={`${uid}-parts`} className="home-parts-list">
            {screen.parts.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  id={partId(p.id)}
                  aria-expanded={open === p.id}
                  aria-controls={open === p.id ? cardId : undefined}
                  className={cn("home-part", open === p.id && "text-fg")}
                  onPointerEnter={(e) => e.pointerType === "mouse" && send({ highlight: p.id })}
                  onPointerLeave={() => send({ highlight: open })}
                  onFocus={(e) =>
                    e.currentTarget.matches(":focus-visible") && send({ highlight: p.id })
                  }
                  onBlur={() => send({ highlight: open })}
                  onClick={() => setOpen(open === p.id ? null : p.id)}
                >
                  {p.name}
                </button>
              </li>
            ))}
          </ul>
        </div>

        {part && (
          <PartCard
            key={part.id}
            id={cardId}
            part={part}
            product={screen.product}
            facts={parts[part.id]}
            onClose={close}
          />
        )}
      </div>
    </div>
  );
}
