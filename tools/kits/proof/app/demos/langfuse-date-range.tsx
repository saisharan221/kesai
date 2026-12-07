// SPDX-License-Identifier: MIT
// From Langfuse v4.94.0 (MIT); made standalone by Kesai Teardowns
//
// Demo for the Langfuse date-range kit. Made-up data.
import { useEffect, useState } from "react";
import { DateRange } from "@/components/langfuse-date-range";

export default function LangfuseDateRangeDemo() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!new URLSearchParams(location.search).has("closed")) setOpen(true);
  }, []);
  const [value, setValue] = useState("1d");
  return (
    <div className="langfuse-ui fixed inset-0 bg-lf-background">
      <div className="absolute top-1.5 right-0">
        <DateRange open={open} onOpenChange={setOpen} value={value} onSelect={setValue} />
      </div>
    </div>
  );
}
