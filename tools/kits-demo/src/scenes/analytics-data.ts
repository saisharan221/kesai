// Made-up traffic for the analytics screen, for any range its date filter offers: a year of growth,
// quiet weekends, a launch day and a slow tail after it. The same numbers on every visit.
import type { PagesRow } from "@/components/umami-pages-table";
import type { ChartUnit, PageviewsPoint } from "@/components/umami-pageviews-chart";

/** The day the numbers end on (a Thursday). */
export const NOW = new Date(2026, 11, 10, 23, 59, 59);

const DAY = 86_400_000;
const LAUNCH = 13;
/** How a day's visitors spread over its hours: Europe's morning, then America's. */
const HOURS = [
  9, 7, 6, 6, 8, 13, 22, 36, 52, 61, 63, 58, 55, 62, 71, 74, 70, 61, 50, 42, 35, 28, 20, 13,
];
const HOURS_SUM = HOURS.reduce((a, b) => a + b, 0);

const midnight = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d: Date, n: number) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, d.getHours());
const addMonths = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth() + n, 1);
/** Steady noise: the same day always gets the same number, between -1 and 1. */
const noise = (n: number) => (((n * 37 + 11) % 41) - 20) / 20;

/** Visitors on one day, counted back from NOW. */
function visitorsOn(day: Date): number {
  const ago = Math.round((midnight(NOW).getTime() - midnight(day).getTime()) / DAY);
  if (ago < 0 || ago > 420) return 0;
  const weekend = day.getDay() === 0 || day.getDay() === 6;
  const since = LAUNCH - ago;
  const launch = since >= 0 && since < 6 ? 1 + 0.95 * 0.52 ** since : 1;
  return Math.round(620 * 0.9958 ** ago * (weekend ? 0.56 : 1) * (1 + noise(ago) * 0.07) * launch);
}

const visitorsAt = (hour: Date) =>
  Math.round((visitorsOn(hour) * (HOURS[hour.getHours()] ?? 0)) / HOURS_SUM);

const views = (visitors: number, i: number) => Math.round(visitors * (1.66 + noise(i * 3) * 0.12));

interface Range {
  unit: ChartUnit;
  start: Date;
  end: Date;
  /** Where the period before it starts, to compare with. */
  before: Date;
}

/** The dates a date-filter value stands for. */
export function rangeOf(value: string): Range {
  const today = midnight(NOW);
  const back = (days: number): Range => {
    const start = addDays(today, 1 - days);
    return { unit: "day", start, end: NOW, before: addDays(start, -days) };
  };
  const months = (n: number): Range => {
    const start = addMonths(today, 1 - n);
    return { unit: "month", start, end: NOW, before: addMonths(start, -n) };
  };
  const custom = value.match(/^range:(\d+):(\d+)$/);
  if (custom) {
    const start = new Date(Number(custom[1]));
    const end = new Date(Number(custom[2]));
    const days = Math.round((end.getTime() - start.getTime()) / DAY);
    return { unit: "day", start, end, before: addDays(start, -days) };
  }
  switch (value) {
    case "0day":
    case "24hour":
      return { unit: "hour", start: today, end: NOW, before: addDays(today, -1) };
    case "0week":
      return back(((NOW.getDay() + 6) % 7) + 1);
    case "7day":
      return back(7);
    case "0month":
      return back(NOW.getDate());
    case "90day":
      return back(90);
    case "6month":
      return months(6);
    case "0year":
    case "12month":
    case "all":
      return months(12);
    default:
      return back(30);
  }
}

const pad = (n: number) => String(n).padStart(2, "0");
const stamp = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:00:00Z`;

function buckets({ unit, start, end }: Pick<Range, "unit" | "start" | "end">): [Date, number][] {
  const out: [Date, number][] = [];
  if (unit === "hour") {
    for (let t = start; t <= end; t = new Date(t.getTime() + 3_600_000)) {
      out.push([t, visitorsAt(t)]);
    }
  } else if (unit === "day") {
    for (let t = midnight(start); t <= end; t = addDays(t, 1)) out.push([t, visitorsOn(t)]);
  } else {
    for (let m = addMonths(start, 0); m <= end; m = addMonths(m, 1)) {
      let sum = 0;
      for (let d = m; d < addMonths(m, 1) && d <= end; d = addDays(d, 1)) sum += visitorsOn(d);
      out.push([m, sum]);
    }
  }
  return out;
}

const total = (list: [Date, number][]) => list.reduce((a, [, n]) => a + n, 0);

const PATHS: [string, number][] = [
  ["/", 31],
  ["/getting-started", 15],
  ["/reference/cli", 13],
  ["/guides/sync", 12],
  ["/changelog", 11],
  ["/guides/offline", 10],
];
const ENTRIES: [string, number][] = [
  ["/", 47],
  ["/getting-started", 11],
  ["/guides/offline", 10],
  ["/guides/sync", 10],
  ["/reference/config", 7],
  ["/changelog", 7],
];
const COUNTRIES: [string, number][] = [
  ["US", 23],
  ["GB", 11],
  ["DE", 10],
  ["FR", 8],
  ["IN", 7],
  ["SE", 5],
  ["JP", 5],
  ["NL", 4],
  ["CA", 4],
  ["BR", 3],
  ["AU", 3],
  ["ES", 2],
];

/** Everything the screen shows for one website (by its size) and one range. */
export function trafficFor(size: number, value: string) {
  const range = rangeOf(value);
  const n = (v: number) => Math.round(v * size);
  const now = buckets(range);
  const visitors = n(total(now));
  const visitorsBefore = n(
    total(
      buckets({ unit: range.unit, start: range.before, end: new Date(range.start.getTime() - 1) }),
    ),
  );
  const sessions: PageviewsPoint[] = now.map(([d, v]) => ({ x: stamp(d), y: n(v) }));
  const pageviews: PageviewsPoint[] = now.map(([d, v], i) => ({ x: stamp(d), y: n(views(v, i)) }));
  const seen = pageviews.reduce((a, p) => a + p.y, 0);
  const visits = Math.round(visitors * 1.18);
  const visitsBefore = Math.round(visitorsBefore * 1.16);
  const rows = (list: [string, number][]): PagesRow[] =>
    list.map(([label, percent]) => ({
      label,
      count: Math.round((visitors * percent) / 100),
      percent,
    }));
  return {
    range,
    data: { pageviews, sessions },
    stats: {
      visitors,
      visits,
      pageviews: seen,
      bounces: Math.round(visits * 0.38),
      totaltime: visits * 134,
      comparison: {
        visitors: visitorsBefore,
        visits: visitsBefore,
        pageviews: Math.round(visitorsBefore * 1.58),
        bounces: Math.round(visitsBefore * 0.41),
        totaltime: visitsBefore * 122,
      },
    },
    paths: rows(PATHS),
    entries: rows(ENTRIES),
    countries: COUNTRIES.map(([x, share]) => ({ x, y: Math.round((visitors * share) / 100) })),
  };
}
