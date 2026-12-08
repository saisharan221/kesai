// SPDX-License-Identifier: Apache-2.0
// From Trigger.dev v4.9.3 (Apache-2.0); made standalone by Kesai Teardowns
//
// Demo for the Trigger.dev project-switcher kit, open on load (?closed: not).
import { useEffect, useState } from "react";
import { ProjectSwitcher } from "@/components/triggerdev-project-switcher";

export default function TriggerdevProjectSwitcherDemo() {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("lumen");
  useEffect(() => {
    if (!new URLSearchParams(location.search).has("closed")) setOpen(true);
  }, []);
  return (
    <div className="fixed inset-0 bg-[#15171a] pt-24 pl-[33px] md:pt-[67px] md:pl-[10px]">
      {/* Framed on the page: the trigger is menu-width, not the demo's whole width. */}
      <div className="in-data-kesai-embed:w-56">
        <ProjectSwitcher
          open={open}
          onOpenChange={setOpen}
          projects={[
            { id: "harbor", name: "harbor-billing" },
            { id: "lumen", name: "lumen-api" },
          ]}
          value={value}
          onChange={setValue}
        />
      </div>
    </div>
  );
}
