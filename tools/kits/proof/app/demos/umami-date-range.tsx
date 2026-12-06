// SPDX-License-Identifier: MIT
// From Umami v3.5.1 (MIT); made standalone by Kesai Teardowns
//
// Demo for the Umami date range kit: the trigger on an empty page, as a fresh install gets it.
// The dialog is open on load (?closed: not); ?host uses theme="host". The range is fixed so shots are stable.
import { useState } from "react";
import { type DateRange, DateRangeDialog, DateRangePicker } from "@/components/umami-date-range";

const START = new Date(2026, 11, 5);
const END = new Date(2026, 11, 6, 23, 59, 59);

export default function UmamiDateRangeDemo() {
  const params = new URLSearchParams(location.search);
  const theme = params.has("host") ? "host" : "umami";
  const [range, setRange] = useState<DateRange>({ startDate: START, endDate: END });
  const [open, setOpen] = useState(!params.has("closed"));
  return (
    <div className="fixed inset-0 bg-white p-6 dark:bg-[#171717]">
      <div className="flex justify-end">
        <DateRangePicker
          theme={theme}
          startDate={range.startDate}
          endDate={range.endDate}
          maxDate={new Date(2027, 5, 30)}
          onChange={setRange}
        />
      </div>
      <DateRangeDialog
        theme={theme}
        open={open}
        onOpenChange={setOpen}
        startDate={range.startDate}
        endDate={range.endDate}
        maxDate={new Date(2027, 5, 30)}
        onChange={setRange}
      />
    </div>
  );
}
