// Demo for the Cal.com embed options kit, written by the clean-room builder (no Cal.com code): an
// event-type list for a fictional host behind the dialog, laid out where the capture has it (a
// sidebar, the "Event types" heading, a card of rows each with an on switch and a button group).
// The first row's group holds "Embed", the kit's trigger. The dialog starts closed; with ?state=…
// (the web page's "See it") or ?open it starts open. The demo marks the second card for the
// captured hover and focus states (data-kesai-target).
import {
  BarChart3,
  Calendar,
  Clock,
  ExternalLink,
  Grid2x2,
  Link2,
  Search,
  Settings,
  Split,
  Users,
  Zap,
} from "lucide-react";
import { useState } from "react";
import { EmbedDialog } from "@/components/calcom-embed-dialog";

const ROWS = [
  {
    name: "Intro call",
    slug: "intro-call",
    note: "A short first conversation about your project and timeline.",
    length: "15m",
  },
  {
    name: "Design review",
    slug: "design-review",
    note: "Walk through the latest drafts together.",
    length: "30m",
  },
  {
    name: "Workshop",
    slug: "workshop",
    note: "A half-day working session on one problem.",
    length: "4h",
  },
  { name: "Office hours", slug: "office-hours", note: "Drop in with any question.", length: "20m" },
  { name: "Check-in", slug: "check-in", note: "A quick weekly catch-up.", length: "15m" },
];

const NAV = [
  { icon: Link2, label: "Event types", current: true },
  { icon: Calendar, label: "Bookings" },
  { icon: Clock, label: "Availability" },
  { icon: Users, label: "Teams" },
  { icon: Grid2x2, label: "Apps" },
  { icon: Split, label: "Routing" },
  { icon: Zap, label: "Workflows" },
  { icon: BarChart3, label: "Insights" },
];

const groupBtn =
  "inline-flex h-9 min-w-9 items-center justify-center px-2 text-[#3c3e44] hover:bg-[#f3f4f6] focus-visible:relative focus-visible:outline-2 focus-visible:outline-[#6b7280] dark:text-[#d4d4d4] dark:hover:bg-[#262626] dark:focus-visible:outline-[#a3a3a3]";

export default function CalcomEmbedDialogDemo() {
  const [open, setOpen] = useState(() => {
    const p = new URLSearchParams(location.search);
    return p.has("state") || p.has("open");
  });
  const [status, setStatus] = useState("");
  return (
    <div className="fixed inset-0 overflow-auto bg-white font-[Inter,ui-sans-serif,system-ui,sans-serif] text-[#3c3e44] dark:bg-[#101010] dark:text-[#d4d4d4]">
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Cal+Sans&family=Inter:wght@400;500;600;700&display=swap"
        precedence="default"
      />
      <aside className="absolute inset-y-0 left-0 hidden w-[208px] flex-col border-r border-[#e5e7eb] bg-[#f9fafb] px-3 py-5 md:flex dark:border-[#262626] dark:bg-[#0f0f0f]">
        <p className="mb-6 px-2 text-sm font-medium text-[#070a0d] dark:text-[#fafafa]">
          Mara Quillon
        </p>
        <div>
          {NAV.map(({ icon: Icon, label, current }) => (
            <span
              key={label}
              className={`mb-1 flex h-8 items-center gap-2 rounded-md px-2 text-sm ${current ? "bg-[#f3f4f6] text-[#070a0d] dark:bg-[#262626] dark:text-[#fafafa]" : ""}`}
            >
              <Icon aria-hidden className="size-4" />
              {label}
            </span>
          ))}
        </div>
        <span className="mt-auto flex h-8 items-center gap-2 px-2 text-sm">
          <Settings aria-hidden className="size-4" />
          Settings
        </span>
      </aside>
      <main className="px-4 pt-5 md:pr-6 md:pl-[248px]">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold text-[#070a0d] dark:text-[#fafafa]">
              Event types
            </h1>
            <p className="text-sm text-[#6b7280] dark:text-[#a3a3a3]">
              Configure different events for people to book on your calendar.
            </p>
          </div>
          <div className="hidden items-center gap-2 sm:flex">
            <span className="flex h-8 w-[200px] items-center gap-2 rounded-[10px] border border-[#e5e7eb] px-3 text-sm text-[#9ca3af] dark:border-[#262626]">
              <Search aria-hidden className="size-4" /> Search
            </span>
            <span className="inline-flex h-9 items-center rounded-[10px] bg-[#292929] px-3 text-sm font-medium text-white dark:bg-[#fafafa] dark:text-black">
              + New
            </span>
          </div>
        </div>
        <p aria-live="polite" className="sr-only">
          {status}
        </p>
        <ul className="mt-4 rounded-lg border border-[#e5e7eb] dark:border-[#262626]">
          {ROWS.map((row, i) => (
            <li
              key={row.slug}
              className="flex min-h-[110px] items-center gap-4 border-[#e5e7eb] px-6 py-4 not-first:border-t dark:border-[#262626]"
            >
              <div className="min-w-0 flex-1">
                <p className="text-sm leading-5">
                  <span className="font-semibold text-[#111827] dark:text-[#f5f5f5]">
                    {row.name}
                  </span>{" "}
                  <span className="text-xs text-[#6b7280] dark:text-[#a3a3a3]">
                    /mara/{row.slug}
                  </span>
                </p>
                <p className="mt-1 text-sm text-[#4b5563] dark:text-[#a3a3a3]">{row.note}</p>
                <span className="mt-2 inline-flex items-center gap-1 rounded-md bg-[#f3f4f6] px-1.5 py-0.5 text-xs font-medium text-[#111827] dark:bg-[#262626] dark:text-[#e5e5e5]">
                  <Clock aria-hidden className="size-3" />
                  {row.length}
                </span>
              </div>
              <span
                role="switch"
                aria-checked="true"
                aria-label={`${row.name} is shown on your profile`}
                tabIndex={0}
                className="relative hidden h-6 w-11 flex-none items-center rounded-full bg-[#292929] sm:inline-flex dark:bg-[#e1e1e1]"
              >
                <span className="absolute right-0.5 size-5 rounded-full bg-white dark:bg-black" />
              </span>
              <div className="flex flex-none divide-x divide-[#e5e7eb] overflow-hidden rounded-[10px] border border-[#e5e7eb] dark:divide-[#262626] dark:border-[#262626]">
                <button type="button" aria-label={`Preview ${row.name}`} className={groupBtn}>
                  <ExternalLink aria-hidden className="size-4" />
                </button>
                <button type="button" aria-label={`Copy link to ${row.name}`} className={groupBtn}>
                  <Link2 aria-hidden className="size-4" />
                </button>
                {i === 0 ? (
                  <EmbedDialog
                    open={open}
                    onOpenChange={setOpen}
                    onSelect={(value) => setStatus(`Chose ${value}`)}
                    triggerClassName="!h-9 !rounded-none !border-0 text-sm"
                    targets={{ hover: "floating-popup", focus: "floating-popup" }}
                  />
                ) : (
                  <button type="button" className={`${groupBtn} text-sm font-medium`}>
                    Embed
                  </button>
                )}
              </div>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
