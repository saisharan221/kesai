// SPDX-License-Identifier: MIT
// From Langfuse v4.94.0 (MIT); made standalone by Kesai Teardowns
//
// Demo for the Langfuse project-switcher kit. Made-up data.
import { useEffect, useState } from "react";
import { ProjectSwitcher } from "@/components/langfuse-project-switcher";

const PROJECTS = [
  { id: "bookings", name: "Booking Desk" },
  { id: "concierge", name: "Guest Concierge" },
];

export default function LangfuseProjectSwitcherDemo() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!new URLSearchParams(location.search).has("closed")) setOpen(true);
  }, []);
  const [value, setValue] = useState("concierge");
  return (
    <div className="langfuse-ui fixed inset-0 bg-lf-background">
      <div className="absolute top-[11px] left-3 md:left-[236px]">
        <ProjectSwitcher
          open={open}
          onOpenChange={setOpen}
          projects={PROJECTS}
          value={value}
          onSelect={setValue}
        />
      </div>
    </div>
  );
}
