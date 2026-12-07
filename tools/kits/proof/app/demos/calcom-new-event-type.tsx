// Demo for the Cal.com new event type kit, written by the clean-room builder (no Cal.com code):
// the Event types page laid out like the capture (header with "+ New", the kit's trigger, and a
// list of event rows for the overlay to dim). The dialog starts closed; with ?state=… (the web
// page's "See it") or ?open it starts open. The demo marks the controls the captured states acted
// on (data-kesai-target) so the checker can drive the same states; clicking the empty Title types
// the captured one.
import { useState } from "react";
import { NewEventTypeDialog } from "@/components/calcom-new-event-type";

const TITLE = "Portfolio review";

const ROWS = [
  {
    title: "Intro call",
    slug: "intro-call",
    text: "A short first conversation about your project and timeline.",
    length: "15m",
  },
  {
    title: "Design review",
    slug: "design-review",
    text: "Walk through a draft together and agree on next steps.",
    length: "30m",
  },
  {
    title: "Studio walkthrough",
    slug: "studio-walkthrough",
    text: "A guided tour of the Quillon studio and its work.",
    length: "45m",
  },
  {
    title: "Office hours",
    slug: "office-hours",
    text: "Open slots for quick questions about anything.",
    length: "30m",
  },
  {
    title: "Quarterly planning",
    slug: "quarterly-planning",
    text: "Plan the next quarter's releases and milestones.",
    length: "60m",
  },
];

export default function CalcomNewEventTypeDemo() {
  const [open, setOpen] = useState(() => {
    const p = new URLSearchParams(location.search);
    return p.has("state") || p.has("open");
  });
  const [created, setCreated] = useState<string[]>([]);
  return (
    <div
      className="fixed inset-0 overflow-auto bg-white text-[#3c3e44] dark:bg-[#0f0f0f] dark:text-[#d4d4d4]"
      style={{ fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif" }}
    >
      <main className="px-2 pb-8 lg:pr-[25px] lg:pl-[248px]">
        <header className="flex h-[52px] items-center justify-between gap-4 px-2 lg:h-[97px] lg:items-start lg:px-0 lg:pt-[17px]">
          <div>
            <h1 className="text-xl leading-7 font-semibold text-[#070a0d] dark:text-[#fafafa]">
              Event types
            </h1>
            <p className="hidden text-sm leading-5 text-[#6b7280] lg:block dark:text-[#a3a3a3]">
              Configure different events for people to book on your calendar.
            </p>
          </div>
          <div className="lg:pt-[7px]">
            <NewEventTypeDialog
              open={open}
              onOpenChange={setOpen}
              onSubmit={(v) => setCreated((c) => [...c, v.title || "Untitled"])}
              targets={{ focus: true, filled: TITLE, hover: true }}
            />
          </div>
        </header>
        <ul className="divide-y divide-[#e5e7eb] overflow-hidden rounded-xl border border-[#e5e7eb] dark:divide-[#262626] dark:border-[#262626]">
          {ROWS.map((r) => (
            <li key={r.slug} className="h-[110px] px-6 pt-4 text-sm leading-5">
              <p className="truncate">
                <span className="font-semibold text-[#070a0d] dark:text-[#fafafa]">{r.title}</span>{" "}
                <span className="text-xs text-[#6b7280] dark:text-[#a3a3a3]">/mara/{r.slug}</span>
              </p>
              <p className="mt-1 truncate text-[#6b7280] dark:text-[#a3a3a3]">{r.text}</p>
              <p className="mt-3 inline-block rounded-md bg-[#f3f4f6] px-2 text-xs leading-5 font-medium dark:bg-[#262626]">
                {r.length}
              </p>
            </li>
          ))}
        </ul>
        <p aria-live="polite" className="mt-4 text-xs text-[#6b7280] dark:text-[#a3a3a3]">
          {created.length ? `Created: ${created.join(", ")}` : ""}
        </p>
      </main>
    </div>
  );
}
