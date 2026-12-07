// SPDX-License-Identifier: MIT
// From Langfuse v4.94.0 (MIT); made standalone by Kesai Teardowns
//
// Demo for the Langfuse column-menu kit. Made-up data.
import { useEffect, useState } from "react";
import { type Column, ColumnMenu } from "@/components/langfuse-column-menu";

const LOCKED = ["Select", "Type", "Name", "Trace Name"];
const INFO = ["Metadata", "Status", "Status Message"];
const COLUMNS: Column[] = [
  "Select",
  "Start Time",
  "Type",
  "Name",
  "Trace Name",
  "Input",
  "Output",
  "Metadata",
  "Metadata keys",
  "Status",
  "Status Message",
  "Latency (S)",
  "Cost ($)",
  "Cost",
  "Available Tools",
  "Tool Calls",
  "Tags",
].map((label) => ({
  id: label,
  label,
  visible: !["Status Message", "Available Tools", "Tool Calls", "Tags"].includes(label),
  locked: LOCKED.includes(label),
  info: INFO.includes(label) ? `About ${label}` : undefined,
  group: label === "Metadata keys" ? "(0/15)" : label === "Cost" ? "(0/3)" : undefined,
}));

const inner = (labels: string[]) => labels.map((label) => ({ id: label, label, visible: false }));
for (const c of COLUMNS) {
  if (c.label === "Metadata keys")
    c.items = inner(["Attributes.Langfuse.Observation.Cost_details"]);
  if (c.label === "Cost")
    c.items = inner(["Input Cost ($)", "Cached Input Cost ($)", "Output Cost ($)"]);
}

export default function LangfuseColumnMenuDemo() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!new URLSearchParams(location.search).has("closed")) setOpen(true);
  }, []);
  const [columns, setColumns] = useState(COLUMNS);
  return (
    <div className="langfuse-ui fixed inset-0 bg-lf-background">
      <div className="absolute top-[136px] right-3 md:right-[94px]">
        <ColumnMenu
          open={open}
          onOpenChange={setOpen}
          columns={columns}
          count="16/37"
          onToggle={(id) =>
            setColumns((c) => c.map((x) => (x.id === id ? { ...x, visible: !x.visible } : x)))
          }
        />
      </div>
    </div>
  );
}
