// Demo for the Cal.com event setup nav kit, written by the clean-room builder (no Cal.com code):
// the left part of a fictional host's "Intro call" event type page. The nav sits where the
// capture has it (248px from the left and 84px from the top at desktop), with the page header
// above it and a Title card to its right to frame the crop; on a phone the nav runs full width
// above the card. Picking a section names it in the card. ?bare renders <EventSetupNav /> alone.
import { ArrowLeft } from "lucide-react";
import { useState } from "react";
import { DEFAULT_ITEMS, EventSetupNav } from "@/components/calcom-event-setup-nav";

// The link the capture acted on, per state (the visual check drives them).
const TARGETS = { hover: "limits", focus: "setup", selected: "availability" };

export default function CalcomEventSetupNavDemo() {
  const bare = new URLSearchParams(location.search).has("bare");
  const [section, setSection] = useState("setup");
  const current = DEFAULT_ITEMS.find((i) => i.value === section)?.label ?? section;
  return (
    <div className="fixed inset-0 overflow-auto bg-white font-[Inter,ui-sans-serif,system-ui,sans-serif] dark:bg-[#0f0f0f]">
      {/* Inter, the font the capture used; the kit falls back to the system sans without it. */}
      <link
        rel="stylesheet"
        href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600&display=swap"
        precedence="default"
      />
      {bare ? (
        <div className="absolute top-[84px] left-2 md:left-[248px]">
          <EventSetupNav />
        </div>
      ) : (
        <>
          <header className="absolute top-4 left-2 flex items-center gap-3 md:top-[18px] md:left-[232px]">
            <a
              href="?tabName=back"
              aria-label="Back to event types"
              className="inline-flex size-8 items-center justify-center rounded-lg text-[#3c3e44] hover:bg-[#f3f4f6] focus-visible:outline-2 focus-visible:outline-[#6b6e76] dark:text-[#d4d4d4] dark:hover:bg-[#262626]"
            >
              <ArrowLeft aria-hidden className="size-4" />
            </a>
            <h1 className="text-xl leading-7 font-semibold text-[#070a0d] dark:text-[#fafafa]">
              Intro call
            </h1>
          </header>
          <main className="absolute top-[64px] right-2 left-2 flex flex-col gap-6 pb-8 md:top-[84px] md:right-8 md:left-[248px] md:flex-row md:gap-6">
            <EventSetupNav
              className="flex-none"
              value={section}
              onValueChange={setSection}
              targets={TARGETS}
            />
            <section
              aria-labelledby="section-heading"
              className="min-w-0 flex-1 rounded-xl border border-[#e5e7eb] px-6 py-6 md:ml-[0px] dark:border-[#262626]"
            >
              <h2 id="section-heading" className="sr-only">
                {current}
              </h2>
              <label
                htmlFor="event-title"
                className="mb-2 block text-sm leading-5 font-medium text-[#111827] dark:text-[#f5f5f5]"
              >
                Title
              </label>
              <input
                id="event-title"
                defaultValue="Intro call"
                className="h-8 w-full rounded-lg border border-[#e5e7eb] bg-white px-3 text-sm text-[#070a0d] outline-none focus-visible:ring-2 focus-visible:ring-[#6b6e76] dark:border-[#262626] dark:bg-[#0f0f0f] dark:text-[#fafafa]"
              />
              <p aria-live="polite" className="mt-4 text-sm text-[#3c3e44] dark:text-[#d4d4d4]">
                Showing the {current} section
              </p>
            </section>
          </main>
        </>
      )}
    </div>
  );
}
