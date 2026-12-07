// SPDX-License-Identifier: MIT
// From Novu v3.21.0 (MIT); made standalone by Kesai Teardowns
//
// Demo for the Novu add step menu kit, on made-up data.
import { useEffect, useState } from "react";
import { AddStepMenu } from "@/components/novu-add-step-menu";

export default function Demo() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!new URLSearchParams(location.search).has("closed")) setOpen(true);
  }, []);
  return (
    <div className="novu-ui fixed inset-0 bg-[#fbfbfb]">
      <div className="absolute top-[677px] left-[540px] max-md:left-4">
        <AddStepMenu onAdd={() => {}} open={open} onOpenChange={setOpen} />
      </div>
    </div>
  );
}
