// Demo for the Cal.com command-menu kit, written by the clean-room builder (no Cal.com code): an
// event-types page for a fictional host with the ⌘K menu open over it. ?closed starts closed;
// ?bare renders <CommandMenu /> with only open state (the shipped example content).
import { useState } from "react";

import {
  CommandMenu,
  type CommandMenuTargets,
  CommandMenuTrigger,
} from "@/components/calcom-command-menu";

// The rows the capture acted on (the visual check drives them through data-kesai-target).
const TARGETS: CommandMenuTargets = { hover: "booking-4", selected: "booking-4", filled: "avail" };

const EVENTS = [
  {
    title: "Intro call",
    slug: "/mara/intro-call",
    note: "A short first conversation.",
    len: "15m",
  },
  {
    title: "Design review",
    slug: "/mara/design-review",
    note: "Walk through a draft together.",
    len: "30m",
  },
  {
    title: "Studio walkthrough",
    slug: "/mara/studio",
    note: "A guided tour of the studio.",
    len: "45m",
  },
  {
    title: "Office hours",
    slug: "/mara/office-hours",
    note: "Open slots for quick questions.",
    len: "30m",
  },
];

const NAV = ["Event types", "Bookings", "Availability", "Teams", "Apps", "Workflows", "Insights"];

export default function CalcomCommandMenuDemo() {
  const params = new URLSearchParams(location.search);
  const bare = params.has("bare");
  const [open, setOpen] = useState(() => !params.has("closed"));
  const [lastRun, setLastRun] = useState<string | null>(null);

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-white font-sans text-sm text-[#3c3e44] dark:bg-[#101010] dark:text-[#d4d4d4]">
      <nav className="hidden w-[220px] shrink-0 flex-col gap-1 bg-[#f9fafb] px-3 py-4 md:flex dark:bg-[#0a0a0a]">
        <div className="mb-4 px-2 font-medium text-[#070a0d] dark:text-[#fafafa]">Mara Quillon</div>
        {NAV.map((label, i) => (
          <a
            key={label}
            href={`#${label.toLowerCase().replace(" ", "-")}`}
            className={`rounded-md px-2 py-1.5 ${i === 0 ? "bg-[#eeeff2] text-[#070a0d] dark:bg-[#262626] dark:text-[#fafafa]" : ""}`}
          >
            {label}
          </a>
        ))}
      </nav>
      <main className="min-w-0 flex-1 overflow-auto px-6 py-6">
        <header className="mb-8 flex items-start gap-4">
          <div>
            <h1 className="text-xl font-semibold text-[#070a0d] dark:text-[#fafafa]">
              Event types
            </h1>
            <p className="mt-1 text-[#6b7280] dark:text-[#a3a3a3]">
              Configure different events for people to book on your calendar.
            </p>
          </div>
          <div className="ml-auto">
            <CommandMenuTrigger onClick={() => setOpen(true)} />
          </div>
        </header>
        <ul className="divide-y divide-[#e5e7eb] rounded-md border border-[#e5e7eb] dark:divide-[#262626] dark:border-[#262626]">
          {EVENTS.map((e) => (
            <li key={e.title} className="px-5 py-4">
              <p>
                <span className="font-semibold text-[#070a0d] dark:text-[#fafafa]">{e.title}</span>{" "}
                <span className="text-xs text-[#6b7280] dark:text-[#a3a3a3]">{e.slug}</span>
              </p>
              <p className="mt-1 text-[#6b7280] dark:text-[#a3a3a3]">{e.note}</p>
              <span className="mt-2 inline-block rounded bg-[#eeeff2] px-1.5 text-xs dark:bg-[#262626]">
                {e.len}
              </span>
            </li>
          ))}
        </ul>
        {lastRun && (
          <p className="in-data-kesai-embed:hidden mt-4 text-[#6b7280] dark:text-[#a3a3a3]">
            Last run: {lastRun}
          </p>
        )}
      </main>
      {bare ? (
        <CommandMenu open={open} onOpenChange={setOpen} />
      ) : (
        <CommandMenu
          open={open}
          onOpenChange={setOpen}
          targets={TARGETS}
          onRun={(item) => setLastRun(item.label)}
        />
      )}
    </div>
  );
}
