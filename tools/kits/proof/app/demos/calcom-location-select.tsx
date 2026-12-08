// Demo for the Cal.com location select kit, written by the clean-room builder (no Cal.com code):
// the Location card of a fictional host's "Intro call" event setup, with the select field and a
// ✕ remove button beside it. The card sits where the capture has it (528px from the left and
// 568px from the top at desktop), so the list opens in the same place. The demo marks the option
// the captured hover and focus states acted on (data-kesai-target).
import { X } from "lucide-react";
import { LocationSelect } from "@/components/calcom-location-select";

export default function CalcomLocationSelectDemo() {
  return (
    <div className="fixed inset-0 overflow-auto bg-white font-[Inter,ui-sans-serif,system-ui,sans-serif] dark:bg-[#101010]">
      {/* Inter, the font the capture used; the kit falls back to the system sans without it. */}
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap"
        precedence="default"
      />
      <section
        aria-labelledby="location-heading"
        className="absolute top-[521px] right-2 left-2 h-[271px] md:h-[252px] rounded-xl border border-[#e5e7eb] bg-white px-6 pt-5 md:top-[568px] md:right-8 md:left-[528px] in-data-kesai-embed:top-24 md:in-data-kesai-embed:top-24 dark:border-[#262626] dark:bg-[#0f0f0f]"
      >
        <h2
          id="location-heading"
          className="mb-2 text-sm leading-5 font-medium text-[#111827] dark:text-[#f5f5f5]"
        >
          Location
        </h2>
        <div className="flex items-start">
          <div className="min-w-0 flex-1">
            <LocationSelect label="Location" targets={{ hover: "link", focus: "link" }} />
          </div>
          <button
            type="button"
            aria-label="Remove location"
            className="inline-flex h-8 w-8 flex-none items-center justify-center rounded-lg text-[#3c3e44] hover:bg-[#f3f4f6] focus-visible:outline-2 focus-visible:outline-[#292929] dark:text-[#d4d4d4] dark:hover:bg-[#262626] dark:focus-visible:outline-[#e5e5e5]"
          >
            <X aria-hidden className="size-4" />
          </button>
        </div>
      </section>
    </div>
  );
}
