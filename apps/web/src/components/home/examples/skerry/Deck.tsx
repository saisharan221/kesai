// The boat of the chosen sailing from above, every seat a capsule: aboard, booked or free.
import type { CSSProperties } from "react";
import { type Sailing, seats, VESSELS } from "./data.ts";
import {
  DECK_H,
  deckWidth,
  FIRST_ROW,
  hullPath,
  ROW_PITCH,
  SEAT,
  seatAt,
  seatOrder,
  seatsPath,
} from "./geometry.ts";

export function Deck({ sailing, aboard }: { sailing: Sailing; aboard: number }) {
  const v = sailing.vessel;
  const order = seatOrder(v);
  const total = seats(v);
  const w = deckWidth(v);
  const latest =
    sailing.state === "boarding" && aboard > sailing.aboard ? order[aboard - 1] : undefined;
  const rows = [
    { tone: "aboard", label: "Aboard", value: aboard },
    { tone: "booked", label: "To board", value: sailing.booked - aboard },
    { tone: "free", label: "Free", value: total - sailing.booked },
  ] as const;
  return (
    // The panel is as long as the boat it shows.
    <div
      className="sk-part sk-deck ex-part"
      data-lands={3}
      style={{ "--boat": `${w}px` } as CSSProperties}
    >
      <div className="sk-about">
        <p className="sk-boat-name">{VESSELS[v].name}</p>
        <p className="sk-trip">
          {sailing.time} to {sailing.to}, berth {sailing.berth}
        </p>
        <dl>
          {rows.map((r) => (
            <div key={r.tone}>
              <dt>
                <i data-tone={r.tone} />
                {r.label}
              </dt>
              <dd>{r.value}</dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="sk-plan">
        <svg
          key={sailing.id}
          viewBox={`0 0 ${w} ${DECK_H}`}
          width={w}
          height={DECK_H}
          aria-hidden="true"
          focusable="false"
        >
          <defs>
            {/* Every row of seats is lit the same way: one capsule's worth of light, repeated. */}
            <linearGradient
              id="sk-seat"
              gradientUnits="userSpaceOnUse"
              x1="0"
              x2="0"
              y1={FIRST_ROW + SEAT.h}
              y2={FIRST_ROW + SEAT.h - ROW_PITCH}
              spreadMethod="repeat"
            >
              <stop offset="0.05" stopColor="var(--sk-light-0)" />
              <stop offset="0.72" stopColor="var(--sk-light-1)" />
            </linearGradient>
          </defs>
          <path d={hullPath(v)} className="sk-shell" />
          <path d={hullPath(v, 7)} className="sk-floor" />
          <path d={`M${w - 74} 46Q${w - 60} 70 ${w - 74} 94`} className="sk-bridge" />
          {/* The seats fill in from the stern, the way people come aboard. */}
          <clipPath id="sk-fill">
            <rect width={w} height={DECK_H} className="sk-fill" />
          </clipPath>
          <g clipPath="url(#sk-fill)">
            <path
              d={seatsPath(order.slice(sailing.booked))}
              className="sk-seats"
              data-tone="free"
            />
            <path
              d={seatsPath(order.slice(aboard, sailing.booked))}
              className="sk-seats"
              data-tone="booked"
            />
            {aboard > 0 && (
              <path d={seatsPath(order.slice(0, aboard))} className="sk-seats" data-tone="aboard" />
            )}
            {latest !== undefined && (
              <path
                key={latest}
                d={`M${seatAt(latest).join(" ")}v${SEAT.h - SEAT.w}`}
                className="sk-seats sk-latest"
              />
            )}
          </g>
        </svg>
      </div>
    </div>
  );
}
