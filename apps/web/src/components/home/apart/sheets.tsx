// The five sheets one part is made of. What they say is in the part itself
// (tools/kits/items/calcom/booker), and sheets.test.ts holds them to it. What moves on a sheet is
// HTML above the drawing, so a move never paints the paper again; it moves while its sheet is the
// one on top (styles/apart.css).
import { type CSSProperties, Fragment, type ReactNode } from "react";
import { OUTLINES, SHEET } from "./outlines.ts";

/** What is on a sheet stays inside this box, in its middle. */
const BOX = { w: 768, h: 369 };
const AT = { x: (SHEET.w - BOX.w) / 2, y: (SHEET.h - BOX.h) / 2 };

interface SheetProps {
  n: number;
  /** What moves below the ink, and above it. */
  under?: ReactNode;
  over?: ReactNode;
  children: ReactNode;
}

export function Sheet({ n, under, over, children }: SheetProps) {
  const above = OUTLINES[n - 1];
  const ink = <g transform={`translate(${AT.x} ${AT.y})`}>{children}</g>;
  return (
    <>
      <svg className="apart-paper" viewBox={`0 0 ${SHEET.w} ${SHEET.h}`} aria-hidden="true">
        <defs>
          <clipPath id={`apart-cut-${n}`}>
            <path d={OUTLINES[n]} transform="scale(0.5)" />
          </clipPath>
          <linearGradient id={`apart-face-${n}`} x1="0" y1="0" x2="0.7" y2="1">
            <stop className="apart-from" />
            <stop className="apart-to" offset="1" />
          </linearGradient>
        </defs>
        <path className="apart-side" d={OUTLINES[n]} transform="translate(-2.5 8) scale(0.5)" />
        <path className="apart-rim" d={OUTLINES[n]} transform="scale(0.5)" />
        <g clipPath={`url(#apart-cut-${n})`}>
          <path
            fill={`url(#apart-face-${n})`}
            d={OUTLINES[n]}
            transform="translate(1.6 2.2) scale(0.5)"
          />
        </g>
        {!under && ink}
      </svg>
      {under && (
        <>
          <div className="apart-moves" aria-hidden="true">
            {under}
          </div>
          <svg className="apart-paper" viewBox={`0 0 ${SHEET.w} ${SHEET.h}`} aria-hidden="true">
            {ink}
          </svg>
        </>
      )}
      {over && (
        <div className="apart-moves" aria-hidden="true">
          {over}
        </div>
      )}
      {above && (
        // The shadow of the sheet above. It leaves with that sheet.
        <svg className="apart-shade" viewBox={`0 0 ${SHEET.w} ${SHEET.h}`} aria-hidden="true">
          <filter id={`apart-soft-${n}`} x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="22" />
          </filter>
          <g clipPath={`url(#apart-cut-${n})`}>
            <path
              d={above}
              transform="translate(12 20) scale(0.5)"
              filter={`url(#apart-soft-${n})`}
            />
          </g>
        </svg>
      )}
    </>
  );
}

/* ---------- The finished part ---------- */
/** A drawing can't wait for its picture by itself, so it only names one once the section is near. */
export function Finished({ near }: { near: boolean }) {
  return (
    <>
      {(["dark", "light"] as const).map((theme) => (
        <image
          key={theme}
          className={`only-${theme}`}
          href={near ? `/media/home/part-${theme}.webp` : undefined}
          x={9.5}
          y={9}
          width={749}
          height={349.5}
          clipPath="inset(0 round 7px)"
        />
      ))}
    </>
  );
}

/* ---------- The part's month, as large as a sheet ---------- */
/** A day, and how far it is to the next one and to the next week (also in styles/apart.css). */
const DAY = { w: 102, h: 68, right: 108, down: 75 };
const spot = (place: number) => ({ column: place % 7, week: Math.floor(place / 7) });
/** December 2026 begins on a Tuesday, one place after the first Monday. */
const MONTH = Array.from({ length: 31 }, (_, i) => {
  const { column, week } = spot(i + 1);
  return {
    day: i + 1,
    x: 6 + DAY.right * column,
    y: 0.5 + DAY.down * week,
    open: i + 1 >= 7 && column < 5,
  };
});
/** Lies on a day: the column and the week, for the styles. */
const on = (place: number) => {
  const { column, week } = spot(place);
  return { "--column": column, "--week": week } as CSSProperties;
};

function Days({ named, plain }: { named?: Record<number, string>; plain?: boolean }) {
  return (
    <>
      {MONTH.map(({ day, x, y, open }) => (
        <g key={day} className="apart-day" data-open={(open && !plain) || undefined}>
          {open && !plain && <rect x={x} y={y} width={DAY.w} height={DAY.h} rx={12} />}
          <text x={x + 15} y={y + 30}>
            {day}
          </text>
          {named?.[day] && (
            <text className="apart-name" x={x + 15} y={y + 54}>
              {named[day]}
            </text>
          )}
        </g>
      ))}
    </>
  );
}

/* ---------- Its states ---------- */
export function States() {
  return <Days named={{ 20: "Closed", 28: "Open" }} />;
}

export function StatesOver() {
  return (
    <>
      {[8, 10].map((day) => (
        <span key={day} className="apart-picked" data-day={day} style={on(day)}>
          {day}
          <span>Picked</span>
        </span>
      ))}
      <span className="apart-focus" style={on(25)}>
        <span>Focus</span>
      </span>
      <span className="apart-hover" style={on(17)}>
        <span>Hover</span>
      </span>
      <svg className="apart-pointer" viewBox="0 0 28 32" aria-hidden="true">
        <path d="M3 2.5v23.2l6-5.7 3.9 9 4.6-2-3.9-8.8h8.3z" />
      </svg>
    </>
  );
}

/* ---------- Its keys ---------- */
export function Keys() {
  return <Days plain />;
}

/** The day that has focus, below its number. */
export function KeysUnder() {
  return (
    <div className="apart-pad">
      <span className="apart-focus" style={on(16)} />
    </div>
  );
}

const TURNS = { right: 0, down: 90, left: 180, up: 270 } as const;

/** Each key lies on the day it goes to, and goes along with the day that has focus. The months
    before and after begin where this one has no days. */
export function KeysOver() {
  return (
    <>
      <Key name="Page Up" place={0} />
      <Key name="Page Down" place={32} />
      <div className="apart-week">
        <Key name="Home" place={14} />
        <Key name="End" place={20} />
      </div>
      <div className="apart-pad">
        <Key name="left" place={15} />
        <Key name="right" place={17} />
        <Key name="up" place={9} />
        <Key name="down" place={23} />
      </div>
    </>
  );
}

function Key({ name, place }: { name: string; place: number }) {
  const turn = name in TURNS ? TURNS[name as keyof typeof TURNS] : undefined;
  return (
    <span className="apart-key" data-key={name} style={on(place)}>
      <span>
        {turn === undefined ? (
          name
        ) : (
          <svg viewBox="0 0 32 32" aria-hidden="true" style={{ rotate: `${turn}deg` }}>
            <path d="M4 16h24M20 8l8 8-8 8" />
          </svg>
        )}
      </span>
    </span>
  );
}

/* ---------- Its code and test ---------- */
/** From the part's own file: what the keys on the sheet above do. */
export const CODE = [
  'case "ArrowRight":',
  "  to = addDays(from, 1);",
  "  break;",
  'case "ArrowUp":',
  "  to = addDays(from, -7);",
  "  break;",
  'case "ArrowDown":',
  "  to = addDays(from, 7);",
  "  break;",
  'case "Home":',
  "  to = addDays(from, -weekdayIndex(from));",
] as const;
/** From its test. */
export const CHECKS = [
  ["Each open day is announced with", "its full date, not only its number"],
  ["Enter on an open day picks it and the", "slot column lists that day's times"],
  ["Days with no slots are disabled", "and skipped by Tab"],
  ["Days, the month buttons and slots", "show a visible focus ring"],
] as const;

export function Code() {
  return (
    <>
      <text className="apart-file" x={4} y={24}>
        calcom-booker.tsx
      </text>
      <text className="apart-code" xmlSpace="preserve">
        {CODE.map((line, i) => (
          <tspan key={i} x={4} y={64 + i * 29}>
            {line}
          </tspan>
        ))}
      </text>
      <text className="apart-file" x={452} y={24}>
        booker.kesai.spec.ts
      </text>
      <text className="apart-check">
        {CHECKS.map(([one, two], i) => (
          <Fragment key={one}>
            <tspan x={452} y={64 + i * 82}>
              {one}
            </tspan>
            <tspan x={452} y={89 + i * 82}>
              {two}
            </tspan>
          </Fragment>
        ))}
      </text>
    </>
  );
}

/** The case it is about, below the words. */
export function CodeUnder() {
  return <span className="apart-mark" />;
}

/* ---------- Its licence ---------- */
/** The part says this on its second line. */
export const CREDIT = ["Behaviour modelled on", "Cal.com (AGPL-3.0);", "no Cal.com code"] as const;

export function Licence() {
  return (
    <>
      <filter id="apart-letters" x="-5%" y="-5%" width="110%" height="110%">
        <feGaussianBlur in="SourceAlpha" stdDeviation="5" />
        <feOffset dx="7" dy="10" result="lit" />
        <feComposite in="SourceAlpha" in2="lit" operator="out" result="dark" />
        <feFlood className="apart-hollow" />
        <feComposite in2="dark" operator="in" result="shade" />
        <feMerge>
          <feMergeNode in="SourceGraphic" />
          <feMergeNode in="shade" />
        </feMerge>
      </filter>
      <text className="apart-credit">
        {CREDIT.map((line, i) => (
          <tspan key={line} x={4} y={14 + i * 27}>
            {line}
          </tspan>
        ))}
      </text>
      <text className="apart-licence" x={-12} y={398} filter="url(#apart-letters)">
        MIT
      </text>
    </>
  );
}
