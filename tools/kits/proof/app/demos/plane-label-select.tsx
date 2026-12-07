// Demo for the Plane label-select kit, written by the clean-room builder (no Plane code): a
// work-item list on a light-grey page, the first row's labels live and open on load.
// Proof-app params: ?closed starts closed; ?theme=dark|light (App sets `.dark` on <html>).

import { MoreHorizontal } from "lucide-react";
import { useEffect, useState } from "react";

import { LabelSelect } from "@/components/plane-label-select";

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

/** A cycle's progress ring (inert neighbour). */
function CycleIcon() {
  return (
    <svg viewBox="0 0 14 14" className="size-3.5" fill="none" aria-hidden="true">
      <circle
        cx="7"
        cy="7"
        r="5.5"
        stroke="#3E63DD"
        strokeWidth="1.25"
        pathLength={24}
        strokeDasharray="1 1"
      />
      <circle cx="7" cy="7" r="1.75" fill="#3E63DD" />
    </svg>
  );
}

function Cycle({ name }: { name: string }) {
  return (
    <span className={PILL}>
      <CycleIcon />
      {name}
    </span>
  );
}

function LabelPill({ name, color }: { name: string; color: string }) {
  return (
    <span className={PILL}>
      <span className="size-2 rounded-full" style={{ backgroundColor: color }} aria-hidden />
      {name}
    </span>
  );
}

/** The row's "more" button (inert in this demo: it opens nothing). */
function More() {
  return (
    <span className="inline-flex size-6 shrink-0 items-center justify-center text-[#494d50] dark:text-[#afb3b6]">
      <MoreHorizontal className="size-4" strokeWidth={1.5} aria-hidden />
    </span>
  );
}

const ROWS = [
  { id: "ORB-7", title: "Cache the mission list for offline use", cycle: "Sprint 15" },
  { id: "ORB-9", title: "Push notification for crew changes", cycle: "Sprint 15" },
  { id: "ORB-11", title: "Docking timeline v2", cycle: "Sprint 16" },
];

export default function PlaneLabelSelectDemo() {
  const theme = useHtmlTheme();
  const [open, setOpen] = useState(() => !new URLSearchParams(location.search).has("closed"));
  const [last, setLast] = useState<string[] | null>(null);

  return (
    <div className="min-h-dvh w-full bg-[#f9f9f9] px-4 pt-24 text-[13px] text-[#0f0f10] dark:bg-[#191b1b] dark:text-[#e4e6e7]">
      <ul className="mx-auto max-w-[620px] divide-y divide-[#eaebec] border-y border-[#eaebec] bg-white dark:divide-[#222425] dark:border-[#222425] dark:bg-[#1d1f20]">
        {ROWS.map((row, i) => (
          <li key={row.id} className="flex flex-col gap-2 px-3 py-2.5 sm:flex-row sm:items-center">
            <div className="flex min-w-0 flex-1 items-center gap-3">
              <span className="shrink-0 text-[#60646c] dark:text-[#afb3b6]">{row.id}</span>
              <span className="truncate font-medium">{row.title}</span>
            </div>
            <div className="flex items-center gap-2">
              <Cycle name={row.cycle} />
              {i === 0 ? (
                <LabelSelect
                  theme={theme}
                  open={open}
                  onOpenChange={setOpen}
                  onChange={(ids) => setLast(ids)}
                />
              ) : (
                <LabelPill
                  name={i === 1 ? "Feature" : "Design"}
                  color={i === 1 ? "#3E63DD" : "#D6409F"}
                />
              )}
              <More />
            </div>
          </li>
        ))}
      </ul>
      {last && (
        <p className="in-data-kesai-embed:hidden mx-auto mt-4 max-w-[620px] text-[#60646c] dark:text-[#afb3b6]">
          {last.length === 0 ? "No labels" : `${last.length} labels checked`}
        </p>
      )}
    </div>
  );
}
