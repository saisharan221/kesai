// What leaves next. Picking a sailing points out its crossing on the chart and its seats on deck.
import type { CSSProperties } from "react";
import { Capsules } from "./Capsules.tsx";
import { SAILINGS, type Sailing, seats, VESSELS } from "./data.ts";

export function Departures({
  chosen,
  aboard,
  onChoose,
}: {
  chosen: Sailing;
  /** How many are aboard the boat that is boarding. */
  aboard: number;
  onChoose: (s: Sailing) => void;
}) {
  return (
    <div className="sk-part sk-list ex-part" data-lands={1}>
      <p className="sk-title" id="sk-departures">
        Next departures
      </p>
      <ul aria-labelledby="sk-departures">
        {SAILINGS.map((s, i) => {
          const total = seats(s.vessel);
          return (
            <li
              key={s.id}
              className="sk-sailing"
              data-chosen={s.id === chosen.id || undefined}
              style={{ "--i": i } as CSSProperties}
            >
              <span className="sk-time">{s.time}</span>
              <button
                type="button"
                className="sk-to"
                aria-label={`${s.time} to ${s.to}`}
                aria-pressed={s.id === chosen.id}
                onClick={() => onChoose(s)}
              >
                {s.to}
              </button>
              <span className="sk-note" data-state={s.state}>
                {s.note}
              </span>
              <span className="sk-vessel">{VESSELS[s.vessel].name}</span>
              <Capsules
                booked={s.booked}
                aboard={s.state === "boarding" ? aboard : s.aboard}
                seats={total}
              />
              <span className="sr-only">
                {s.booked} of {total} seats booked
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
