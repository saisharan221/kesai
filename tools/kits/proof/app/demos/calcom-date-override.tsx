// Demo for the Cal.com date-override kit, written by the clean-room builder (no Cal.com code): an
// "Add an override" button on a plain page, today pinned to Monday 7 December 2026 (days before
// it are closed), 24h times, week starting Monday. The dialog starts closed; with ?state=… (the
// web page's "See it") or ?open it starts open. The demo marks the days the captured states acted
// on (data-kesai-target) so the checker can drive the same states.
import { useState } from "react";
import { DateOverride } from "@/components/calcom-date-override";

const TODAY = new Date(2026, 11, 7);

export default function CalcomDateOverrideDemo() {
  const [open, setOpen] = useState(() => {
    const p = new URLSearchParams(location.search);
    return p.has("state") || p.has("open");
  });
  return (
    <div className="fixed inset-0 overflow-auto bg-white dark:bg-[#101010]">
      <div className="p-6 md:p-12">
        <DateOverride
          open={open}
          onOpenChange={setOpen}
          today={TODAY}
          weekStart={1}
          timeFormat="24h"
          targets={{ hover: "2026-12-09", focus: "2026-12-07", selected: "2026-12-10" }}
        />
      </div>
    </div>
  );
}
