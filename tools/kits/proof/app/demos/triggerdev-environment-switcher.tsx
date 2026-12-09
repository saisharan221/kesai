// SPDX-License-Identifier: Apache-2.0
// From Trigger.dev v4.9.3 (Apache-2.0); made standalone by Kesai Teardowns
//
// Demo for the Trigger.dev environment-switcher kit, open on load (?closed: not).
import { useEffect, useState } from "react";
import { EnvironmentSwitcher } from "@/components/triggerdev-environment-switcher";

export default function TriggerdevEnvironmentSwitcherDemo() {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("prod");
  useEffect(() => {
    if (!new URLSearchParams(location.search).has("closed")) setOpen(true);
  }, []);
  return (
    <div className="fixed inset-0 bg-[#15171a] pt-24 pl-[33px] md:pt-[103px] md:pl-[10px]">
      {/* Framed on the page: the trigger is menu-width, not the demo's whole width. */}
      <div className="in-data-kesai-embed:w-56">
        <EnvironmentSwitcher open={open} onOpenChange={setOpen} value={value} onChange={setValue} />
      </div>
    </div>
  );
}
