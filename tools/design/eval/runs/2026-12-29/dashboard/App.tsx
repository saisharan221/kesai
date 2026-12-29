import { format, isSameDay, isSameYear } from "date-fns";
import { Check, Copy, ExternalLink } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { KelplineLogo, SiteMark, ThemeToggle, useTheme } from "@/components/kelpline";
import { DateFilter } from "@/components/umami-date-filter";
import { DateRangeDialog } from "@/components/umami-date-range";
import { formatDuration, formatPercent, type Metric, MetricsBar } from "@/components/umami-metrics-bar";
import { PagesTable } from "@/components/umami-pages-table";
import { PageviewsChart } from "@/components/umami-pageviews-chart";
import { WebsiteSwitcher } from "@/components/umami-website-switcher";
import { WorldMap } from "@/components/umami-world-map";
import {
  buildDashboard,
  type Dashboard,
  DEFAULT_RANGE,
  type Range,
  resolveRange,
  SITES,
  type Site,
} from "@/lib/data";

function readParams() {
  const params = new URLSearchParams(window.location.search);
  const site = SITES.find((s) => s.id === params.get("site")) ?? SITES[0];
  return { siteId: site.id, range: params.get("range") ?? DEFAULT_RANGE };
}

/** "Nov 30 to Dec 29", "Dec 28, 1:00 PM to 1:00 PM"… for the comparison line. */
function spanLabel(start: Date, end: Date, unit: Range["unit"]) {
  if (unit === "hour") {
    return isSameDay(start, end)
      ? `${format(start, "MMM d")}, ${format(start, "p")} to ${format(end, "p")}`
      : `${format(start, "MMM d, p")} to ${format(end, "MMM d, p")}`;
  }
  if (unit === "month") return `${format(start, "MMM yyyy")} to ${format(end, "MMM yyyy")}`;
  const sameYear = isSameYear(start, end);
  return `${format(start, sameYear ? "MMM d" : "MMM d, yyyy")} to ${format(end, "MMM d, yyyy")}`;
}

function metricsFor(d: Dashboard): Metric[] {
  const { stats: s } = d;
  const c = s.comparison;
  const rate = (t: { visits: number; bounces: number }) =>
    t.visits ? (Math.min(t.visits, t.bounces) / t.visits) * 100 : 0;
  const time = (t: { visits: number; totaltime: number }) => (t.visits ? t.totaltime / t.visits : 0);
  const r = Math.round;
  // With no visits a rate or an average doesn't exist: show a dash, not 0% or 0s.
  if (d.empty) {
    const dash = () => "–";
    return [
      { label: "Visitors", value: 0 },
      { label: "Visits", value: 0 },
      { label: "Page views", value: 0 },
      { label: "Bounce rate", value: 0, format: dash },
      { label: "Visit length", value: 0, format: dash },
    ];
  }
  return [
    { label: "Visitors", value: r(s.visitors), change: r(s.visitors) - r(c.visitors) },
    { label: "Visits", value: r(s.visits), change: r(s.visits) - r(c.visits) },
    { label: "Page views", value: r(s.views), change: r(s.views) - r(c.views) },
    {
      label: "Bounce rate",
      value: rate(s),
      change: rate(s) - rate(c),
      format: formatPercent,
      reverseColors: true,
    },
    {
      label: "Visit length",
      value: time(s),
      change: time(s) - time(c),
      format: formatDuration,
    },
  ];
}

const UNIT_WORD = { hour: "hour", day: "day", month: "month" } as const;
const SUMMARY_LABEL = "Traffic summary, with each change from the previous period";

export default function App() {
  const { theme, toggle } = useTheme();
  const [{ siteId, range: rangeValue }, setSelection] = useState(readParams);
  const [now] = useState(() => new Date());
  const [picking, setPicking] = useState(false);

  const site = SITES.find((s) => s.id === siteId) ?? SITES[0];
  const range = useMemo(() => resolveRange(rangeValue, site, now), [rangeValue, site, now]);
  const key = `${site.id}|${rangeValue}`;

  // Keep the selection in the URL, so a reload or a shared link opens the same view.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    params.set("site", siteId);
    params.set("range", rangeValue);
    window.history.replaceState(null, "", `?${params.toString()}`);
  }, [siteId, rangeValue]);

  // Stands in for the stats request. While it runs, the last view stays on screen, dimmed.
  const [loaded, setLoaded] = useState<{ key: string; data: Dashboard; range: Range } | null>(
    null,
  );
  useEffect(() => {
    const t = setTimeout(
      () => setLoaded({ key, data: buildDashboard(site, range, now), range }),
      loaded ? 240 : 450,
    );
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, range]);

  const pending = !loaded || loaded.key !== key;
  const data = loaded?.data;
  const shownRange = loaded?.range ?? range;

  const websites = SITES.map((s) => ({
    id: s.id,
    name: s.name,
    detail: s.domain,
    mark: <SiteMark name={s.name} hue={s.hue} />,
  }));

  return (
    <div className="min-h-dvh">
      <header className="border-b bg-card">
        <div className="mx-auto flex h-14 max-w-[1280px] items-center justify-between px-4 md:px-6">
          <KelplineLogo />
          <ThemeToggle theme={theme} onToggle={toggle} />
        </div>
      </header>

      <main
        aria-busy={pending}
        className="mx-auto flex max-w-[1280px] flex-col gap-4 px-4 pt-5 pb-12 tabular-nums md:gap-5 md:px-6 md:pt-7"
      >
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <h1 className="-ml-2 min-w-0">
            <WebsiteSwitcher
              theme="host"
              websites={websites}
              websiteId={site.id}
              onChange={(id) => setSelection((s) => ({ ...s, siteId: id }))}
              className="h-auto max-w-full py-1.5 pl-2"
              triggerContent={<SiteTitle site={site} />}
            />
          </h1>
          <div className="flex flex-col gap-1 md:items-end">
            <DateFilter
              theme="host"
              value={rangeValue}
              onChange={(value) => setSelection((s) => ({ ...s, range: value }))}
              onCustomRange={() => setPicking(true)}
              className="w-full md:w-56"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-sm text-muted-foreground">
          <p>
            {shownRange.label === "Today" || shownRange.label.startsWith("Last 24")
              ? shownRange.label
              : spanLabel(shownRange.start, shownRange.end > now ? now : shownRange.end, shownRange.unit)}
            , compared with {spanLabel(shownRange.prevStart, shownRange.prevEnd, shownRange.unit)}
          </p>
          {data && !data.empty && (
            <p className="flex items-center gap-2">
              <span aria-hidden="true" className="size-2 rounded-full bg-positive" />
              <span>
                <span className="font-medium text-foreground">{data.live}</span> reading now
              </span>
            </p>
          )}
        </div>

        <div
          className={
            pending && data ? "opacity-55 transition-opacity duration-150" : "transition-opacity"
          }
        >
          {!data ? (
            <MetricsBar isLoading theme="host" label={SUMMARY_LABEL} />
          ) : (
            <MetricsBar
              theme="host"
              label={SUMMARY_LABEL}
              metrics={metricsFor(data)}
              showChange={!data.empty}
            />
          )}
        </div>

        <div
          className={
            pending && data ? "opacity-55 transition-opacity duration-150" : "transition-opacity"
          }
        >
          {data?.empty ? (
            <EmptyTraffic site={site} />
          ) : (
            <PageviewsChart
              theme="host"
              unit={shownRange.unit}
              minDate={shownRange.start}
              maxDate={shownRange.end}
              data={data?.series ?? { pageviews: [], sessions: [], previous: [] }}
              labels={{ previous: "Visitors, previous period" }}
              heading={
                <div className="flex flex-col gap-0.5">
                  <h2 className="text-lg font-semibold tracking-tight">Traffic</h2>
                  <p className="text-sm text-muted-foreground">
                    Visitors and page views per {UNIT_WORD[shownRange.unit]}
                  </p>
                </div>
              }
            />
          )}
        </div>

        <div
          className={`grid gap-4 md:gap-5 lg:grid-cols-2 ${
            pending && data ? "opacity-55 transition-opacity duration-150" : "transition-opacity"
          }`}
        >
          <PagesTable
            theme="host"
            title="Top pages"
            description="Which docs people read"
            metric="Visitors"
            tabs={[
              {
                id: "pages",
                label: "Pages",
                title: "Page",
                rows: data?.pages.slice(0, 12),
                isLoading: !data,
              },
              {
                id: "entry",
                label: "Entry pages",
                title: "First page of the visit",
                rows: data?.entryPages.slice(0, 12),
                isLoading: !data,
              },
              {
                id: "exit",
                label: "Exit pages",
                title: "Last page of the visit",
                rows: data?.exitPages.slice(0, 12),
                isLoading: !data,
              },
            ]}
          />
          <PagesTable
            theme="host"
            title="Countries"
            description="Where visitors read from"
            metric="Visitors"
            tabs={[
              {
                id: "countries",
                label: "Countries",
                title: "Country",
                rows: data?.countries.slice(0, 8),
                isLoading: !data,
              },
              {
                id: "languages",
                label: "Languages",
                title: "Browser language",
                rows: data?.languages.slice(0, 8),
                isLoading: !data,
              },
            ]}
          >
            <WorldMap bare theme="host" data={data?.countryMap ?? []} />
          </PagesTable>
        </div>
      </main>

      <DateRangeDialog
        theme="host"
        open={picking}
        onOpenChange={setPicking}
        startDate={range.start}
        endDate={range.end > now ? now : range.end}
        maxDate={now}
        onChange={(_r, value) => setSelection((s) => ({ ...s, range: value }))}
      />
    </div>
  );
}

function SiteTitle({ site }: { site: Site }) {
  return (
    <span className="flex min-w-0 items-center gap-3">
      <SiteMark name={site.name} hue={site.hue} size="lg" />
      <span className="flex min-w-0 flex-col items-start">
        <span className="max-w-full truncate text-2xl/8 font-semibold tracking-tight">
          {site.name}
        </span>
        <span className="max-w-full truncate text-sm font-normal text-muted-foreground">
          {site.domain}
        </span>
      </span>
    </span>
  );
}

const snippet = (site: Site) =>
  `<script defer src="https://cdn.kelpline.dev/k.js" data-site="${site.domain}"></script>`;

/** A site with no visits yet: the one thing to do is install the script. */
function EmptyTraffic({ site }: { site: Site }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(snippet(site));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };
  return (
    <section
      aria-labelledby="empty-title"
      className="flex min-h-[360px] flex-col justify-center gap-5 rounded-xl border bg-card px-5 py-8 md:px-10"
    >
      <div className="flex max-w-[60ch] flex-col gap-1.5">
        <h2 id="empty-title" className="text-lg font-semibold tracking-tight">
          No visits recorded yet
        </h2>
        <p className="text-sm text-muted-foreground">
          Add this script to the <code className="font-mono text-foreground">&lt;head&gt;</code> of
          every page on {site.domain}. Visits show up here within a minute of the first one.
        </p>
      </div>
      <div className="flex max-w-3xl flex-col gap-3 sm:flex-row sm:items-stretch">
        <pre className="min-w-0 flex-1 overflow-x-auto rounded-md border bg-muted px-3 py-2.5 font-mono text-[13px]/5">
          <code>{snippet(site)}</code>
        </pre>
        <button
          type="button"
          onClick={copy}
          className="inline-flex h-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground outline-none transition-opacity hover:opacity-90 focus-visible:ring-[3px] focus-visible:ring-ring/50 sm:h-auto"
        >
          {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
          {copied ? "Copied" : "Copy script"}
        </button>
      </div>
      <a
        href={`https://${site.domain}`}
        target="_blank"
        rel="noreferrer"
        className="inline-flex w-fit items-center gap-1.5 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
      >
        Open {site.domain}
        <ExternalLink className="size-3.5" />
      </a>
    </section>
  );
}
