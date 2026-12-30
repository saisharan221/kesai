// Spot the tells: a drawn AI landing page with real tells from the playbook hidden in plain sight.
// Tap what looks generated; the pencil circles it and says what to do instead. The page itself is
// static markup in a shadow root; transparent buttons are laid over its parts from their measured
// boxes, so the game works by mouse, touch and keyboard at any width.
import { TELLS } from "@cc/core/design-playbook";
import { button, cn, Icon } from "@cc/ui";
import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { site } from "../../lib/site.ts";
import { useCopied } from "../landing/mcp-ui.ts";
import { firstSentence, TELLS_PATH, tellAnchor } from "../tells/groups.ts";
import { type Box, loopPath } from "./pencil.ts";
import { DECOYS, SPECIMEN_HTML, SPOTS } from "./spot-specimen.ts";

const HIDDEN = Object.keys(SPOTS).flatMap((id) => TELLS.find((t) => t.id === id) ?? []);
const TOTAL = HIDDEN.length;

interface Spot extends Box {
  id: string;
  tell: boolean;
}

/** The button over a part: its box with some slack, never under a 44px finger. */
const hitArea = ({ x, y, w, h }: Box) => {
  const width = Math.max(44, w + 12);
  const height = Math.max(44, h + 8);
  return { left: x + (w - width) / 2, top: y + (h - height) / 2, width, height };
};

type Last = { kind: "tell" | "fine"; id: string } | null;

export function SpotTheTells() {
  const host = useRef<HTMLDivElement>(null);
  const [spots, setSpots] = useState<Spot[]>([]);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [found, setFound] = useState<string[]>([]);
  const [last, setLast] = useState<Last>(null);
  const [shown, setShown] = useState(false);
  const { copied, copy } = useCopied();
  const done = shown || found.length === TOTAL;

  // Links shared before the catalogue had its own page (/design#tell-dots) still land on the tell.
  useEffect(() => {
    if (/^#tell-[a-z-]+$/.test(location.hash)) location.replace(`${TELLS_PATH}${location.hash}`);
  }, []);

  // Read where every part sits, now and whenever the layout changes. Small parts come last so
  // they stay clickable inside bigger ones (the icon inside the card row).
  useEffect(() => {
    const el = host.current;
    if (!el) return;
    const root = el.shadowRoot ?? el.attachShadow({ mode: "open" });
    if (!root.firstElementChild) root.innerHTML = SPECIMEN_HTML;
    const read = () => {
      const o = el.getBoundingClientRect();
      const next = [...root.querySelectorAll<HTMLElement>("[data-t],[data-ok]")].map((part) => {
        const r = part.getBoundingClientRect();
        return {
          id: part.dataset.t ?? part.dataset.ok ?? "",
          tell: part.dataset.t !== undefined,
          x: r.x - o.x,
          y: r.y - o.y,
          w: r.width,
          h: r.height,
        };
      });
      setSpots(next.sort((a, b) => b.w * b.h - a.w * a.h));
      setSize({ w: o.width, h: o.height });
    };
    const observer = new ResizeObserver(read);
    observer.observe(el);
    document.fonts?.ready.then(read);
    return () => observer.disconnect();
  }, []);

  const pick = (s: Spot) => {
    if (s.tell) setFound((f) => (f.includes(s.id) ? f : [...f, s.id]));
    setLast({ kind: s.tell ? "tell" : "fine", id: s.id });
  };
  const again = () => {
    setFound([]);
    setLast(null);
    setShown(false);
  };

  const lastTell = last?.kind === "tell" ? HIDDEN.find((t) => t.id === last.id) : undefined;
  const result = `I spotted ${found.length} of ${TOTAL} tells of AI-generated UI. Your turn:`;
  const url = `${site.SITE_URL.replace(/\/+$/, "")}/design#tells`;

  // One slot per tell, filled in the order they're found; the rest are named once it's over.
  const slots = [
    ...found.flatMap((id) => HIDDEN.find((t) => t.id === id) ?? []),
    ...HIDDEN.filter((t) => !found.includes(t.id)),
  ];
  const list = (
    <ol className="divide-y divide-line border-y border-line">
      {slots.map((t, i) => {
        const hit = i < found.length;
        return (
          <li
            key={hit || done ? t.id : `slot-${i}`}
            className="flex min-h-11 items-center lg:min-h-9"
          >
            {hit || done ? (
              <Link
                to={TELLS_PATH}
                hash={tellAnchor(t.id)}
                className="flex min-h-11 min-w-0 flex-1 items-center gap-2 text-base leading-snug underline-offset-4 lg:min-h-9 lg:py-1 hover:underline"
              >
                <Icon
                  name={hit ? "check" : "x"}
                  size={16}
                  className={cn("shrink-0", hit ? "text-accent-ink" : "text-fg-subtle")}
                />
                <span className={cn(!hit && "text-fg-muted")}>{t.name}</span>
                {!hit && <span className="sr-only">(missed)</span>}
              </Link>
            ) : (
              <span className="sr-only">Not found yet</span>
            )}
          </li>
        );
      })}
    </ol>
  );

  return (
    <section id="tells" className="frame scroll-mt-16 py-16 md:py-24" aria-labelledby="tells-title">
      <h2
        id="tells-title"
        className="text-[clamp(2.75rem,6.4vw,5.25rem)] leading-[0.95] font-semibold tracking-[-0.055em]"
      >
        Spot the tells
      </h2>
      <p className="mt-4 max-w-xl text-lg leading-relaxed text-fg-muted">
        We drew this page with {TOTAL} of the {TELLS.length} tells Kesai knows. Tap whatever looks
        AI-generated.
      </p>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:mt-12 lg:grid-cols-[20rem_minmax(0,1fr)] lg:gap-12">
        <div className="max-lg:sticky max-lg:top-[calc(var(--header-h)-0.5rem)] max-lg:z-20 max-lg:-mx-5 max-lg:bg-bg max-lg:px-5 max-lg:pt-5 max-lg:pb-3">
          <div className="flex items-start gap-5 lg:block">
            <p className="shrink-0 text-5xl leading-none font-semibold tracking-[-0.06em] lg:text-8xl">
              {found.length}
              <span className="text-fg-subtle">/{TOTAL}</span>
            </p>
            <div className="min-h-20 min-w-0 lg:mt-5 lg:min-h-28" aria-live="polite">
              {lastTell ? (
                <>
                  <p className="text-lg leading-snug font-semibold">{lastTell.name}</p>
                  <p className="mt-1 text-base leading-snug text-fg-muted">
                    {firstSentence(lastTell.instead)}
                  </p>
                </>
              ) : last ? (
                <>
                  <p className="text-lg leading-snug font-semibold">That one is fine</p>
                  <p className="mt-1 text-base leading-snug text-fg-muted">
                    {DECOYS[last.id]?.why}
                  </p>
                </>
              ) : (
                <p className="text-base leading-snug text-fg-muted">
                  Each one you find gets circled, with what to do instead.
                </p>
              )}
            </div>
          </div>
          <div className="mt-6 hidden lg:block">
            {list}
            {!done && (
              <button
                type="button"
                className={button("secondary", "md", "mt-6")}
                onClick={() => setShown(true)}
              >
                Show the rest
              </button>
            )}
          </div>
        </div>

        <div className="min-w-0">
          <div className="relative overflow-hidden rounded-card shadow-lift" data-kesai-specimen="">
            <div
              ref={host}
              aria-hidden="true"
              suppressHydrationWarning
              dangerouslySetInnerHTML={{
                __html: `<template shadowrootmode="open">${SPECIMEN_HTML}</template>`,
              }}
            />
            <svg
              aria-hidden="true"
              viewBox={`0 0 ${size.w || 1} ${size.h || 1}`}
              className="pointer-events-none absolute inset-0 size-full"
            >
              {spots
                .filter((s) => s.tell && (found.includes(s.id) || shown))
                .map((s) => (
                  <path
                    key={s.id}
                    className={cn("pencil", !found.includes(s.id) && "opacity-55")}
                    data-draw=""
                    pathLength={1}
                    strokeWidth={3.5}
                    d={loopPath(s, 9, 6)}
                  />
                ))}
            </svg>
            {spots.map((s) => (
              <button
                key={s.id}
                type="button"
                aria-label={s.tell ? SPOTS[s.id] : DECOYS[s.id]?.label}
                aria-pressed={s.tell ? found.includes(s.id) : undefined}
                onClick={() => pick(s)}
                className={cn(
                  "absolute rounded-item focus-visible:outline-3 focus-visible:outline-offset-0",
                  last?.id === s.id && last.kind === "fine" && "tell-miss",
                )}
                style={hitArea(s)}
              />
            ))}
          </div>
          {!done && (
            <button
              type="button"
              className={button("secondary", "lg", "mt-5 w-full lg:hidden")}
              onClick={() => setShown(true)}
            >
              Show the rest
            </button>
          )}
        </div>
      </div>

      {done ? (
        <div className="mt-10 border-t border-line pt-8">
          <div className="flex flex-wrap items-center justify-between gap-6">
            <p className="text-3xl leading-tight font-semibold tracking-[-0.04em]">
              You spotted {found.length} of {TOTAL}.
            </p>
            <div className="grid w-full grid-cols-2 gap-3 sm:flex sm:w-auto">
              <a
                className={button("accent", "lg", "max-sm:col-span-2")}
                href={`https://x.com/intent/post?text=${encodeURIComponent(result)}&url=${encodeURIComponent(url)}`}
                target="_blank"
                rel="noreferrer"
              >
                Post your score
              </a>
              <button
                type="button"
                className={button("secondary", "lg")}
                onClick={() => copy("score", `${result} ${url}`, "Score copied")}
              >
                {copied === "score" ? "Copied" : "Copy it"}
              </button>
              <button type="button" className={button("ghost", "lg")} onClick={again}>
                Play again
              </button>
            </div>
          </div>
          <div className="mt-6 lg:hidden">{list}</div>
        </div>
      ) : null}
      <Link
        to={TELLS_PATH}
        className="mt-6 inline-flex min-h-11 items-center gap-1 text-base font-medium underline decoration-line-strong underline-offset-4 hover:decoration-accent"
      >
        See all {TELLS.length} tells with their fixes
        <Icon name="arrowRight" size={14} />
      </Link>
    </section>
  );
}
