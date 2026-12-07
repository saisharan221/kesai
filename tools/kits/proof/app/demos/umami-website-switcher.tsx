// SPDX-License-Identifier: MIT
// From Umami v3.5.1 (MIT); made standalone by Kesai Teardowns
//
// Demo for the Umami website switcher kit: the switcher where Umami puts it (554px from the left,
// 8px down, on a wide screen; 102px in and 68px down on a phone), so the list opens where Umami's
// does. Umami's seed
// websites, Tidepool Docs current. The list is open on load (?closed: not); ?host uses
// theme="host".
import { useState } from "react";
import { WebsiteSwitcher } from "@/components/umami-website-switcher";

const WEBSITES = [
  { id: "brightmoor", name: "Brightmoor Shop" },
  { id: "fernway", name: "Fernway Journal" },
  { id: "tidepool", name: "Tidepool Docs" },
];

export default function UmamiWebsiteSwitcherDemo() {
  const params = new URLSearchParams(location.search);
  const theme = params.has("host") ? "host" : "umami";
  const [websiteId, setWebsiteId] = useState("tidepool");
  return (
    <div className="fixed inset-0 bg-[#fafafa] dark:bg-[#262626]">
      <div className="pt-[68px] pl-[102px] md:pt-2 md:pl-[554px]">
        <WebsiteSwitcher
          theme={theme}
          websites={WEBSITES}
          websiteId={websiteId}
          onChange={setWebsiteId}
          defaultOpen={!params.has("closed")}
        />
      </div>
    </div>
  );
}
