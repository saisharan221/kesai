// The water Skerry sails: a chart in the page's theme, the crossings, and the boats that are out.
import type { RefObject } from "react";
import { AFLOAT, type Sailing, VESSELS } from "./data.ts";
import { along, CHART, HARBOUR, PORTS, routePath } from "./geometry.ts";
import { useTraffic } from "./useTraffic.ts";

const ROUTES = Object.keys(PORTS) as (keyof typeof PORTS)[];
const BERTHS = [1, 2, 3, 4];

/** Where an island's name stands: on its own land, like on any chart. */
const NAME_AT = {
  holm: [590, 200],
  tarn: [701, 346],
  innis: [826, 80],
  sandry: [1004, 432],
} as const;

/** A phone gets a cut of the picture; from this width on the whole one. */
const WHOLE = "(min-width: 28.5rem)";

export function SeaChart({
  sailing,
  running,
  root,
}: {
  sailing: Sailing;
  running: boolean;
  root: RefObject<SVGSVGElement | null>;
}) {
  useTraffic(root, running);
  return (
    <div className="sk-sea" aria-hidden="true">
      {(["dark", "light"] as const).map((theme) => (
        <picture key={theme} className={`only-${theme}`}>
          <source
            media={WHOLE}
            srcSet={`/media/home/sea-${theme}.webp`}
            width={2400}
            height={1440}
          />
          <img
            src={`/media/home/sea-${theme}-phone.webp`}
            alt=""
            aria-hidden="true"
            width={1008}
            height={1134}
            loading="lazy"
            decoding="async"
            draggable={false}
            className="sk-water"
          />
        </picture>
      ))}
      <svg
        ref={root}
        viewBox={`0 0 ${CHART.w} ${CHART.h}`}
        preserveAspectRatio="xMinYMid slice"
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <linearGradient id="sk-wake" x1="0" x2="1" y1="0" y2="0">
            <stop offset="0" stopColor="var(--sk-foam)" stopOpacity="0" />
            <stop offset="1" stopColor="var(--sk-foam)" stopOpacity="0.8" />
          </linearGradient>
        </defs>
        {ROUTES.map((r) => (
          <path key={r} d={routePath(r)} className="sk-route" />
        ))}
        <path key={sailing.id} d={routePath(sailing.route)} pathLength={1} className="sk-way" />
        <g transform={`translate(${HARBOUR.join(" ")}) rotate(12)`}>
          {BERTHS.map((b) => (
            <path
              key={b}
              d={`M-5 ${(b - 2.5) * 7}h8`}
              className="sk-berth"
              data-on={b === sailing.berth || undefined}
            />
          ))}
        </g>
        <text x={HARBOUR[0] + 14} y={HARBOUR[1] - 22} className="sk-place">
          Port Merrow
        </text>
        {ROUTES.map((r) => {
          const [x, y] = NAME_AT[r];
          const on = r === sailing.route;
          return (
            <text
              key={r}
              x={x}
              y={y}
              textAnchor="middle"
              className="sk-place"
              data-on={on || undefined}
            >
              {PORTS[r].name}
              <tspan x={x} dy={17} className="sk-arrives">
                {on ? sailing.arrives : ""}
              </tspan>
            </text>
          );
        })}
        {AFLOAT.map((b) => {
          const p = along(b.route, b.at);
          return (
            <g
              key={b.vessel}
              data-boat={b.vessel}
              transform={`translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`}
              className="sk-boat"
              data-on={b.vessel === sailing.vessel || undefined}
            >
              <g
                data-hull
                transform={`rotate(${(p.angle + (b.heading === "in" ? 180 : 0)).toFixed(1)})`}
              >
                {b.at > 0 && (
                  <path d="M-13 -1L-58 -2.2V2.2L-13 1Z" fill="url(#sk-wake)" data-wake />
                )}
                <path
                  d="M-10 -4.2H3.4C7.4 -4.2 10.6 -2 13 0C10.6 2 7.4 4.2 3.4 4.2H-10Q-12 4.2 -12 2.2V-2.2Q-12 -4.2 -10 -4.2Z"
                  className="sk-hull"
                />
                <path d="M-7 0h8" className="sk-cabin" />
              </g>
              {b.at > 0 && (
                <text y={-13} textAnchor="middle" className="sk-name">
                  {VESSELS[b.vessel].name}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
