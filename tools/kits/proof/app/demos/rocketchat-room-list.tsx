// SPDX-License-Identifier: MIT
// From Rocket.Chat 9.1.0 (MIT); made standalone by Kesai Teardowns
//
// Demo for the Rocket.Chat room list kit with the seed's fictional data, sized to the captured part.
// ?closed starts closed; ?host uses theme="host".
import { useState } from "react";
import { RoomList } from "@/components/rocketchat-room-list";

const COLOURS: Record<string, number> = {
  dispatch: 0,
  "season-budget": 1,
  "lost-and-found": 0,
  "safety-drills": 1,
  "booking-site": 2,
  "timetable-review": 3,
  "harbour-ops": 4,
  general: 1,
  "Yusuf Demir": 4,
  "Ingrid Solheim": 0,
  "Mateo Silva": 4,
};
const channel = (id: string, type: "channel" | "private" = "channel") => ({
  id,
  name: id,
  colour: COLOURS[id],
  type,
});
const direct = (name: string) => ({
  id: name,
  name,
  type: "direct" as const,
  unread: 1,
  colour: COLOURS[name],
});
const GROUPS = [
  {
    title: "Channels",
    rooms: [
      channel("dispatch"),
      channel("season-budget", "private"),
      ...["lost-and-found", "safety-drills", "booking-site", "timetable-review", "harbour-ops"].map(
        (id) => channel(id),
      ),
    ],
  },
  {
    title: "Direct messages",
    rooms: [direct("Yusuf Demir"), direct("Ingrid Solheim"), direct("Mateo Silva")],
  },
];

export default function RocketchatRoomListDemo() {
  const params = new URLSearchParams(location.search);
  const theme = params.has("host") ? "host" : "rocketchat";
  const [active, setActive] = useState("dispatch");
  return (
    <div className="fixed inset-0 bg-white dark:bg-[#1f2329]">
      <div className="h-[calc(100dvh-45px)] max-h-[855px] min-[1440px]:mt-[45px]">
        <RoomList
          theme={theme}
          groups={GROUPS}
          activeId={active}
          onOpen={setActive}
          onRoomMenu={() => {}}
          footer={
            <footer className="border-white/10 border-t px-4 pt-3 pb-[13px] font-bold text-[10px] text-white leading-4">
              <div className="mb-4 pl-7 text-[#f5455c] text-[22px] leading-6 tracking-tight">
                rocket.chat
              </div>
              <div className="text-[#9ea2a8] underline">Powered by Rocket.Chat</div>
              <div className="underline">Community</div>
            </footer>
          }
        />
      </div>
    </div>
  );
}
