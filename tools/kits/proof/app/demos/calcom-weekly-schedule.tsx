// Demo for the Cal.com weekly-hours kit: "Working hours" for a fictional host, Monday to Friday
// 09:00-17:00, Saturday and Sunday off, 24h times, week starting Monday. The card sits where the
// capture has it (248px from the left, 96px from the top, 712px wide; on a phone, 8px from each
// side), on the page's own background. ?bare renders <WeeklySchedule /> with no props.
import { WeeklySchedule } from "@/components/calcom-weekly-schedule";

// The controls the capture acted on, one per state (the visual check drives them).
const TARGETS = {
  hover: { day: "monday", control: "add" },
  filled: { day: "monday", control: "add" },
  focus: { day: "monday", control: "switch" },
  selected: { day: "saturday", control: "switch" },
  open: { day: "monday", control: "start" },
} as const;

export default function CalcomWeeklyScheduleDemo() {
  const bare = new URLSearchParams(location.search).has("bare");
  return (
    <div className="fixed inset-0 overflow-auto bg-white dark:bg-[#101010]">
      <div className="absolute top-[105px] right-2 left-2 pb-8 md:top-24 md:right-auto md:left-[248px] md:w-[712px]">
        {bare ? (
          <WeeklySchedule />
        ) : (
          <WeeklySchedule weekStart={1} timeFormat="24h" targets={TARGETS} />
        )}
      </div>
    </div>
  );
}
