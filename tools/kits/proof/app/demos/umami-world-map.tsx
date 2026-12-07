// SPDX-License-Identifier: MIT
// From Umami v3.5.1 (MIT); made standalone by Kesai Teardowns
//
// Demo for the Umami world map kit: the map card where Umami's overview puts it (280px in and
// 1044px down on a wide screen, 753px wide and as tall as its row, 632px; 12px in and 314px down
// on a phone), with the capture's Tidepool Docs visitors by country for the last 24 hours.
import { type CountryMetric, WorldMap } from "@/components/umami-world-map";

const DATA: CountryMetric[] = [
  { x: "FR", y: 8 },
  { x: "IN", y: 8 },
  { x: "GB", y: 8 },
  { x: "SE", y: 7 },
  { x: "JP", y: 6 },
  { x: "NL", y: 6 },
  { x: "DE", y: 5 },
  { x: "CA", y: 5 },
  { x: "US", y: 3 },
  { x: "BR", y: 2 },
];

export default function UmamiWorldMapDemo() {
  const params = new URLSearchParams(location.search);
  const theme = params.has("host") ? "host" : "umami";
  return (
    <div className="fixed inset-0 overflow-auto bg-[#fafafa] dark:bg-[#262626]">
      <div className="px-3 pt-[314px] pb-8 md:pt-[1044px] md:pr-0 md:pl-[280px]">
        <WorldMap theme={theme} data={DATA} className="md:h-[632px] md:w-[753.33px]" />
      </div>
    </div>
  );
}
