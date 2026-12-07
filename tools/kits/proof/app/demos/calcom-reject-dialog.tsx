// Demo for the Cal.com reject dialog kit, written by the clean-room builder (no Cal.com code): one
// unconfirmed booking row on the page background with Reject (the kit's trigger) and Confirm. The
// dialog starts closed; with ?state=… (the web page's "See it") or ?open it starts open. The demo
// marks the controls the captured states acted on (data-kesai-target) so the checker can drive
// the same states; clicking the empty reason types the captured one.
import { useState } from "react";
import { RejectDialog } from "@/components/calcom-reject-dialog";

const REASON = "That week is booked for the print run.";

export default function CalcomRejectDialogDemo() {
  const [open, setOpen] = useState(() => {
    const p = new URLSearchParams(location.search);
    return p.has("state") || p.has("open");
  });
  const [status, setStatus] = useState("Unconfirmed");
  return (
    <div
      className="fixed inset-0 overflow-auto bg-white text-[#3c3e44] dark:bg-[#0f0f0f] dark:text-[#d4d4d4]"
      style={{ fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif" }}
    >
      <main className="mx-auto max-w-4xl p-4 md:p-12">
        <div className="flex flex-col gap-4 rounded-xl border border-[#e5e7eb] p-4 md:flex-row md:items-center md:justify-between dark:border-[#262626]">
          <div className="text-sm leading-5">
            <p className="font-medium text-[#070a0d] dark:text-[#fafafa]">
              Thu, 10 Dec · 08:00 - 08:30
            </p>
            <p>Design review between Mara Quillon and Wren Hallowell</p>
            <p aria-live="polite" className="mt-1 text-xs text-[#6b7280] dark:text-[#a3a3a3]">
              {status}
            </p>
          </div>
          <div className="flex gap-2">
            <RejectDialog
              open={open}
              onOpenChange={setOpen}
              onReject={(reason) => setStatus(reason ? `Rejected: ${reason}` : "Rejected")}
              targets={{ focus: true, filled: REASON, hover: true }}
            />
            <button
              type="button"
              onClick={() => setStatus("Confirmed")}
              className="inline-flex h-8 items-center rounded-[10px] bg-[#292929] px-3 text-sm font-medium text-white hover:bg-[#1f1f1f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#6b7280] dark:bg-[#fafafa] dark:text-black dark:hover:bg-[#e5e5e5]"
            >
              Confirm
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
