// Sample data for the Kelpline dashboard. Everything is generated deterministically from the
// site and the calendar date, relative to today, so the numbers are stable across reloads and the
// most recent day is always "today so far".
import {
  addDays,
  addHours,
  addMonths,
  differenceInCalendarDays,
  differenceInMilliseconds,
  endOfDay,
  format,
  isSameDay,
  startOfDay,
  startOfHour,
  startOfMonth,
  startOfWeek,
  startOfYear,
  subDays,
  subHours,
  subMonths,
} from "date-fns";

export type Unit = "hour" | "day" | "month";

export interface Site {
  id: string;
  name: string;
  domain: string;
  /** Monogram colour (hue only; lightness comes from the theme). */
  hue: number;
  /** Typical weekday visitors at the start of the 2-year window. */
  base: number;
  /** Days since the tracking script went live (a new site has little or no history). */
  ageDays: number;
  pages: PageDef[];
  countries: [code: string, name: string, weight: number][];
  languages: [name: string, weight: number][];
  /** Days (counted back from today) with a traffic spike, and its size. */
  spikes: [daysAgo: number, factor: number][];
}

interface PageDef {
  path: string;
  title: string;
  weight: number;
  /** Share of visits that start here, relative to `weight`. */
  entry: number;
  /** Share of visits that end here, relative to `weight`. */
  exit: number;
}

const p = (path: string, title: string, weight: number, entry = 1, exit = 1): PageDef => ({
  path,
  title,
  weight,
  entry,
  exit,
});

const WORLD_DEV: Site["countries"] = [
  ["US", "United States", 31],
  ["IN", "India", 13],
  ["DE", "Germany", 8.5],
  ["GB", "United Kingdom", 6.2],
  ["BR", "Brazil", 4.4],
  ["FR", "France", 4.1],
  ["CA", "Canada", 3.6],
  ["JP", "Japan", 3.1],
  ["NL", "Netherlands", 2.6],
  ["PL", "Poland", 2.2],
  ["CN", "China", 2.1],
  ["KR", "South Korea", 1.9],
  ["ES", "Spain", 1.8],
  ["AU", "Australia", 1.7],
  ["SE", "Sweden", 1.2],
  ["ID", "Indonesia", 1.2],
  ["UA", "Ukraine", 1.1],
  ["VN", "Vietnam", 1],
  ["IT", "Italy", 1],
  ["MX", "Mexico", 0.9],
  ["TR", "Turkey", 0.8],
  ["CH", "Switzerland", 0.7],
  ["SG", "Singapore", 0.7],
  ["AR", "Argentina", 0.6],
  ["NG", "Nigeria", 0.5],
  ["ZA", "South Africa", 0.4],
  ["FI", "Finland", 0.4],
  ["PT", "Portugal", 0.4],
  ["IL", "Israel", 0.4],
  ["NO", "Norway", 0.3],
];

const LANG_DEV: Site["languages"] = [
  ["English", 58],
  ["Chinese", 7.5],
  ["German", 6.2],
  ["Portuguese", 5.1],
  ["Japanese", 4.3],
  ["French", 4],
  ["Spanish", 3.9],
  ["Korean", 2.6],
  ["Russian", 2.2],
  ["Polish", 1.8],
];

export const SITES: Site[] = [
  {
    id: "tidepool",
    name: "Tidepool Docs",
    domain: "docs.tidepool.dev",
    hue: 190,
    base: 5200,
    ageDays: 900,
    spikes: [
      [41, 2.6],
      [40, 1.7],
      [39, 1.25],
      [126, 1.9],
      [125, 1.3],
    ],
    countries: WORLD_DEV,
    languages: LANG_DEV,
    pages: [
      p("/docs/getting-started/installation", "Installation", 100, 2.4, 0.6),
      p("/docs/getting-started/quickstart", "Quickstart", 78, 1.6, 0.8),
      p("/docs", "Documentation home", 64, 2.8, 0.5),
      p("/docs/api/client/create-client", "createClient()", 46, 1.3, 1.1),
      p("/docs/guides/authentication/oauth-device-flow", "OAuth device flow", 38, 1.5, 1.2),
      p("/docs/guides/migrating-from-v3-to-v4", "Migrating from v3 to v4", 35, 1.9, 1.4),
      p("/docs/api/streams/subscribe", "streams.subscribe()", 29, 0.9, 1.2),
      p("/docs/concepts/consistency-and-replication", "Consistency and replication", 24, 0.7, 1.3),
      p("/docs/reference/configuration-file", "Configuration file reference", 22, 0.8, 1.1),
      p("/docs/guides/deploying-on-kubernetes-with-helm", "Deploying on Kubernetes with Helm", 19, 1.4, 1.5),
      p("/docs/troubleshooting/connection-refused-errors", "Connection refused errors", 17, 2.2, 1.8),
      p("/changelog", "Changelog", 15, 0.8, 1.6),
      p("/docs/api/errors", "Error codes", 13, 1.6, 1.4),
      p("/docs/sdk/python", "Python SDK", 12, 1, 1),
      p("/docs/sdk/go", "Go SDK", 9, 1, 1),
    ],
  },
  {
    id: "halyard",
    name: "Halyard API Reference",
    domain: "halyard.io/docs",
    hue: 32,
    base: 1900,
    ageDays: 900,
    spikes: [[18, 2.1]],
    countries: [
      ["US", "United States", 38],
      ["GB", "United Kingdom", 9],
      ["DE", "Germany", 7],
      ["CA", "Canada", 6],
      ["IN", "India", 6],
      ["AU", "Australia", 4],
      ["NL", "Netherlands", 3.5],
      ["FR", "France", 3.2],
      ["IE", "Ireland", 2.4],
      ["SE", "Sweden", 2],
      ["BR", "Brazil", 1.8],
      ["SG", "Singapore", 1.6],
      ["ES", "Spain", 1.3],
      ["JP", "Japan", 1.1],
      ["NZ", "New Zealand", 0.9],
    ],
    languages: [
      ["English", 74],
      ["German", 6],
      ["French", 4],
      ["Spanish", 3.5],
      ["Portuguese", 2],
      ["Dutch", 1.8],
      ["Japanese", 1.2],
    ],
    pages: [
      p("/docs/reference/payments/create", "Create a payment", 100, 2, 0.8),
      p("/docs/reference/authentication", "Authentication", 82, 2.6, 0.6),
      p("/docs/reference/webhooks/verifying-signatures", "Verifying webhook signatures", 55, 1.8, 1.2),
      p("/docs/reference/errors", "Errors", 47, 1.5, 1.3),
      p("/docs/reference/pagination", "Pagination", 31, 0.9, 1.1),
      p("/docs/reference/idempotent-requests", "Idempotent requests", 28, 1.1, 1),
      p("/docs/reference/customers/list", "List customers", 22, 0.8, 1.2),
      p("/docs/reference/refunds/create", "Create a refund", 20, 0.9, 1.2),
      p("/docs/reference/rate-limits", "Rate limits", 17, 1.2, 1.4),
      p("/docs/reference/versioning", "Versioning", 12, 0.8, 1.5),
      p("/docs", "API reference home", 11, 1.8, 0.6),
    ],
  },
  {
    id: "brine",
    name: "Brine CLI",
    domain: "brine.sh",
    hue: 265,
    base: 620,
    ageDays: 410,
    spikes: [
      [9, 3.4],
      [8, 1.8],
      [7, 1.3],
    ],
    countries: WORLD_DEV.slice(0, 22),
    languages: LANG_DEV.slice(0, 8),
    pages: [
      p("/", "Brine", 100, 3.2, 0.7),
      p("/install", "Install", 74, 1.6, 0.9),
      p("/commands/brine-sync", "brine sync", 41, 1, 1.2),
      p("/commands/brine-init", "brine init", 36, 0.8, 0.8),
      p("/config", "Configuration", 26, 0.8, 1.1),
      p("/commands/brine-diff", "brine diff", 21, 0.8, 1.3),
      p("/recipes/ci-with-github-actions", "CI with GitHub Actions", 17, 1.4, 1.5),
      p("/faq", "FAQ", 11, 1, 1.6),
    ],
  },
  {
    id: "anchorage",
    name: "Anchorage SDK",
    domain: "sdk.anchorage.app",
    hue: 140,
    base: 0,
    ageDays: 0,
    spikes: [],
    countries: [],
    languages: [],
    pages: [],
  },
];

// ---------------------------------------------------------------------------------------------
// Deterministic noise

function hash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** A stable pseudo-random number in [0, 1) for a key. */
function rand(key: string): number {
  let t = hash(key) + 0x6d2b79f5;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Share of a day's traffic in each hour (UTC-ish wall clock): docs peak in working hours. */
const HOUR_CURVE = (() => {
  const raw = Array.from({ length: 24 }, (_, h) => {
    const work = Math.exp(-((h - 14.5) ** 2) / 18);
    const asia = 0.45 * Math.exp(-((h - 4) ** 2) / 8);
    return 0.12 + work + asia;
  });
  const total = raw.reduce((a, b) => a + b, 0);
  return raw.map((v) => v / total);
})();

export interface Totals {
  visitors: number;
  visits: number;
  views: number;
  bounces: number;
  totaltime: number;
}

const zero = (): Totals => ({ visitors: 0, visits: 0, views: 0, bounces: 0, totaltime: 0 });

/** One full day's totals for a site (before any "today so far" cut). */
function dayTotals(site: Site, day: Date, today: Date): Totals {
  const daysAgo = differenceInCalendarDays(today, day);
  if (daysAgo < 0 || daysAgo > site.ageDays || site.base === 0) return zero();
  const key = `${site.id}:${format(day, "yyyy-MM-dd")}`;
  const dow = day.getDay();
  const weekday = dow === 0 ? 0.42 : dow === 6 ? 0.48 : dow === 1 ? 0.97 : dow === 5 ? 0.9 : 1;
  // Grows about 30% a year; a new site ramps up over its first weeks.
  const growth = 1 + 0.3 * ((730 - daysAgo) / 365);
  const ramp = Math.min(1, (site.ageDays - daysAgo + 1) / 30);
  // The last two weeks of December are quiet; so is early January.
  const m = day.getMonth();
  const d = day.getDate();
  const holiday =
    (m === 11 && d >= 24) || (m === 0 && d <= 2) ? 0.55 : m === 11 && d >= 19 ? 0.8 : 1;
  const summer = m === 7 ? 0.88 : 1;
  const spike = site.spikes.find(([ago]) => ago === daysAgo)?.[1] ?? 1;
  const noise = 0.9 + rand(key) * 0.2;
  const visitors = site.base * weekday * growth * ramp * holiday * summer * spike * noise;
  // A spike brings drive-by readers: more bounces, shorter visits.
  const spiky = spike > 1.2;
  const visits = visitors * (1.28 + rand(`${key}:v`) * 0.08);
  const views = visits * (spiky ? 2.1 : 2.75 + rand(`${key}:pv`) * 0.4);
  const bounceRate = (spiky ? 0.58 : 0.44) + rand(`${key}:b`) * 0.05;
  const avgTime = (spiky ? 120 : 196) + rand(`${key}:t`) * 30;
  return {
    visitors,
    visits,
    views,
    bounces: visits * bounceRate,
    totaltime: visits * avgTime,
  };
}

function scale(t: Totals, f: number): Totals {
  return {
    visitors: t.visitors * f,
    visits: t.visits * f,
    views: t.views * f,
    bounces: t.bounces * f,
    totaltime: t.totaltime * f,
  };
}

function add(a: Totals, b: Totals): Totals {
  return {
    visitors: a.visitors + b.visitors,
    visits: a.visits + b.visits,
    views: a.views + b.views,
    bounces: a.bounces + b.bounces,
    totaltime: a.totaltime + b.totaltime,
  };
}

/** Traffic in one hour, with a little hour-level noise. */
function hourTotals(site: Site, hour: Date, today: Date): Totals {
  const day = dayTotals(site, startOfDay(hour), today);
  const h = hour.getHours();
  const jitter = 0.85 + rand(`${site.id}:${format(hour, "yyyy-MM-dd HH")}`) * 0.3;
  return scale(day, HOUR_CURVE[h] * jitter);
}

/** Traffic between two moments, summed hour by hour on partial days and day by day otherwise. */
function rangeTotals(site: Site, start: Date, end: Date, now: Date): Totals {
  const today = startOfDay(now);
  let total = zero();
  let cursor = startOfHour(start);
  const stop = end < now ? end : now;
  while (cursor <= stop) {
    const dayStart = startOfDay(cursor);
    const dayEnd = endOfDay(cursor);
    if (cursor.getTime() === dayStart.getTime() && dayEnd <= stop) {
      total = add(total, dayTotals(site, dayStart, today));
      cursor = addDays(dayStart, 1);
    } else {
      total = add(total, hourTotals(site, cursor, today));
      cursor = addHours(cursor, 1);
    }
  }
  return total;
}

// ---------------------------------------------------------------------------------------------
// Date ranges

export interface Range {
  start: Date;
  end: Date;
  unit: Unit;
  /** The window just before, of the same length, for the comparison. */
  prevStart: Date;
  prevEnd: Date;
  label: string;
}

export const DEFAULT_RANGE = "30day";

function unitFor(start: Date, end: Date): Unit {
  const days = differenceInCalendarDays(end, start);
  if (days < 1) return "hour";
  if (days <= 92) return "day";
  return "month";
}

/** Resolve one of the date filter's values ("30day", "0month", "range:<ms>:<ms>"…) to dates. */
export function resolveRange(value: string, site: Site, now: Date): Range {
  const today = startOfDay(now);
  let start: Date;
  let end: Date = endOfDay(now);
  let unit: Unit | undefined;
  let label = "";
  const custom = /^range:(\d+):(\d+)$/.exec(value);
  if (custom) {
    start = new Date(Number(custom[1]));
    end = new Date(Number(custom[2]));
    label = isSameDay(start, end)
      ? format(start, "MMM d, yyyy")
      : `${format(start, "MMM d")} to ${format(end, "MMM d, yyyy")}`;
  } else {
    switch (value) {
      case "0day":
        start = today;
        unit = "hour";
        label = "Today";
        break;
      case "24hour":
        start = startOfHour(subHours(now, 23));
        end = new Date(addHours(startOfHour(now), 1).getTime() - 1);
        unit = "hour";
        label = "Last 24 hours";
        break;
      case "0week":
        start = startOfWeek(now);
        label = "This week";
        unit = "day";
        break;
      case "7day":
        start = subDays(today, 6);
        label = "Last 7 days";
        break;
      case "0month":
        start = startOfMonth(now);
        label = "This month";
        unit = "day";
        break;
      case "90day":
        start = subDays(today, 89);
        label = "Last 90 days";
        break;
      case "0year":
        start = startOfYear(now);
        label = "This year";
        unit = "month";
        break;
      case "6month":
        start = startOfMonth(subMonths(now, 5));
        label = "Last 6 months";
        unit = "month";
        break;
      case "12month":
        start = startOfMonth(subMonths(now, 11));
        label = "Last 12 months";
        unit = "month";
        break;
      case "all":
        start = startOfMonth(subDays(today, Math.max(site.ageDays, 1)));
        label = "All time";
        unit = "month";
        break;
      default:
        start = subDays(today, 29);
        label = "Last 30 days";
    }
  }
  const resolvedUnit = unit ?? unitFor(start, end);
  // Previous period: the same span, immediately before. Month ranges step back whole months.
  let prevStart: Date;
  let prevEnd: Date;
  if (resolvedUnit === "month" && !custom) {
    const months =
      (end.getFullYear() - start.getFullYear()) * 12 + end.getMonth() - start.getMonth() + 1;
    prevStart = subMonths(start, months);
    prevEnd = new Date(start.getTime() - 1);
  } else if (value === "0day" || value === "0week" || value === "0month") {
    // "So far" ranges compare with the same stretch of the previous day, week or month.
    const span = differenceInMilliseconds(now, start);
    prevStart =
      value === "0day" ? subDays(start, 1) : value === "0week" ? subDays(start, 7) : subMonths(start, 1);
    prevEnd = new Date(prevStart.getTime() + span);
  } else {
    const span = differenceInMilliseconds(end, start) + 1;
    prevStart = new Date(start.getTime() - span);
    prevEnd = new Date(start.getTime() - 1);
  }
  return { start, end, unit: resolvedUnit, prevStart, prevEnd, label };
}

// ---------------------------------------------------------------------------------------------
// The dashboard's data for a site and range

export interface Point {
  x: string;
  y: number;
  d?: string;
}

export interface Row {
  label: string;
  detail?: string;
  count: number;
  percent: number;
}

export interface Dashboard {
  stats: Totals & { comparison: Totals };
  series: { pageviews: Point[]; sessions: Point[]; previous: Point[] };
  pages: Row[];
  entryPages: Row[];
  exitPages: Row[];
  countries: Row[];
  languages: Row[];
  countryMap: { x: string; y: number }[];
  /** People on the site in the last 5 minutes. */
  live: number;
  empty: boolean;
}

/** Chart buckets: x as the wall-clock time with a "Z", as the chart kit expects. */
const wall = (d: Date) => format(d, "yyyy-MM-dd'T'HH:mm:ss'Z'");

const step = (unit: Unit) =>
  unit === "hour"
    ? (d: Date, n: number) => addHours(d, n)
    : unit === "day"
      ? (d: Date, n: number) => addDays(d, n)
      : (d: Date, n: number) => addMonths(d, n);

const startOf = (unit: Unit) =>
  unit === "hour" ? startOfHour : unit === "day" ? startOfDay : startOfMonth;

function buckets(site: Site, start: Date, end: Date, unit: Unit, now: Date) {
  const next = step(unit);
  const out: { at: Date; t: Totals }[] = [];
  let cursor = startOf(unit)(start);
  while (cursor <= end) {
    const bucketEnd = new Date(next(cursor, 1).getTime() - 1);
    const from = cursor < start ? start : cursor;
    const to = bucketEnd > end ? end : bucketEnd;
    out.push({ at: cursor, t: cursor > now ? zero() : rangeTotals(site, from, to, now) });
    cursor = next(cursor, 1);
  }
  return out;
}

/** Unique visitors over a span are fewer than the sum of each day's (people come back). */
function dedupe(t: Totals, days: number): Totals {
  const f = days <= 1 ? 1 : Math.max(0.55, 1 - 0.07 * Math.log(days + 1) * 1.6);
  return { ...t, visitors: t.visitors * f };
}

function rank<T>(
  items: T[],
  weight: (item: T) => number,
  total: number,
  key: string,
  row: (item: T) => Omit<Row, "count" | "percent">,
): Row[] {
  const weighted = items.map((item, i) => ({
    item,
    w: weight(item) * (0.85 + rand(`${key}:${i}`) * 0.3),
  }));
  const sum = weighted.reduce((a, b) => a + b.w, 0) || 1;
  return weighted
    .map(({ item, w }) => ({ ...row(item), count: Math.round((w / sum) * total), percent: (w / sum) * 100 }))
    .filter((r) => r.count > 0)
    .sort((a, b) => b.count - a.count);
}

export function buildDashboard(site: Site, range: Range, now: Date): Dashboard {
  const days = Math.max(1, differenceInCalendarDays(range.end > now ? now : range.end, range.start) + 1);
  const current = rangeTotals(site, range.start, range.end, now);
  const previous = rangeTotals(site, range.prevStart, range.prevEnd, now);
  const stats = {
    ...dedupe(current, days),
    comparison: dedupe(previous, days),
  };
  const cur = buckets(site, range.start, range.end, range.unit, now);
  const prevStartAligned = range.prevStart;
  const prev = buckets(site, prevStartAligned, range.prevEnd, range.unit, now);
  const round = (n: number) => Math.round(n);
  const series = {
    sessions: cur.filter((b) => b.at <= now).map((b) => ({ x: wall(b.at), y: round(b.t.visitors) })),
    pageviews: cur.filter((b) => b.at <= now).map((b) => ({ x: wall(b.at), y: round(b.t.views) })),
    // Plotted on the current period's buckets; `d` keeps the date it really is for the tooltip.
    previous: cur.map((b, i) => ({
      x: wall(b.at),
      y: round(prev[i]?.t.visitors ?? 0),
      d: prev[i] ? wall(prev[i].at) : undefined,
    })),
  };
  const key = `${site.id}:${format(range.start, "yyyyMMddHH")}:${format(range.end, "yyyyMMddHH")}`;
  const visitors = round(stats.visitors);
  const pageRow = (pg: PageDef) => ({ label: pg.title, detail: pg.path });
  const pages = rank(site.pages, (pg) => pg.weight, visitors * 0.92, `${key}:p`, pageRow);
  const entryPages = rank(site.pages, (pg) => pg.weight * pg.entry, round(stats.visits), `${key}:en`, pageRow);
  const exitPages = rank(site.pages, (pg) => pg.weight * pg.exit, round(stats.visits), `${key}:ex`, pageRow);
  const countriesAll = rank(site.countries, (c) => c[2], visitors, `${key}:c`, (c) => ({
    label: c[1],
    detail: c[0],
  }));
  const languages = rank(site.languages, (l) => l[1], visitors, `${key}:l`, (l) => ({ label: l[0] }));
  const liveBase = site.base ? (site.base / 1440) * 5 * 1.4 : 0;
  return {
    stats,
    series,
    pages,
    entryPages,
    exitPages,
    countries: countriesAll.map(({ detail: _code, ...r }) => r),
    languages,
    countryMap: countriesAll.map((c) => ({ x: c.detail ?? "", y: c.count })),
    live: Math.round(liveBase * (0.8 + rand(`${site.id}:${format(now, "yyyyMMddHHmm")}`) * 0.4)),
    empty: current.visits < 1,
  };
}
