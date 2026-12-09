// SPDX-License-Identifier: MIT
// From Umami v3.5.1 (MIT); made standalone by Kesai Teardowns
//
// Demo for the Umami date filter kit: the select where Umami's overview puts it (its right edge
// 24px in from the right and 173px down on a wide screen; 128px in and 317px down on a phone), so
// the list opens where Umami's does, Last 24 hours current. Custom range opens the umami/date-range
// kit's dialog, as Umami opens its own. The list is open on load (?closed: not); ?host uses
// theme="host".
import { useRef, useState } from "react";
import { DateFilter } from "@/components/umami-date-filter";
import { DateRangeDialog } from "@/components/umami-date-range";

export default function UmamiDateFilterDemo() {
  const params = new URLSearchParams(location.search);
  const theme = params.has("host") ? "host" : "umami";
  const [value, setValue] = useState("24hour");
  const [picking, setPicking] = useState(false);
  const trigger = useRef<HTMLDivElement>(null);
  const now = new Date();
  return (
    <div className="fixed inset-0 bg-[#fafafa] dark:bg-[#262626]">
      <div
        ref={trigger}
        className="absolute top-[317px] left-[128px] lg:top-[173px] lg:right-6 lg:left-auto"
      >
        <DateFilter
          theme={theme}
          value={value}
          onChange={setValue}
          onCustomRange={() => setPicking(true)}
          defaultOpen={!params.has("closed")}
        />
      </div>
      <DateRangeDialog
        theme={theme}
        open={picking}
        onOpenChange={setPicking}
        startDate={new Date(now.getFullYear(), now.getMonth(), now.getDate() - 6)}
        endDate={now}
        onChange={(_, next) => {
          setValue(next);
          setPicking(false);
        }}
      />
    </div>
  );
}
