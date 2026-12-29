// A public booking page: Cal.com's booker, rebuilt from a written spec, for a made-up host.
import { Booker, weekdayAvailability } from "@/components/calcom-booker";
import { Take } from "./take";

const TODAY = new Date(2026, 11, 7);

export default function BookingScene() {
  return (
    <div className="grid h-dvh place-items-center overflow-hidden bg-[#f3f4f6] font-[Inter] antialiased dark:bg-[#0f0f0f]">
      <Take part="calcom/booker">
        <Booker
          event={{
            title: "Product walkthrough",
            description: "Thirty minutes to look at your setup and answer questions.",
            durationMinutes: 30,
            location: "Video call",
            host: { name: "Mara Quillon" },
          }}
          timezone="Europe/London"
          today={TODAY}
          availability={weekdayAvailability}
          defaultTimeFormat="24h"
        />
      </Take>
    </div>
  );
}
