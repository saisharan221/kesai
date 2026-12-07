// SPDX-License-Identifier: MIT
// From Medusa v2.23.2 (MIT); made standalone by Kesai Teardowns
//
// Demo for the Medusa filter menu kit: the fictional Halden & Moss store's products list header,
// with Add filter open on load (?closed: not). Choosing a field adds it as a chip beside the
// button (a demo: nothing is filtered). The page uses Medusa's colours as plain values (the kit
// brings only the tokens its own classes use).
import { useEffect, useState } from "react";
import { FilterMenu, type FilterOption } from "@/components/medusa-filter-menu";

const FILTERS: FilterOption[] = [
  { key: "type_id", label: "Type" },
  { key: "tag_id", label: "Tag" },
  { key: "sales_channel_id", label: "Sales Channel" },
  { key: "status", label: "Status" },
  { key: "created_at", label: "Created" },
  { key: "updated_at", label: "Updated" },
];

export default function MedusaFilterMenuDemo() {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<FilterOption[]>([]);
  useEffect(() => {
    if (!new URLSearchParams(location.search).has("closed")) setOpen(true);
  }, []);
  return (
    <div className="fixed inset-0 bg-[#fafafa] p-2 font-sans text-[13px] text-[#18181b] dark:bg-[#18181b] dark:text-[#f4f4f5]">
      <div className="ml-[222px] rounded-lg border border-[#e4e4e7] bg-white dark:border-white/10 dark:bg-[#212124]">
        <h1 className="border-[#e4e4e7] border-b px-6 py-4 text-lg font-medium dark:border-white/10">
          Products
        </h1>
        <div className="flex min-h-[600px] items-start gap-2 px-6 py-4">
          {active.map((f) => (
            <span
              key={f.key}
              className="rounded-md border border-[#e4e4e7] px-2 py-1 dark:border-white/10"
            >
              {f.label}
            </span>
          ))}
          <FilterMenu
            open={open}
            onOpenChange={setOpen}
            filters={FILTERS.filter((f) => !active.some((a) => a.key === f.key))}
            onSelect={(f) => setActive((a) => [...a, f])}
          />
        </div>
      </div>
    </div>
  );
}
