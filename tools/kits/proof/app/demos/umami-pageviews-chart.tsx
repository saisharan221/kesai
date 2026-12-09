// SPDX-License-Identifier: MIT
// From Umami v3.5.1 (MIT); made standalone by Kesai Teardowns
//
// Demo for the Umami pageviews chart kit: the chart panel where Umami's overview puts it (280px
// in and 371px down on a wide screen, 1136px wide; 12px in and 322px down on a phone), with the
// capture's Tidepool Docs visitors and views by hour for the 25 hours from 8 AM on 6 December.
import { PageviewsChart, type PageviewsPoint } from "@/components/umami-pageviews-chart";

const at = (h: number, y: number): PageviewsPoint => ({
  x: `2026-12-06T${String(h).padStart(2, "0")}:00:00Z`,
  y,
});
const VIEWS = [5, 5, 12, 10, 5, 8, 5, 3, 6, 4, 5, 7, 1, 2];
const VISITORS = [3, 3, 5, 5, 4, 5, 4, 3, 3, 4, 3, 3, 1, 2];
const DATA = {
  pageviews: VIEWS.map((y, i) => at(8 + i, y)),
  sessions: VISITORS.map((y, i) => at(8 + i, y)),
};
const MIN = new Date(2026, 11, 6, 8);
const MAX = new Date(2026, 11, 7, 8, 59, 59, 999);

export default function UmamiPageviewsChartDemo() {
  const params = new URLSearchParams(location.search);
  const theme = params.has("host") ? "host" : "umami";
  return (
    <div className="fixed inset-0 overflow-auto bg-[#fafafa] dark:bg-[#262626]">
      <div className="px-3 pt-[322px] pb-8 md:pt-[371px] md:pr-0 md:pl-[280px]">
        <PageviewsChart
          theme={theme}
          unit="hour"
          minDate={MIN}
          maxDate={MAX}
          data={DATA}
          onBarClick={() => {}}
          onNotes={() => {}}
          className="md:w-[1136px]"
        />
      </div>
    </div>
  );
}
