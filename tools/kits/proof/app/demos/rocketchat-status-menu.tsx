// SPDX-License-Identifier: MIT
// From Rocket.Chat 9.1.0 (MIT); made standalone by Kesai Teardowns
//
// Demo for the Rocket.Chat status menu kit with the seed's fictional data, sized to the captured part.
// ?closed starts closed; ?host uses theme="host".
import { StatusMenu } from "@/components/rocketchat-status-menu";

export default function RocketchatStatusMenuDemo() {
  const params = new URLSearchParams(location.search);
  const theme = params.has("host") ? "host" : "rocketchat";
  return (
    <div className="fixed inset-0 bg-white dark:bg-[#1f2329]">
      <div className="absolute top-3 left-1/2 ml-[96px] min-[1440px]:top-[9px] min-[1440px]:ml-[676px]">
        <StatusMenu
          theme={theme}
          name="Priya Raman"
          initial="K"
          statusText="Planning the spring timetable"
          defaultOpen={!params.has("closed")}
        />
      </div>
    </div>
  );
}
