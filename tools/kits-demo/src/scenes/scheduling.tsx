// A host's working hours in a scheduling app: Cal.com's sidebar and weekly hours, rebuilt from a
// written spec. The heading, timezone and overrides cards are plain page.
import { ArrowLeft, ChevronDown, Info, Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { ShellSidebar } from "@/components/calcom-shell-sidebar";
import { WeeklySchedule } from "@/components/calcom-weekly-schedule";
import { Take } from "./take";

const LINE = "border-[#e5e7eb] dark:border-[#2b2b2b]";
const MUTED = "text-[#6b7280] dark:text-[#a3a3a3]";

export default function SchedulingScene() {
  const [section, setSection] = useState("availability");
  return (
    <div className="flex h-dvh overflow-hidden bg-white font-[Inter] text-[#111827] text-sm antialiased dark:bg-[#0f0f0f] dark:text-[#f5f5f5]">
      <Take part="calcom/shell-sidebar" className="hidden h-full w-[224px] shrink-0 md:block">
        <ShellSidebar value={section} onValueChange={setSection} footnote={null} />
      </Take>
      <main className="min-w-0 flex-1 overflow-y-auto px-3 pb-8 md:px-6">
        <header className="flex items-center gap-3 pt-5 pb-5">
          <ArrowLeft aria-hidden className={`hidden size-4 sm:block ${MUTED}`} />
          <div className="min-w-0">
            <h1 className="flex items-center gap-2 font-semibold text-lg leading-6">
              Working hours
              <Pencil aria-hidden className={`size-3.5 ${MUTED}`} />
            </h1>
            <p className={`truncate ${MUTED}`}>Monday to Friday, 09:00 to 17:00</p>
          </div>
          <span
            className={`ml-auto hidden size-9 place-items-center rounded-[10px] border shadow-xs sm:grid ${LINE}`}
          >
            <Trash2 aria-hidden className="size-4 text-[#b91c1c] dark:text-[#f87171]" />
          </span>
          <span className="flex h-9 items-center rounded-[10px] bg-[#111827] px-3.5 font-medium text-white max-sm:ml-auto dark:bg-white dark:text-[#111827]">
            Save
          </span>
        </header>
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_196px]">
          <div className="grid gap-5">
            <Take part="calcom/weekly-schedule">
              <WeeklySchedule weekStart={1} timeFormat="24h" />
            </Take>
            <section className={`rounded-lg border p-6 ${LINE}`}>
              <h2 className="flex items-center gap-1.5 font-medium">
                Date overrides <Info aria-hidden className="size-3.5" />
              </h2>
              <p className={`mt-1 ${MUTED}`}>
                Add dates when your availability changes from your daily hours.
              </p>
              <span
                className={`mt-4 inline-flex h-9 items-center gap-1.5 rounded-[10px] border px-3 font-medium shadow-xs ${LINE}`}
              >
                <Plus aria-hidden className="size-4" /> Add an override
              </span>
            </section>
          </div>
          <div className="hidden lg:block">
            <p className="font-medium">Timezone</p>
            <span
              className={`mt-2 flex h-9 items-center justify-between rounded-[10px] border px-3 shadow-xs ${LINE}`}
            >
              Europe/London <ChevronDown aria-hidden className="size-4" />
            </span>
            <div className={`mt-6 rounded-lg border p-4 ${LINE}`}>
              <p className="font-medium">Something doesn't look right?</p>
              <span
                className={`mt-3 inline-flex h-8 items-center rounded-[10px] border px-3 font-medium shadow-xs ${LINE}`}
              >
                Troubleshoot
              </span>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
