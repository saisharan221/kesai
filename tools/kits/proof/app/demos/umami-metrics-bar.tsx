// SPDX-License-Identifier: MIT
// From Umami v3.5.1 (MIT); made standalone by Kesai Teardowns
//
// Demo for the Umami metrics bar kit: the bar where Umami's overview puts it (280px in and 221px
// down on a wide screen, 1136px wide; 12px in and 365px down on a phone), with the capture's
// Tidepool Docs stats for the last 24 hours. With data-kesai-hold on <html>, ?hold or
// ?state=loading the stats never arrive, so the loading state stays.
import { useEffect, useState } from "react";
import { MetricsBar, type WebsiteStats, websiteMetrics } from "@/components/umami-metrics-bar";

const STATS: WebsiteStats = {
  visitors: 58,
  visits: 58,
  pageviews: 95,
  bounces: 29,
  totaltime: 2813,
  comparison: { visitors: 67, visits: 67, pageviews: 123, bounces: 27, totaltime: 4529 },
};

export default function UmamiMetricsBarDemo() {
  const params = new URLSearchParams(location.search);
  const theme = params.has("host") ? "host" : "umami";
  const [stats, setStats] = useState<WebsiteStats | null>(null);
  useEffect(() => {
    const held = () =>
      params.has("hold") ||
      params.get("state") === "loading" ||
      document.documentElement.hasAttribute("data-kesai-hold");
    if (!held()) setStats(STATS);
  }, [params]);
  return (
    <div className="fixed inset-0 overflow-auto bg-[#fafafa] dark:bg-[#262626]">
      <div className="px-3 pt-[365px] pb-8 md:pt-[221px] md:pr-0 md:pl-[280px]">
        <MetricsBar
          theme={theme}
          isLoading={!stats}
          metrics={stats ? websiteMetrics(stats) : []}
          className="md:w-[1136px]"
        />
      </div>
    </div>
  );
}
