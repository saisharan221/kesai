// Demo for the Cal.com event type menu kit, written by the clean-room builder (no Cal.com code):
// the first row of an event-type list for a fictional host ("Intro call"), with its on switch and
// the three-button group whose "…" opens the menu. The card sits where the capture has it (248px
// from the left, 96px from the top, 24px from the right edge), so the menu opens in the same
// place. The demo marks the rows the captured states acted on (data-kesai-target).
import { Clock } from "lucide-react";
import { EventTypeActions } from "@/components/calcom-event-type-menu";

export default function CalcomEventTypeMenuDemo() {
  return (
    <div className="fixed inset-0 overflow-auto bg-white font-[Inter,ui-sans-serif,system-ui,sans-serif] dark:bg-[#101010]">
      {/* Inter, the font the capture used; the kit falls back to the system sans without it. */}
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap"
        precedence="default"
      />
      <div className="absolute top-24 right-2 left-2 rounded-lg border border-[#e5e7eb] md:right-6 md:left-[248px] dark:border-[#262626]">
        <div className="flex h-[110px] items-center gap-4 px-6 py-4">
          <div className="min-w-0 flex-1">
            <p className="text-sm leading-5">
              <span className="font-semibold text-[#111827] dark:text-[#f5f5f5]">Intro call</span>{" "}
              <span className="text-xs text-[#6b7280] dark:text-[#a3a3a3]">/mara/intro-call</span>
            </p>
            <p className="mt-1 text-sm text-[#4b5563] dark:text-[#a3a3a3]">
              A short first conversation about your project and timeline.
            </p>
            <span className="mt-2 inline-flex items-center gap-1 rounded-md bg-[#f3f4f6] px-1.5 py-0.5 text-xs font-medium text-[#111827] dark:bg-[#262626] dark:text-[#e5e5e5]">
              <Clock aria-hidden className="size-3" />
              15m
            </span>
          </div>
          <span
            role="switch"
            aria-checked="true"
            aria-label="Intro call is shown on your profile"
            tabIndex={0}
            className="relative inline-flex h-6 w-11 flex-none items-center rounded-full bg-[#292929] dark:bg-[#e1e1e1]"
          >
            <span className="absolute right-0.5 size-5 rounded-full bg-white dark:bg-black" />
          </span>
          <EventTypeActions
            name="Intro call"
            publicUrl="https://example.com/mara/intro-call"
            targets={{ hover: "duplicate", focus: "embed" }}
          />
        </div>
        {/* The list goes on below: an empty row keeps the card's divider where the capture has it. */}
        <div className="h-[110px] border-t border-[#e5e7eb] dark:border-[#262626]" />
      </div>
    </div>
  );
}
