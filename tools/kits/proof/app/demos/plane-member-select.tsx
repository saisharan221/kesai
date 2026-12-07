// Demo for the Plane member-select kit, written by the clean-room builder (no Plane code): one
// work-item row's property pills on a light-grey page, the assignee pill between an inert date
// pill and inert module/cycle pills (no date pill on a phone, as in the capture), list open on load (?closed to start closed). ?bare renders
// <MemberSelect /> with no props (what a fresh install gets); ?host uses theme="host".
import { useState } from "react";
import { MemberSelect } from "@/components/plane-member-select";

const PILL =
  "inline-flex h-6 shrink-0 items-center gap-1 rounded-[6px] border border-[#e1e2e3] bg-white px-2 text-[12px] leading-[14.4px] font-[450] text-[#313435] dark:border-[#2c2e30] dark:bg-[#1d1f20] dark:text-[#cacdce]";

const CalendarIcon = () => (
  <svg viewBox="0 0 16 16" width="14" height="14" fill="none" aria-hidden="true">
    <rect x="2.5" y="3.5" width="11" height="10" rx="2" stroke="currentColor" strokeWidth="1.2" />
    <path d="M2.5 6.5h11M5.5 2v3M10.5 2v3" stroke="currentColor" strokeWidth="1.2" />
  </svg>
);
const ModuleIcon = () => (
  <svg viewBox="0 0 16 16" width="14" height="14" fill="none" aria-hidden="true">
    <rect x="2.5" y="2.5" width="11" height="11" rx="2" stroke="currentColor" strokeWidth="1.2" />
    <circle cx="6" cy="6" r="1" fill="currentColor" />
    <circle cx="10" cy="6" r="1" fill="currentColor" />
    <circle cx="6" cy="10" r="1" fill="currentColor" />
    <circle cx="10" cy="10" r="1" fill="currentColor" />
  </svg>
);
const CycleIcon = () => (
  <svg viewBox="0 0 16 16" width="14" height="14" fill="none" aria-hidden="true">
    <circle cx="8" cy="8" r="6" stroke="#e0a31f" strokeWidth="1.4" />
    <path d="M8 4a4 4 0 0 1 0 8z" fill="#e0a31f" />
  </svg>
);

export default function PlaneMemberSelectDemo() {
  const params = new URLSearchParams(location.search);
  const theme = params.has("host") ? "host" : "auto";
  const [ids, setIds] = useState(["priya"]);
  const [open, setOpen] = useState(() => !params.has("closed"));
  return (
    <div className="fixed inset-0 overflow-hidden bg-[#f9f9f9] font-[Inter,ui-sans-serif,system-ui,sans-serif] dark:bg-[#191b1b]">
      <div className="absolute top-[265px] right-4 left-8 flex items-center gap-2 sm:top-[151px] sm:right-auto sm:left-[835px]">
        <span className={`${PILL} max-sm:hidden`} aria-hidden="true">
          <CalendarIcon />
          Dec 18, 2026
        </span>
        {params.has("bare") ? (
          <MemberSelect theme={theme} defaultOpen={!params.has("closed")} />
        ) : (
          <MemberSelect
            value={ids}
            onChange={setIds}
            open={open}
            onOpenChange={setOpen}
            theme={theme}
          />
        )}
        <span className={PILL} aria-hidden="true">
          <ModuleIcon />
          Offline sync
        </span>
        <span className={PILL} aria-hidden="true">
          <CycleIcon />
          Sprint 15
        </span>
      </div>
    </div>
  );
}
