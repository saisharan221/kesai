// A website's overview in Umami: its metrics bar, chart, pages table, map, website switcher and
// date filter, on made-up numbers. The sidebar and headings are plain page around them.
import {
  AlignEndHorizontal,
  Clock,
  Eye,
  Filter,
  Flame,
  Gauge,
  Goal,
  Magnet,
  PencilLine,
  Route,
  Tag,
  User,
  Video,
  Zap,
} from "lucide-react";
import { useMemo, useState } from "react";
import { DateFilter } from "@/components/umami-date-filter";
import { MetricsBar, websiteMetrics } from "@/components/umami-metrics-bar";
import { PagesTable } from "@/components/umami-pages-table";
import { PageviewsChart } from "@/components/umami-pageviews-chart";
import { WebsiteSwitcher } from "@/components/umami-website-switcher";
import { WorldMap } from "@/components/umami-world-map";
import { trafficFor } from "./analytics-data";
import { Take } from "./take";

const SITES = [
  { id: "tidepool", name: "Tidepool Docs", size: 1 },
  { id: "brightmoor", name: "Brightmoor Shop", size: 2.6 },
  { id: "fernway", name: "Fernway Journal", size: 0.42 },
];

const NAV = [
  {
    title: "Traffic",
    items: [
      { label: "Overview", icon: Eye, current: true },
      { label: "Events", icon: Zap },
      { label: "Sessions", icon: User },
      { label: "Compare", icon: AlignEndHorizontal },
    ],
  },
  {
    title: "Behavior",
    items: [
      { label: "Goals", icon: Goal },
      { label: "Funnels", icon: Filter },
      { label: "Journeys", icon: Route },
      { label: "Retention", icon: Magnet },
      { label: "Replays", icon: Video },
      { label: "Heatmaps", icon: Flame },
    ],
  },
  {
    title: "Growth",
    items: [
      { label: "UTM", icon: Tag },
      { label: "Performance", icon: Gauge },
      { label: "Realtime", icon: Clock },
    ],
  },
];

/** A fortnight, for the filter's own "Custom range". */
const FORTNIGHT = `range:${new Date(2026, 10, 19).getTime()}:${new Date(2026, 11, 2, 23, 59).getTime()}`;

export default function AnalyticsScene() {
  const [site, setSite] = useState("tidepool");
  const [range, setRange] = useState("30day");
  const size = SITES.find((s) => s.id === site)?.size ?? 1;
  const traffic = useMemo(() => trafficFor(size, range), [size, range]);
  const name = SITES.find((s) => s.id === site)?.name ?? "";
  return (
    <div className="flex min-h-full bg-[#fafafa] font-[Inter_Variable] text-sm text-[#171717] antialiased dark:bg-[#1a1a1a] dark:text-[#ededed]">
      <aside className="hidden w-[196px] shrink-0 p-2 pr-0 md:block">
        <div className="h-full rounded-lg border border-[#e5e5e5] bg-white px-2 py-5 dark:border-[#303030] dark:bg-[#212121]">
          <p className="flex items-center gap-2 px-2.5 font-bold">
            <span
              aria-hidden
              className="grid size-5 place-items-center rounded bg-[#171717] text-[11px] text-white dark:bg-white dark:text-[#171717]"
            >
              K
            </span>
            Kelpline
          </p>
          {NAV.map((group) => (
            <div key={group.title} className="mt-6">
              <p className="px-2.5 pb-1.5 font-semibold text-[13px]">{group.title}</p>
              {group.items.map(({ label, icon: Icon, ...item }) => (
                <span
                  key={label}
                  className={`flex h-9 items-center gap-2.5 rounded-md px-2.5 ${"current" in item ? "bg-[#f5f5f5] font-semibold dark:bg-[#2c2c2c]" : ""}`}
                >
                  <Icon aria-hidden className="size-4" strokeWidth={1.75} />
                  {label}
                </span>
              ))}
            </div>
          ))}
        </div>
      </aside>
      <div className="min-w-0 flex-1 px-3 pb-10 md:px-6">
        <div className="flex h-13 items-center">
          <Take part="umami/website-switcher" className="-ml-2">
            <WebsiteSwitcher websites={SITES} websiteId={site} onChange={setSite} />
          </Take>
        </div>
        <div className="flex items-end justify-between gap-3 pt-2 pb-4">
          <h1 className="font-bold text-[26px] leading-8 tracking-tight">{name}</h1>
          <div className="flex items-center gap-2">
            <span className="hidden h-10 items-center gap-2 rounded-md px-3 font-medium lg:flex">
              <PencilLine aria-hidden className="size-4" strokeWidth={1.75} />
              Edit
            </span>
            <Take part="umami/date-filter">
              <DateFilter
                value={range}
                onChange={setRange}
                onCustomRange={() => setRange(FORTNIGHT)}
              />
            </Take>
          </div>
        </div>
        <div className="grid gap-3">
          <Take part="umami/metrics-bar">
            <MetricsBar metrics={websiteMetrics(traffic.stats)} />
          </Take>
          <Take part="umami/pageviews-chart">
            <PageviewsChart
              unit={traffic.range.unit}
              minDate={traffic.range.start}
              maxDate={traffic.range.end}
              data={traffic.data}
              onBarClick={() => {}}
              onNotes={() => {}}
            />
          </Take>
          <div className="grid gap-3 lg:grid-cols-2">
            <Take part="umami/pages-table">
              <PagesTable
                tabs={[
                  { id: "path", label: "Path", title: "Path", rows: traffic.paths },
                  { id: "entry", label: "Entry page", title: "Path", rows: traffic.entries },
                ]}
              />
            </Take>
            <Take part="umami/world-map">
              <WorldMap data={traffic.countries} />
            </Take>
          </div>
        </div>
      </div>
    </div>
  );
}
