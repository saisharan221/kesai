// "It studies real products first": by here the camera has come down to the landscape (home/world),
// to one of three real screens. Picking another flies there, and what the agent took from it comes
// out of the screen. Once the section is in view it calls at all three by itself, until the visitor
// picks one.
import { useEffect, useState } from "react";
import { Choice } from "../Choice.tsx";
import { useNear, useOnScreen } from "./examples/useOnScreen.ts";
import { STUDIES } from "./studies.ts";
import { useWorld } from "./world/World.tsx";

/** How long it stays at each one (ms), once it lies in the middle of the window. */
const STAYS = 5200;

export function Studied() {
  const { stage, words, state, go } = useWorld();
  const seen = useOnScreen(stage, 0.7);
  const near = useNear(stage);
  const [at, setAt] = useState(0);
  const [touring, setTouring] = useState(true);
  const last = at === STUDIES.length - 1;
  useEffect(() => {
    if (!touring || !seen || last || state !== "live") return;
    const timer = window.setTimeout(() => setAt(at + 1), STAYS);
    return () => window.clearTimeout(timer);
  }, [touring, seen, last, state, at]);
  useEffect(() => go(at), [go, at]);
  return (
    <section
      aria-labelledby="studied-title"
      className="studied"
      onPointerDown={() => setTouring(false)}
      onFocus={() => setTouring(false)}
    >
      <div className="frame studied-frame">
        <div ref={words} className="studied-head">
          <h2 id="studied-title" className="section-heading">
            It studies real products first
          </h2>
          <p className="section-lede">
            Kesai shows your agent how good apps solved the same screen, and what to take from each.
          </p>
        </div>
        <div ref={stage} className="studied-stage">
          <Pictures at={at} all={near} />
        </div>
        <ul className="choices studied-list">
          {STUDIES.map((s, i) => (
            <Choice
              key={s.id}
              name={s.name}
              lesson={s.lesson}
              chosen={i === at}
              onChoose={() => setAt(i)}
              picture={
                <img
                  src={`/media/home/logo-${s.id}.webp`}
                  alt=""
                  aria-hidden="true"
                  width={40}
                  height={40}
                  loading="lazy"
                />
              }
            />
          ))}
        </ul>
      </div>
    </section>
  );
}

/** What the camera would see, where it doesn't fly (scripts/world-pictures.ts). The first one will
    do until the section is near. */
function Pictures({ at, all }: { at: number; all: boolean }) {
  return (
    <div className="studied-pictures">
      {STUDIES.slice(0, all ? undefined : 1).map((s, i) => (
        <div key={s.id} data-on={i === at || undefined}>
          {(["dark", "light"] as const).map((theme) => (
            <picture key={theme} className={`only-${theme}`}>
              <source
                media="(min-width: 30rem)"
                srcSet={`/media/home/island-${s.id}-${theme}.webp`}
                width={1920}
                height={1363}
              />
              <img
                src={`/media/home/island-${s.id}-${theme}-phone.webp`}
                alt=""
                aria-hidden="true"
                width={946}
                height={1219}
                loading="lazy"
                decoding="async"
                draggable={false}
              />
            </picture>
          ))}
        </div>
      ))}
    </div>
  );
}
