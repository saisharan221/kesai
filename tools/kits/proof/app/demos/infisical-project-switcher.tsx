// SPDX-License-Identifier: MIT
// From Infisical v0.167.23 (MIT); made standalone by Kesai Teardowns
//
// Demo for the Infisical project switcher kit, open on load (?closed: not). Made-up projects.
import { useEffect, useState } from "react";
import { ProjectSwitcher } from "@/components/infisical-project-switcher";

const PROJECTS = [
  { id: "api", name: "Lantern API", description: "Booking service behind the Lantern apps" },
  { id: "web", name: "Lantern Web", description: "Customer site and operator console" },
  { id: "jobs", name: "Tidepool Jobs", description: "Nightly imports and report runs" },
];

export default function InfisicalProjectSwitcherDemo() {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("api");
  const [favorites, setFavorites] = useState<string[]>([]);
  useEffect(() => {
    if (!new URLSearchParams(location.search).has("closed")) setOpen(true);
  }, []);
  return (
    <div className="infisical-ui fixed inset-0 bg-[#f5f5f5] pt-2 pl-[3px] md:pl-[560px] dark:bg-[#1a1a1d]">
      <ProjectSwitcher
        open={open}
        onOpenChange={setOpen}
        projects={PROJECTS.map((p) => ({ ...p, favorite: favorites.includes(p.id) }))}
        value={value}
        onSelect={setValue}
        onToggleFavorite={(id) =>
          setFavorites((f) => (f.includes(id) ? f.filter((x) => x !== id) : [...f, id]))
        }
      />
    </div>
  );
}
