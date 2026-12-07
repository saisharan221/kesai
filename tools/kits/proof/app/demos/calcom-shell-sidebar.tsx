// Demo for the Cal.com app sidebar kit: the Event types page at full height, the sidebar on the
// left (224px, the part the visual check crops) and a heading with its line to the right, where
// the capture has them. ?bare renders <ShellSidebar /> with no props.
import { useState } from "react";
import { DEFAULT_ITEMS, ShellSidebar } from "@/components/calcom-shell-sidebar";

// The item the capture acted on, per state (the visual check drives them).
const TARGETS = { hover: "availability", focus: "event-types", open: "apps" };

const titleOf = (v: string) =>
  DEFAULT_ITEMS.flatMap((i) => [i, ...(i.children ?? [])]).find((i) => i.value === v)?.label ?? v;

export default function CalcomShellSidebarDemo() {
  const bare = new URLSearchParams(location.search).has("bare");
  const [section, setSection] = useState("event-types");
  return (
    <div
      className="fixed inset-0 flex bg-white dark:bg-[#0f0f0f]"
      style={{ fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif" }}
    >
      {bare ? (
        <ShellSidebar />
      ) : (
        <ShellSidebar value={section} onValueChange={setSection} targets={TARGETS} />
      )}
      <main className="min-w-0 flex-1 px-4 pt-8 md:px-6">
        <h1 className="text-xl font-semibold text-[#070a0d] dark:text-[#fafafa]">
          {bare ? "Event types" : titleOf(section)}
        </h1>
        <p className="mt-1 text-sm text-[#3c3e44] dark:text-[#d4d4d4]">
          Configure different events for people to book on your calendar.
        </p>
      </main>
    </div>
  );
}
