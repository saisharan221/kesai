// SPDX-License-Identifier: MIT
// From Umami v3.5.1 (MIT); made standalone by Kesai Teardowns
//
// Demo for the Umami website settings kit: the form panel where Umami's settings page puts it
// (448px in and 249px down on a wide screen, 800px wide; 12px in and 301px down on a phone),
// with the seed's Tidepool Docs. Save resolves after a moment and changes nothing.
import { WebsiteSettings } from "@/components/umami-website-settings";

const WEBSITE = {
  id: "00000000-0000-4000-8000-00000000a002",
  name: "Tidepool Docs",
  domain: "docs.tidepool.example",
};

export default function UmamiWebsiteSettingsDemo() {
  const params = new URLSearchParams(location.search);
  const theme = params.has("host") ? "host" : "umami";
  return (
    <div className="fixed inset-0 overflow-auto bg-[#fafafa] dark:bg-[#262626]">
      <div className="px-3 pt-[301px] pb-8 md:pt-[249px] md:pr-0 md:pl-[448px]">
        <WebsiteSettings
          theme={theme}
          website={WEBSITE}
          onSave={() => new Promise((r) => setTimeout(r, 300))}
          className="md:w-[800px]"
        />
      </div>
    </div>
  );
}
