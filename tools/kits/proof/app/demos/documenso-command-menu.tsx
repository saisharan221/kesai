// SPDX-License-Identifier: MIT
// Behaviour modelled on Documenso (AGPL-3.0); no Documenso code
//
// Demo for the Documenso command menu kit, written by the clean-room builder: a plain page
// header with the Search button at the top centre and a made-up documents list behind, with the
// menu open on load (?closed: not). ?embed hides the page body, keeping the header strip.
import { DocumensoCommandMenu } from "@/components/documenso-command-menu";

const ROWS = [
  ["Venue hire agreement – Saltmarsh Hall", "Pending"],
  ["Photography licence – Spring catalogue", "Completed"],
  ["Freelance services contract – R. Achterberg", "Draft"],
  ["Workshop booking terms", "Pending"],
  ["Studio lease renewal 2027", "Draft"],
  ["Mutual NDA – Copperleaf Labs", "Completed"],
];

export default function DocumensoCommandMenuDemo() {
  const params = new URLSearchParams(location.search);
  return (
    <div className="fixed inset-0 overflow-auto bg-white font-[Inter,ui-sans-serif,system-ui,sans-serif] text-[#0f172a] dark:bg-[#262626] dark:text-[#f7f7f7]">
      <header className="flex h-16 items-center justify-center border-b border-[#e2e8f0] bg-white px-4 dark:border-[#474747] dark:bg-[#262626]">
        <DocumensoCommandMenu defaultOpen={!params.has("closed")} />
      </header>
      <main className="in-data-kesai-embed:hidden mx-auto max-w-[968px] px-4 pt-10 sm:px-8">
        <h1 className="mb-6 text-2xl font-semibold">Documents</h1>
        <ul className="divide-y divide-[#e2e8f0] rounded-lg border border-[#e2e8f0] dark:divide-[#474747] dark:border-[#474747]">
          {ROWS.map(([title, status]) => (
            <li key={title} className="flex items-center justify-between px-4 py-4 text-sm">
              <span className="font-medium">{title}</span>
              <span className="text-[#64748b] dark:text-[#d9d9d9]">{status}</span>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}
