// SPDX-License-Identifier: MIT
// From Umami v3.5.1 (MIT); made standalone by Kesai Teardowns
//
// Demo for the Umami filter bar kit: the bar where Umami's overview puts it with filters applied
// (280px in and 221px down on a wide screen, 1136px wide; 12px in and 365px down on a phone),
// with the capture's two filters on Tidepool Docs. Removing a chip or clearing all drops them, as
// Umami's URL update does; Save segment only reports itself (Umami opens its segment dialog).
import { useState } from "react";
import { type AppliedFilter, FilterBar } from "@/components/umami-filter-bar";

const FILTERS: AppliedFilter[] = [
  { name: "path", label: "Path", operator: "Is", value: "/guides/sync" },
  { name: "country", label: "Country", operator: "Is", value: "France" },
];

export default function UmamiFilterBarDemo() {
  const params = new URLSearchParams(location.search);
  const theme = params.has("host") ? "host" : "umami";
  const [filters, setFilters] = useState(FILTERS);
  return (
    <div className="fixed inset-0 overflow-auto bg-[#fafafa] dark:bg-[#262626]">
      <div className="px-3 pt-[365px] pb-8 md:pt-[221px] md:pr-0 md:pl-[280px]">
        <FilterBar
          theme={theme}
          filters={filters}
          onRemove={(name) => setFilters((f) => f.filter((x) => x.name !== name))}
          onClearAll={() => setFilters([])}
          onSaveSegment={() => {}}
          className="md:w-[1136px]"
        />
      </div>
    </div>
  );
}
