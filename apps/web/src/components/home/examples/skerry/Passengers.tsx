// Today against the same day last week, hour by hour. Pointing at an hour turns the big number
// into that hour's; hours that haven't sailed yet are in the tone of a booked seat.
import { type CSSProperties, useState } from "react";
import { CHANGE, count, HOURS, NOW, TOTAL } from "./data.ts";

const W = 296;
const H = 116;
const BAR = 5;
const GAP = 2.5;
const STEP = (W - BAR * 2 - GAP) / (HOURS.length - 1);
const TOP = Math.max(...HOURS.map((h) => Math.max(h.today, h.lastWeek)));
/** A bar's line, from the bottom up; its round ends add half its width at both sides. */
const bar = (x: number, value: number) => {
  const h = Math.max(0.01, (value / TOP) * (H - BAR));
  return `M${x.toFixed(2)} ${H - BAR / 2}v${(-h).toFixed(2)}`;
};
const pad = (hour: number) => String(hour).padStart(2, "0");

type Series = "today" | "lastWeek";
const SERIES: readonly { id: Series; label: string }[] = [
  { id: "today", label: "Today" },
  { id: "lastWeek", label: "Last Wednesday" },
];

export function Passengers() {
  const [at, setAt] = useState<number | null>(null);
  const [hidden, setHidden] = useState<Series | null>(null);
  const hour = at === null ? null : HOURS[at];
  const change = hour ? Math.round((hour.today / hour.lastWeek - 1) * 100) : CHANGE;
  return (
    <div className="sk-part sk-people ex-part" data-lands={2}>
      <p className="sk-title">{hour ? `Passengers at ${pad(hour.hour)}:00` : "Passengers today"}</p>
      <p className="sk-figure">
        {count(hour ? hour.today : TOTAL.today)}
        <span className="sk-change" data-down={change < 0 || undefined}>
          {change < 0 ? "−" : "+"}
          {Math.abs(change)}%
        </span>
      </p>
      <div
        className="sk-hours"
        data-hidden={hidden ?? undefined}
        onPointerMove={(e) => {
          const box = e.currentTarget.getBoundingClientRect();
          const i = Math.round((((e.clientX - box.left) / box.width) * W - BAR) / STEP);
          setAt(Math.min(HOURS.length - 1, Math.max(0, i)));
        }}
        onPointerLeave={() => setAt(null)}
      >
        <svg
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={`Passengers by hour. Today ${count(TOTAL.today)}, last Wednesday ${count(TOTAL.lastWeek)}. The busiest hour is 17:00.`}
        >
          <defs>
            <linearGradient
              id="sk-light"
              gradientUnits="userSpaceOnUse"
              x1="0"
              x2="0"
              y1={H}
              y2="0"
            >
              <stop offset="0" stopColor="var(--sk-light-0)" />
              <stop offset="0.42" stopColor="var(--sk-light-1)" />
              <stop offset="1" stopColor="var(--sk-light-2)" />
            </linearGradient>
          </defs>
          {HOURS.map((h, i) => {
            const x = BAR / 2 + i * STEP;
            return (
              <g
                key={h.hour}
                className="sk-hour"
                data-dim={(at !== null && at !== i) || undefined}
                style={{ "--i": i } as CSSProperties}
              >
                <path d={bar(x, h.lastWeek)} data-series="lastWeek" />
                <path
                  d={bar(x + BAR + GAP, h.today)}
                  data-series="today"
                  data-booked={h.hour > NOW.hour || undefined}
                />
              </g>
            );
          })}
        </svg>
        <div className="sk-axis" aria-hidden="true">
          {HOURS.filter((h) => h.hour % 4 === 2).map((h) => (
            <span
              key={h.hour}
              style={{ left: `${(((h.hour - 6) * STEP + BAR + GAP / 2) / W) * 100}%` }}
            >
              {pad(h.hour)}
            </span>
          ))}
        </div>
      </div>
      <div className="sk-legend">
        {SERIES.map((s) => (
          <button
            key={s.id}
            type="button"
            aria-pressed={hidden !== s.id}
            onClick={() => setHidden(hidden === s.id ? null : s.id)}
          >
            <i data-tone={s.id === "today" ? "aboard" : "free"} />
            {s.label}
          </button>
        ))}
      </div>
    </div>
  );
}
