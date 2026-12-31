// The second example: a ferry company's live view. Everything in it works on the same choice, a
// sailing: its crossing on the chart, its seats on deck.
import { useEffect, useRef, useState } from "react";
import { SKERRY } from "../example.ts";
import { type AppProps, Room, useBuild, useCheck } from "../Room.tsx";
import { Deck } from "./Deck.tsx";
import { Departures } from "./Departures.tsx";
import { NOW, SAILINGS, type Sailing } from "./data.ts";
import { Passengers } from "./Passengers.tsx";
import { SeaChart } from "./SeaChart.tsx";

/** One more passenger steps aboard this often (ms). */
const STEP_ABOARD = 1700;

export default function Skerry({ take, onAgain }: AppProps) {
  const build = useBuild(take);
  const chart = useRef<SVGSVGElement>(null);
  const [chosen, setChosen] = useState<Sailing>(SAILINGS[0]);
  const [aboard, setAboard] = useState<number>(SAILINGS[0].aboard);
  useCheck(build, [() => setChosen(SAILINGS[2]), () => setChosen(SAILINGS[0])]);
  const boarding = build.running && !build.building && aboard < SAILINGS[0].booked;
  useEffect(() => {
    if (!boarding) return;
    const timer = window.setInterval(() => setAboard((n) => n + 1), STEP_ABOARD);
    return () => window.clearInterval(timer);
  }, [boarding]);
  return (
    <Room example={SKERRY} build={build} take={take} onAgain={onAgain} className="sk">
      <SeaChart sailing={chosen} running={build.running} root={chart} />
      <div className="sk-bar">
        <span className="sk-brand">
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
            <path d="M3.5 14C5.5 8.6 8.2 5 11.6 5c4 0 4.6 4.8 8.9 9z" fill="currentColor" />
            <rect x="2" y="16.5" width="20" height="3.4" rx="1.7" fill="var(--sk-light-2)" />
          </svg>
          Skerry
        </span>
        <span className="sk-nav" aria-hidden="true">
          <span data-on>Live</span>
          <span>Sailings</span>
          <span>Bookings</span>
        </span>
        <span className="sk-now">
          <span className="sk-wind">
            <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" focusable="false">
              <path
                d="M3 13 13 3M5.5 3H13v7.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            14 kn
          </span>
          <span>Wed 30 Dec</span>
          <span className="sk-clock">{NOW.label}</span>
        </span>
      </div>
      <Departures
        chosen={chosen}
        aboard={aboard}
        onChoose={(s) => {
          build.finish();
          setChosen(s);
        }}
      />
      <Passengers />
      <Deck sailing={chosen} aboard={chosen.state === "boarding" ? aboard : chosen.aboard} />
    </Room>
  );
}
