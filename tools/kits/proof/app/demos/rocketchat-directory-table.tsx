// SPDX-License-Identifier: MIT
// From Rocket.Chat 9.1.0 (MIT); made standalone by Kesai Teardowns
//
// Demo for the Rocket.Chat directory table kit with the seed's fictional data, sized to the captured part.
// ?closed starts closed; ?host uses theme="host".
import { DirectoryTable } from "@/components/rocketchat-directory-table";

const ROOMS = [
  ["booking-site", "The new booking pages", 5],
  ["dispatch", "Sailings, delays and crew swaps", 7],
  ["general", "", 6],
  ["harbour-ops", "Berths, tides and dock maintenance", 7],
  ["lost-and-found", "Gloves, mostly", 5],
  ["safety-drills", "Monthly drill rota and notes", 7],
  ["season-budget", "Fares and fuel for next season", 3],
  ["timetable-review", "Spring timetable drafts", 5],
].map(([name, topic, users]) => ({
  id: String(name),
  colour: (
    {
      dispatch: 0,
      "season-budget": 1,
      "lost-and-found": 0,
      "safety-drills": 1,
      "booking-site": 2,
      "timetable-review": 3,
      "harbour-ops": 4,
      general: 1,
    } as Record<string, number>
  )[String(name)],
  name: String(name),
  topic: String(topic),
  users: Number(users),
  createdAt: "December 7th, 2026",
  isDefault: name === "general",
  type: name === "season-budget" ? ("private" as const) : ("channel" as const),
  lastMessage: name === "dispatch" ? "December 7th, 2026" : undefined,
}));

export default function RocketchatDirectoryTableDemo() {
  const params = new URLSearchParams(location.search);
  const theme = params.has("host") ? "host" : "rocketchat";
  return (
    <div className="fixed inset-0 bg-white dark:bg-[#1f2329]">
      <div className="mx-6 mt-6 max-w-[1112px] sm:max-[1439px]:mx-auto min-[1440px]:mt-[238px] min-[1440px]:mr-0 min-[1440px]:ml-[304px]">
        <DirectoryTable theme={theme} rooms={ROOMS} />
      </div>
    </div>
  );
}
