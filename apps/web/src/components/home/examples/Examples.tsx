// What an agent makes with Kesai, shown on two companies that don't exist: pick one, and it is
// asked again and builds that one while you watch.
import { useId, useRef, useState } from "react";
import { track } from "../../../lib/track.ts";
import { tabKeys } from "../../mcp-ui.ts";
import { Later, later } from "../Later.tsx";
import { useWorld } from "../world/World.tsx";
import { Deckle } from "./deckle/Deckle.tsx";
import { DECKLE, SKERRY } from "./example.ts";

const Skerry = later(() => import("./skerry/Skerry.tsx"));

const EXAMPLES = [
  { ...DECKLE, App: Deckle },
  { ...SKERRY, App: Skerry },
] as const;

type Id = (typeof EXAMPLES)[number]["id"];

export function Examples() {
  const { app } = useWorld();
  const uid = useId();
  const [id, setId] = useState<Id>("deckle");
  const [take, setTake] = useState(0);
  const { App } = EXAMPLES.find((e) => e.id === id) ?? EXAMPLES[0];
  const used = useRef(false);
  const use = () => {
    if (used.current) return;
    used.current = true;
    track("try_screen", { screen: "example" });
  };
  const again = () => setTake((n) => n + 1);
  const pick = (next: Id) => {
    setId(next);
    again();
  };
  return (
    <div className="ex" onClickCapture={use}>
      <div className="ex-head">
        <div
          role="tablist"
          aria-label="Examples of what an agent builds"
          className="ex-tabs"
          onKeyDown={(e) =>
            tabKeys(
              e,
              EXAMPLES.map((x) => x.id),
              id,
              pick,
            )
          }
        >
          {EXAMPLES.map((e) => (
            <button
              key={e.id}
              type="button"
              role="tab"
              id={`${uid}-${e.id}`}
              data-tab={e.id}
              aria-selected={e.id === id}
              aria-controls={`${uid}-app`}
              tabIndex={e.id === id ? 0 : -1}
              className="ex-tab"
              onClick={() => pick(e.id)}
            >
              {e.tab}
            </button>
          ))}
        </div>
        <p className="ex-note">Examples. The companies are made up.</p>
      </div>
      <div
        ref={app}
        id={`${uid}-app`}
        role="tabpanel"
        aria-labelledby={`${uid}-${id}`}
        className="ex-frame"
      >
        <Later
          key={id}
          until={<div className="ex-app" />}
          instead={
            <div className="ex-app ex-missing">
              This example didn't load. Reload the page to see it.
            </div>
          }
        >
          <App key={take} take={take} onAgain={again} />
        </Later>
      </div>
    </div>
  );
}
