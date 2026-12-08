// SPDX-License-Identifier: MIT
// From Novu v3.21.0 (MIT); made standalone by Kesai Teardowns
//
// Demo for the Novu environment switcher kit, on made-up data.
import { useEffect, useState } from "react";
import { RiTranslate2 } from "react-icons/ri";
import { type Environment, EnvironmentSwitcher } from "@/components/novu-environment-switcher";

const ENVIRONMENTS: Environment[] = [
  { id: "dev", name: "Development", color: "#ff8547" },
  { id: "prod", name: "Production", color: "#7e52f4", live: true },
];

export default function Demo() {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("dev");
  useEffect(() => {
    if (!new URLSearchParams(location.search).has("closed")) setOpen(true);
  }, []);
  return (
    <div className="novu-ui fixed inset-0 bg-[#fbfbfb] pt-[58px] pl-3">
      <span
        aria-hidden
        className="absolute top-[202px] left-5 flex items-center gap-2 font-medium text-[#525866] text-sm"
      >
        <RiTranslate2 className="size-4" />
        Translations
      </span>
      <div className="w-[251px]">
        <EnvironmentSwitcher
          environments={ENVIRONMENTS}
          value={value}
          onValueChange={setValue}
          open={open}
          onOpenChange={setOpen}
        />
      </div>
    </div>
  );
}
