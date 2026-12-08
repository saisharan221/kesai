// SPDX-License-Identifier: MIT
// From Rocket.Chat 9.1.0 (MIT); made standalone by Kesai Teardowns
//
// Demo for the Rocket.Chat message actions kit with the seed's fictional data, sized to the captured part.
// ?closed starts closed; ?host uses theme="host".
import { MessageActions } from "@/components/rocketchat-message-actions";

export default function RocketchatMessageActionsDemo() {
  const params = new URLSearchParams(location.search);
  const theme = params.has("host") ? "host" : "rocketchat";
  return (
    <div className="fixed inset-0 bg-white dark:bg-[#1f2329]">
      <div className="absolute top-6 left-1/2 ml-[74px] min-[1440px]:top-[248px] min-[1440px]:ml-[669px]">
        <MessageActions theme={theme} defaultOpen={!params.has("closed")} />
      </div>
    </div>
  );
}
