// SPDX-License-Identifier: MIT
// From Rocket.Chat 9.1.0 (MIT); made standalone by Kesai Teardowns
//
// Demo for the Rocket.Chat create channel kit with the seed's fictional data, sized to the captured part.
// ?closed starts closed; ?host uses theme="host".
import { CreateChannelDialog } from "@/components/rocketchat-create-channel";

export default function RocketchatCreateChannelDemo() {
  const params = new URLSearchParams(location.search);
  const theme = params.has("host") ? "host" : "rocketchat";
  return (
    <div className="fixed inset-0 p-6 bg-white dark:bg-[#1f2329]">
      <CreateChannelDialog theme={theme} defaultOpen={!params.has("closed")} />
    </div>
  );
}
