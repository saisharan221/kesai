// Demo for the Cal.com bookings status tabs kit: the switch alone on the page background, where
// the capture has it (248px from the left, 96px from the top; on a phone, 8px from the left, running
// to the right edge and scrolling sideways), Upcoming picked. A line below names the picked list.
// ?bare renders <BookingsTabs /> with no props.
import { useState } from "react";
import { BookingsTabs, DEFAULT_OPTIONS } from "@/components/calcom-bookings-tabs";

// The option the capture acted on, per state (the visual check drives them).
const TARGETS = { hover: "past", focus: "upcoming", selected: "unconfirmed" };

export default function CalcomBookingsTabsDemo() {
  const bare = new URLSearchParams(location.search).has("bare");
  const [status, setStatus] = useState("upcoming");
  const label = DEFAULT_OPTIONS.find((o) => o.value === status)?.label.toLowerCase() ?? status;
  return (
    <div className="fixed inset-0 overflow-auto bg-white dark:bg-[#0f0f0f]">
      <div className="absolute top-[53px] right-0 left-2 md:top-24 md:right-auto md:left-[248px]">
        {bare ? (
          <BookingsTabs />
        ) : (
          <>
            <BookingsTabs value={status} onValueChange={setStatus} targets={TARGETS} />
            <p
              aria-live="polite"
              className="mt-6 text-sm text-[#3c3e44] dark:text-[#d4d4d4]"
              style={{ fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif" }}
            >
              Showing {label} bookings
            </p>
          </>
        )}
      </div>
    </div>
  );
}
