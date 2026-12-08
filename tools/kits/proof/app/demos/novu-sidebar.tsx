// SPDX-License-Identifier: MIT
// From Novu v3.21.0 (MIT); made standalone by Kesai Teardowns
//
// Demo for the Novu sidebar kit, on made-up data.
import { useState } from "react";
import { Sidebar } from "@/components/novu-sidebar";

export default function Demo() {
  const [current, setCurrent] = useState("#workflows");
  return (
    <div className="novu-ui fixed inset-0 bg-white">
      <div className="h-[900px] w-[275px]">
        <Sidebar
          organization="Larkspur Freight"
          environment="Development"
          current={current}
          onNavigate={setCurrent}
        />
      </div>
    </div>
  );
}
