// SPDX-License-Identifier: MIT
// From Rocket.Chat 9.1.0 (MIT); made standalone by Kesai Teardowns
//
// Demo for the Rocket.Chat composer kit with the seed's fictional data, sized to the captured part.
// ?closed starts closed; ?host uses theme="host".
import { MessageComposer } from "@/components/rocketchat-composer";

export default function RocketchatComposerDemo() {
  const params = new URLSearchParams(location.search);
  const theme = params.has("host") ? "host" : "rocketchat";
  return (
    <div className="fixed inset-0 flex items-end bg-white dark:bg-[#1f2329]">
      <div className="mx-6 mb-5 w-full max-w-[1112px] sm:max-[1439px]:mx-auto min-[1440px]:mr-0 min-[1440px]:ml-[304px]">
        <MessageComposer theme={theme} channel="dispatch" autoFocus={window.innerWidth > 640} />
      </div>
    </div>
  );
}
