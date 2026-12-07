// SPDX-License-Identifier: MIT
// From Infisical v0.167.23 (MIT); made standalone by Kesai Teardowns
//
// Demo for the Infisical environment picker kit, open on load (?closed: not).
import { useEffect, useState } from "react";
import { EnvironmentSelect } from "@/components/infisical-environment-select";

const ENVIRONMENTS = [
  { id: "dev", name: "Development" },
  { id: "staging", name: "Staging" },
  { id: "prod", name: "Production" },
];

export default function InfisicalEnvironmentSelectDemo() {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState(["dev"]);
  useEffect(() => {
    if (!new URLSearchParams(location.search).has("closed")) setOpen(true);
  }, []);
  return (
    <div className="infisical-ui fixed inset-0 bg-[#f5f5f5] pt-[257px] pl-[33px] md:pl-[317px] dark:bg-[#1a1a1d]">
      <EnvironmentSelect
        open={open}
        onOpenChange={setOpen}
        environments={ENVIRONMENTS}
        value={value}
        onChange={setValue}
      />
    </div>
  );
}
