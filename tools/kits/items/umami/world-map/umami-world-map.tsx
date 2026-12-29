"use client";

// SPDX-License-Identifier: MIT
// From Umami v3.5.1 (MIT); made standalone by Kesai Teardowns
//
// Copyright (c) 2022 Umami Software, Inc. <hello@umami.is>
// colord, whose colour maths is re-implemented here: Copyright (c) 2020 Vlad Shilov (MIT, the
// terms below).
//
// Permission is hereby granted, free of charge, to any person obtaining a copy of this software
// and associated documentation files (the "Software"), to deal in the Software without
// restriction, including without limitation the rights to use, copy, modify, merge, publish,
// distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the
// Software is furnished to do so, subject to the following conditions:
//
// The above copyright notice and this permission notice shall be included in all copies or
// substantial portions of the Software.
//
// THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING
// BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND
// NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM,
// DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
// OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.
//
// Source: the overview's map card, src/components/metrics/WorldMap.tsx (+ WorldMap.module.css) in
// the Panel that src/app/(main)/websites/[websiteId]/WebsitePanels.tsx gives it
// (src/components/common/Panel.tsx), with THEME_COLORS and getThemeColors (src/lib/constants.ts,
// src/lib/colors.ts), percentFilter (src/lib/filters.ts), formatLongNumber (src/lib/format.ts) and
// the English labels (src/components/messages.ts, public/intl/messages/en-US.json). The countries
// are umami-world-map-geo.ts. zen's Column, Box and FloatingTooltip (@umami/react-zen 0.255.0,
// MIT) are plain elements with zen's classes; colord's lighten and darken (colord 2.14.0, MIT)
// are re-implemented in shade() below. The map is react-simple-maps, as in Umami.
// Made standalone: the country metrics come in as props (Umami queries its API), no i18n, no
// react-zen, zen's design tokens as --umami-* variables, Inter from Fontsource.
// Fixed, otherwise Umami's own code:
// - map-tab-stops: the countries are not tab stops. In Umami every one of the 177 paths has
//   tabindex 0, so Tab walks 177 unnamed stops before reaching the next panel.
// - map-named: the map is one image named "Visitors by country". In Umami the svg has no role and
//   no name.
// - country-data-reachable: the visitors per country are also a visually hidden table, so they
//   can be read without a pointer. In Umami they are only in a tooltip that follows the mouse.
//
// Usage:
//
//   import { WorldMap } from "@/components/umami-world-map";
//   <WorldMap data={[{ x: "FR", y: 8 }, { x: "DE", y: 5 }]} />   // Umami's country metrics
//
// Drag and wheel zoom the map, as in Umami (react-simple-maps' ZoomableGroup).
import "@fontsource-variable/inter";
import { type CSSProperties, useEffect, useId, useMemo, useRef, useState } from "react";
import { ComposableMap, Geographies, Geography, ZoomableGroup } from "react-simple-maps";
import { WORLD } from "@/components/umami-world-map-geo";

export type UmamiTheme = "umami" | "host";

/** One country's visitors: x is its ISO 3166-1 alpha-2 code, y the count (Umami's metrics). */
export interface CountryMetric {
  x: string;
  y: number;
}

const LABELS = {
  title: "Visitors by country",
  country: "Country",
  visitors: "Visitors",
  unknown: "Unknown",
};

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

/** THEME_COLORS: the primary blue, and the base fill of a country with no visitors. */
const PRIMARY = "#2680eb";
const FILL = { light: "#f9f9f9", dark: "#191919" };

/** colord's lighten (amount > 0) and darken (amount < 0): HSL lightness ± amount, clamped. */
function shade(hex: string, amount: number): string {
  const n = Number.parseInt(hex.slice(1), 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  let h = 0;
  if (d) h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  h = (h * 60 + 360) % 360;
  const l0 = (max + min) / 2;
  const s = d ? d / (1 - Math.abs(2 * l0 - 1)) : 0;
  const l = Math.min(1, Math.max(0, l0 + amount));
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  const [r1, g1, b1] =
    h < 60
      ? [c, x, 0]
      : h < 120
        ? [x, c, 0]
        : h < 180
          ? [0, c, x]
          : h < 240
            ? [0, x, c]
            : h < 300
              ? [x, 0, c]
              : [c, 0, x];
  return `#${[r1, g1, b1]
    .map((v) =>
      Math.round((v + m) * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}

/** Umami's formatNumber and formatLongNumber: 8, 1.20k, 34.5k. */
function formatLongNumber(value: number): string {
  const n = Number(value);
  if (n >= 999950000) return `${(n / 1000000000).toFixed(1)}b`;
  if (n >= 999500) return `${(n / 1000000).toFixed(1)}m`;
  if (n >= 99950) return `${(n / 1000).toFixed(0)}k`;
  if (n >= 9995) return `${(n / 1000).toFixed(1)}k`;
  if (n >= 999.5) return `${(n / 1000).toFixed(2)}k`;
  return n.toFixed(0);
}

/** The --umami-* tokens. "umami": Umami's own colours (light, and dark under `.dark`). */
const umamiTheme = (theme: UmamiTheme) =>
  theme === "host"
    ? cx(
        "[--umami-surface:var(--card)] [--umami-fg:var(--card-foreground)] [--umami-edge:var(--border)]",
        "[--umami-map:var(--primary)] [--umami-map-fill:var(--muted)] [--umami-font:inherit]",
      )
    : cx(
        "[--umami-surface:#ffffff] [--umami-fg:#171717] [--umami-edge:#d4d4d4]",
        "dark:[--umami-surface:#171717] dark:[--umami-fg:#f5f5f5] dark:[--umami-edge:#404040]",
        "[--umami-map:#2680eb]",
        "[--umami-font:'Inter_Variable',Inter,ui-sans-serif,system-ui,sans-serif]",
      );

/** zen's FloatingTooltip: centred over the pointer, 10px above it, kept 8px inside the window. */
function FloatingTooltip({ children }: { children: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ x: -1000, y: -1000 });
  useEffect(() => {
    let frame = 0;
    let pointer = { x: 0, y: 0 };
    const flush = () => {
      frame = 0;
      const rect = ref.current?.getBoundingClientRect();
      const half = (rect?.width ?? 0) / 2;
      const height = rect?.height ?? 0;
      const minX = half + 8;
      const maxX = Math.max(minX, window.innerWidth - half - 8);
      const minY = height + 10 + 8;
      const maxY = Math.max(minY, window.innerHeight - 8);
      setPos({
        x: Math.min(Math.max(pointer.x, minX), maxX),
        y: Math.min(Math.max(pointer.y, minY), maxY),
      });
    };
    const onMove = (e: MouseEvent) => {
      pointer = { x: e.clientX, y: e.clientY };
      if (!frame) frame = requestAnimationFrame(flush);
    };
    document.addEventListener("mousemove", onMove, { passive: true });
    return () => {
      document.removeEventListener("mousemove", onMove);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);
  return (
    <div
      ref={ref}
      role="tooltip"
      className="pointer-events-none fixed z-50 w-fit max-w-xs -translate-x-1/2 -translate-y-[calc(100%+10px)] text-sm subpixel-antialiased"
      style={{ left: pos.x, top: pos.y }}
    >
      <div className="rounded-md bg-black/80 px-3 py-1 text-white">{children}</div>
    </div>
  );
}

export interface WorldMapProps {
  /** Visitors per country: Umami's country metrics ({ x: "FR", y: 8 }). */
  data?: CountryMetric[];
  /** The map's accessible name, and the hidden table's caption. */
  label?: string;
  /** "umami": Umami's own colours. "host": your shadcn tokens. */
  theme?: UmamiTheme;
  className?: string;
}

export function WorldMap({
  data = [],
  label = LABELS.title,
  theme = "umami",
  className,
}: WorldMapProps) {
  const [tooltip, setTooltip] = useState<string | null>(null);
  const titleId = useId();
  // percentFilter: each country's share of all the visitors listed.
  const metrics = useMemo(() => {
    const total = data.reduce((n, { y }) => n + y, 0);
    return data.map(({ x, y }) => ({ x, y, z: total ? (y / total) * 100 : 0 }));
  }, [data]);
  const names = useMemo(
    () => new Map(WORLD.features.map((f) => [f.properties.code, f.properties.name])),
    [],
  );

  /** Umami's getFillColor: light lightens the primary, dark darkens it, by 0.4 × (1 − share). */
  const fills = (code: string) => {
    const country = metrics.find(({ x }) => x === code);
    if (!country) return { light: FILL.light, dark: FILL.dark, share: 0 };
    const amount = 0.4 * (1.0 - country.z / 100);
    return { light: shade(PRIMARY, amount), dark: shade(PRIMARY, -amount), share: country.z };
  };

  const hover = (code: string) => {
    if (code === "AQ") return;
    const country = metrics.find(({ x }) => x === code);
    const name = (code && names.get(code)) || LABELS.unknown;
    setTooltip(`${name}: ${formatLongNumber(country?.y ?? 0)} ${LABELS.visitors.toLowerCase()}`);
  };

  return (
    <div
      data-kesai-part="world-map"
      className={cx(
        umamiTheme(theme),
        "relative flex flex-col gap-3 rounded-md border border-(--umami-edge) bg-(--umami-surface)",
        "font-(family-name:--umami-font) text-sm/[1.5] text-(--umami-fg) antialiased",
        className,
      )}
    >
      <div className="my-auto flex flex-col overflow-hidden">
        <ComposableMap projection="geoMercator" role="img" aria-labelledby={titleId}>
          <title id={titleId}>{label}</title>
          <ZoomableGroup zoom={0.8} minZoom={0.7} center={[0, 40]}>
            <Geographies geography={WORLD}>
              {({ geographies }) =>
                geographies.map((geo) => {
                  const code: string = geo.properties?.code ?? "";
                  const f = fills(code);
                  return (
                    <Geography
                      key={geo.rsmKey}
                      geography={geo}
                      tabIndex={-1}
                      data-kesai-item=""
                      data-code={code}
                      stroke={theme === "host" ? "var(--umami-map)" : PRIMARY}
                      opacity={code === "AQ" ? 0 : 1}
                      style={
                        {
                          "--umami-fill": f.light,
                          "--umami-fill-dark": f.dark,
                          // In the host theme: from a pale tint (a sliver of the visitors) to the
                          // full primary, as Umami's lighten runs from +40% lightness to none.
                          "--umami-fill-host": `color-mix(in oklab, var(--umami-map) ${
                            f.share ? Math.round(15 + 0.85 * f.share) : 0
                          }%, var(--umami-map-fill))`,
                        } as CSSProperties
                      }
                      className={cx(
                        "outline-none hover:fill-(--umami-map)",
                        theme === "host"
                          ? "fill-(--umami-fill-host)"
                          : "fill-(--umami-fill) dark:fill-(--umami-fill-dark)",
                      )}
                      onMouseOver={() => hover(code)}
                      onMouseOut={() => setTooltip(null)}
                    />
                  );
                })
              }
            </Geographies>
          </ZoomableGroup>
        </ComposableMap>
      </div>
      {/* The wrapper is what hides it: a table ignores the 1px width and would widen the page. */}
      <div className="sr-only">
        <table>
          <caption>{label}</caption>
          <thead>
            <tr>
              <th scope="col">{LABELS.country}</th>
              <th scope="col">{LABELS.visitors}</th>
            </tr>
          </thead>
          <tbody>
            {data.map(({ x, y }) => (
              <tr key={x}>
                <th scope="row">{names.get(x) || LABELS.unknown}</th>
                <td>{formatLongNumber(y)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {tooltip && <FloatingTooltip>{tooltip}</FloatingTooltip>}
    </div>
  );
}
