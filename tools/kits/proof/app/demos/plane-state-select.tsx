// Demo for the Plane state-select kit, written by the clean-room builder (no Plane code): a
// work-item list on a light-grey page, the first row's state pill live and open on load.
// Proof-app params: ?closed starts closed; ?theme=dark|light (App sets `.dark` on <html>).

import { CalendarClock } from "lucide-react";
import { useEffect, useState } from "react";

import { StateSelect, type WorkflowState } from "@/components/plane-state-select";

/** Follows the `.dark` class App.tsx puts on <html>, so the kit gets an explicit theme. */
function useHtmlTheme(): "light" | "dark" {
  const read = (): "light" | "dark" =>
    document.documentElement.classList.contains("dark") ? "dark" : "light";
  const [theme, setTheme] = useState(read);
  useEffect(() => {
    const observer = new MutationObserver(() => setTheme(read()));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    setTheme(read());
    return () => observer.disconnect();
  }, []);
  return theme;
}

const PILL =
  "inline-flex h-6 shrink-0 items-center gap-1 rounded-[6px] border border-[#e1e2e3] bg-white px-2 text-[12px] leading-[14.4px] text-[#313435] dark:border-[#2c2e30] dark:bg-[#1d1f20] dark:text-[#cacdce]";

function PriorityBars() {
  return (
    <svg viewBox="0 0 14 14" className="size-3.5" aria-hidden="true">
      <rect x="2.5" y="8" width="2" height="4" rx="0.5" fill="#F59E0B" />
      <rect x="6" y="5" width="2" height="7" rx="0.5" fill="#F59E0B" />
      <rect x="9.5" y="2" width="2" height="10" rx="0.5" fill="currentColor" opacity="0.25" />
    </svg>
  );
}

/** Inert pills beside the state (not controls in this demo). */
function Inert({ date }: { date: string }) {
  return (
    <>
      <span className={PILL}>
        <PriorityBars />
        Medium
      </span>
      <span className={PILL}>
        <CalendarClock className="size-3.5" strokeWidth={1.5} aria-hidden />
        {date}
      </span>
    </>
  );
}

const ROWS = [
  { id: "ORB-7", title: "Pin the release checklist to the crew board", date: "Dec 08" },
  { id: "ORB-9", title: "Tidy the onboarding copy for new pilots", date: "Dec 12" },
  { id: "ORB-11", title: "Empty state for a crew with no missions", date: "Dec 15" },
];

export default function PlaneStateSelectDemo() {
  const theme = useHtmlTheme();
  const [open, setOpen] = useState(() => !new URLSearchParams(location.search).has("closed"));
  const [last, setLast] = useState<WorkflowState | null>(null);

  return (
    <div className="min-h-dvh w-full bg-[#f9f9f9] px-4 pt-24 text-[13px] text-[#0f0f10] dark:bg-[#191b1b] dark:text-[#e4e6e7]">
      <ul className="mx-auto max-w-[560px] divide-y divide-[#eaebec] border-y border-[#eaebec] bg-white dark:divide-[#222425] dark:border-[#222425] dark:bg-[#1d1f20]">
        {ROWS.map((row, i) => (
          <li key={row.id} className="flex flex-col gap-2 px-3 py-2.5 sm:flex-row sm:items-center">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <span className="shrink-0 text-[#60646c] dark:text-[#afb3b6]">{row.id}</span>
              <span className="truncate font-medium">{row.title}</span>
            </div>
            <div className="flex items-center gap-2">
              {i === 0 ? (
                <StateSelect
                  theme={theme}
                  open={open}
                  onOpenChange={setOpen}
                  onChange={(state) => setLast(state)}
                />
              ) : (
                <span className={PILL}>
                  <svg viewBox="0 0 16 16" className="size-3.5" fill="none" aria-hidden="true">
                    <circle
                      cx="8"
                      cy="8"
                      r="6.25"
                      stroke="#60646C"
                      strokeWidth="1.4"
                      pathLength={28}
                      strokeDasharray="1 1"
                    />
                  </svg>
                  Backlog
                </span>
              )}
              <Inert date={row.date} />
            </div>
          </li>
        ))}
      </ul>
      {last && (
        <p className="in-data-kesai-embed:hidden mx-auto mt-4 max-w-[560px] text-[#60646c] dark:text-[#afb3b6]">
          State set to {last.name}
        </p>
      )}
    </div>
  );
}
