// The other thing Kesai is for: the same component from many libraries, beside each other. The words
// lead to the live comparisons, and what they stand for is on the pads as soon as they are pointed at.
import { Icon } from "@cc/ui";
import { getRouteApi, Link } from "@tanstack/react-router";
import { useRef, useState } from "react";
import { track } from "../../../lib/track.ts";
import { useOnceSeen } from "../../useOnceSeen.ts";
import { Pads } from "./Pads.tsx";
import { LIBRARIES, PARTS, type Part, pageOf } from "./parts.ts";

const root = getRouteApi("__root__");
/** A pointer on its way to another word changes nothing. */
const RESTS = 70;
const [FIRST, , THEN] = PARTS as readonly [Part, Part, Part];

export function Compare() {
  const { chrome, navTypes } = root.useLoaderData();
  const desk = useRef<HTMLDivElement>(null);
  const [part, setPart] = useState(FIRST);
  const [live, setLive] = useState(false);
  const used = useRef(false);
  const waiting = useRef(0);

  const use = () => {
    if (used.current) return;
    used.current = true;
    track("try_screen", { screen: "libraries" });
  };
  const show = (to: Part) => {
    window.clearTimeout(waiting.current);
    if (to === part) return;
    use();
    setPart(to);
  };
  // Once, another component comes up by itself, so that it shows what it is. It doesn't for somebody
  // whose pointer lies on a word.
  useOnceSeen(
    desk,
    () => {
      window.setTimeout(() => {
        if (!used.current && !desk.current?.querySelector("a:hover")) setPart(THEN);
      }, 2600);
    },
    { when: live, threshold: 0.5 },
  );
  const readied = useRef(false);
  /** With a pointer about, the first page of each is fetched, so that none of them is waited for. */
  const ready = () => {
    if (readied.current) return;
    readied.current = true;
    for (const { type, pads } of PARTS)
      for (const [library] of pads) if (library) new Image().src = pageOf(type, library);
  };

  return (
    <section
      className="frame compare"
      aria-labelledby="compare-title"
      onPointerEnter={(e) => e.pointerType === "mouse" && ready()}
    >
      <h2 id="compare-title" className="section-heading">
        Compare component libraries
      </h2>
      <p className="section-lede">
        See the same chart or date picker side by side, live, with its size and licence. Your agent
        can search the libraries too, and install the one you pick.
      </p>
      <div ref={desk} className="compare-desk">
        <ul className="compare-parts">
          {PARTS.map((p) => {
            const count = navTypes.find((t) => t.type === p.type)?.compareCount;
            return (
              <li key={p.type}>
                <Link
                  to="/compare/$type"
                  params={{ type: p.type }}
                  preloadDelay={300}
                  data-on={p === part || undefined}
                  onPointerEnter={(e) => {
                    if (e.pointerType !== "mouse") return;
                    window.clearTimeout(waiting.current);
                    waiting.current = window.setTimeout(() => show(p), RESTS);
                  }}
                  onPointerLeave={() => window.clearTimeout(waiting.current)}
                  onFocus={() => show(p)}
                >
                  {p.name}
                  {!!count && <small>{count} libraries</small>}
                  <Icon name="arrowRight" size={20} />
                </Link>
              </li>
            );
          })}
        </ul>
        <Pads part={part} onUse={use} onLive={() => setLive(true)} />
      </div>
      <div className="compare-names">
        <h3>Or start from a library</h3>
        <ul>
          {LIBRARIES.map(([slug, name]) => (
            <li key={slug}>
              <Link to="/libraries/$slug" params={{ slug }} preloadDelay={300}>
                {name}
              </Link>
            </li>
          ))}
          <li>
            <Link to="/libraries">
              {chrome.libraryCount ? `All ${chrome.libraryCount} libraries` : "All libraries"}
              <Icon name="arrowRight" size={16} />
            </Link>
          </li>
        </ul>
      </div>
    </section>
  );
}
