// SPDX-License-Identifier: Apache-2.0
// From Trigger.dev v4.9.3 (Apache-2.0); made standalone by Kesai Teardowns
//
// Demo for the Trigger.dev side-menu kit, with made-up data.
import { useState } from "react";
import { SideMenu } from "@/components/triggerdev-side-menu";

export default function TriggerdevSideMenuDemo() {
  const [active, setActive] = useState("Runs");
  return (
    <div className="fixed inset-0 bg-[#15171a]">
      <div className="h-[900px] max-h-full">
        <SideMenu
          organisation="Tidepool Labs"
          project="lumen-api"
          active={active}
          onNavigate={(l) => setActive(l.label)}
        />
      </div>
    </div>
  );
}
