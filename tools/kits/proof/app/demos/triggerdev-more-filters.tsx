// SPDX-License-Identifier: Apache-2.0
// From Trigger.dev v4.9.3 (Apache-2.0); made standalone by Kesai Teardowns
//
// Demo for the Trigger.dev more-filters kit, open on load (?closed: not).
import { useEffect, useState } from "react";
import { MoreFilters } from "@/components/triggerdev-more-filters";

export default function TriggerdevMoreFiltersDemo() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!new URLSearchParams(location.search).has("closed")) setOpen(true);
  }, []);
  return (
    <div className="fixed inset-0 bg-[#15171a] pt-16 pl-[33px] md:pt-[48px] md:pl-[793px]">
      <MoreFilters open={open} onOpenChange={setOpen} />
    </div>
  );
}
