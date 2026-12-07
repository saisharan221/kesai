// Demo for the Cal.com booker kit, written by the clean-room builder (no Cal.com code): the
// booker for a fictional host on a plain page, today pinned to Monday 7 December 2026, open
// Monday to Friday 09:00–17:00 in 15-minute slots, 24h times. The demo marks the days the
// captured states acted on (data-kesai-target) so the checker can drive the same states.
import { Booker, weekdayAvailability } from "@/components/calcom-booker";

const TODAY = new Date(2026, 11, 7);

export default function CalcomBookerDemo() {
  return (
    <div className="min-h-screen bg-[#f3f4f6] pt-0 dark:bg-[#101010] min-[1080px]:pt-[165px] min-[1080px]:pb-16">
      <Booker
        event={{
          title: "Intro call",
          description: "A short first conversation about your project and timeline.",
          durationMinutes: 15,
          location: "In Person (Organizer Address)",
          host: { name: "Mara Quillon" },
        }}
        timezone="Europe/London"
        today={TODAY}
        availability={weekdayAvailability}
        defaultTimeFormat="24h"
        targets={{ hover: "2026-12-09", focus: "2026-12-07", selected: "2026-12-10" }}
      />
    </div>
  );
}
