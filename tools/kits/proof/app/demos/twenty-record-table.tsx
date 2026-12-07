// Demo for the Twenty record-table kit, written by the clean-room builder (no Twenty code): a
// plain Companies-like page around the table, so the table lands where the capture measured it
// (x 221, y 88 on 1440×900; full width from y 95 on a phone). ?bare renders <RecordTable /> with
// no props (what a fresh install gets); ?host uses theme="host". The page chrome is static, so
// Tab from the page start goes straight into the table, as in the original.
import {
  IconBuildingSkyscraper,
  IconChecklist,
  IconChevronDown,
  IconHome,
  IconLayoutDashboard,
  IconMessageCirclePlus,
  IconNotes,
  IconPlus,
  IconSearch,
  IconTable,
  IconTargetArrow,
  IconUser,
} from "@tabler/icons-react";
import { useState } from "react";
import { RecordTable } from "@/components/twenty-record-table";

const NAV = [
  { label: "Companies", icon: IconBuildingSkyscraper, active: true },
  { label: "People", icon: IconUser },
  { label: "Opportunities", icon: IconTargetArrow },
  { label: "Tasks", icon: IconChecklist },
  { label: "Notes", icon: IconNotes },
  { label: "Dashboards", icon: IconLayoutDashboard },
];

export default function TwentyRecordTableDemo() {
  const params = new URLSearchParams(location.search);
  const theme = params.has("host") ? "host" : "twenty";
  const [lastRun, setLastRun] = useState<string | null>(null);
  const muted = "text-[#6e6e6e] dark:text-[#8f8f8f]";
  return (
    <div className="fixed inset-0 overflow-hidden bg-white text-[13px] text-[#333] dark:bg-[#171717] dark:text-[#ebebeb]">
      {/* Sidebar (desktop) */}
      <nav className="absolute inset-y-0 left-0 hidden w-[220px] flex-col gap-0.5 border-r border-[#ebebeb] bg-[#f1f1f1] px-2 py-2 md:flex dark:border-[#222] dark:bg-[#1d1d1d]">
        <div className="flex h-8 items-center gap-2 px-1 font-medium">
          <span className="flex size-4 items-center justify-center rounded-[4px] bg-red-100 text-[10px] font-semibold text-red-700 dark:bg-red-950 dark:text-red-300">
            N
          </span>
          Northstar Demo
        </div>
        <div className={`mt-3 px-1 text-[11px] font-medium ${muted}`}>Workspace</div>
        {NAV.map(({ label, icon: Icon, active }) => (
          <span
            key={label}
            className={`flex h-7 items-center gap-2 rounded-md px-1.5 ${active ? "bg-black/5 dark:bg-white/10" : "text-[#666] dark:text-[#b3b3b3]"}`}
          >
            <Icon size={16} stroke={1.6} aria-hidden="true" />
            {label}
          </span>
        ))}
      </nav>

      {/* Main column */}
      <main className="absolute inset-y-0 right-0 left-0 md:left-[221px]">
        <header className="flex h-[51px] items-center gap-2 border-b border-[#ebebeb] px-4 md:h-12 md:px-3 dark:border-[#222]">
          <IconBuildingSkyscraper
            size={16}
            stroke={1.6}
            className="text-indigo-600"
            aria-hidden="true"
          />
          <h1 className="font-medium">Companies</h1>
          {lastRun && (
            <span className={`in-data-kesai-embed:hidden ml-3 ${muted}`}>Last run: {lastRun}</span>
          )}
          <span className="ml-auto flex h-6 items-center gap-1 rounded-md bg-[#3e63dd] px-2 font-medium text-white">
            <IconPlus size={14} stroke={2} aria-hidden="true" /> Create
          </span>
        </header>
        <div className="flex h-11 items-center gap-1.5 border-b border-[#ebebeb] px-4 md:h-10 md:px-3 dark:border-[#222]">
          <IconTable size={16} stroke={1.6} className={muted} aria-hidden="true" />
          <span className="font-medium">All Companies</span>
          <span className={muted}>· 12</span>
          <IconChevronDown size={14} stroke={1.6} className={muted} aria-hidden="true" />
          <div className={`ml-auto flex items-center gap-1 ${muted}`}>
            <span className="px-2">Filter</span>
            <span className="px-2">Sort</span>
            <span className="px-2">Options</span>
          </div>
        </div>
        <div className="absolute top-[95px] right-0 bottom-0 left-0 md:top-[88px] md:right-px">
          {params.has("bare") ? (
            <RecordTable theme={theme} />
          ) : (
            <RecordTable label="Companies" theme={theme} onRun={(value) => setLastRun(value)} />
          )}
        </div>
      </main>

      {/* Floating nav (phone) */}
      <div className="absolute bottom-[13px] left-[14px] flex h-[53px] w-[146px] items-center justify-around rounded-full bg-white shadow-[0_2px_12px_rgba(0,0,0,0.12)] md:hidden dark:bg-[#1d1d1d]">
        <IconHome size={20} stroke={1.6} aria-hidden="true" />
        <IconSearch size={20} stroke={1.6} aria-hidden="true" />
        <IconMessageCirclePlus size={20} stroke={1.6} aria-hidden="true" />
      </div>
    </div>
  );
}
