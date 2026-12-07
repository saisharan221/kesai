// SPDX-License-Identifier: MIT
// Behaviour modelled on Documenso (AGPL-3.0); no Documenso code
//
// Demo for the Documenso status filter kit, written by the clean-room builder: the filter row of a
// documents page (search field, Status, Sender, Period) over a short table of made-up documents
// that the ticked statuses filter. The Status list is open on load (?closed: not). ?embed hides
// the page header.
import { Calendar, ChevronDown, User } from "lucide-react";
import { useState } from "react";
import { DocumensoStatusFilter } from "@/components/documenso-status-filter";

const DOCS = [
  { title: "Venue hire agreement – Saltmarsh Hall", status: "draft", label: "Draft" },
  { title: "Photography licence – Spring catalogue", status: "pending", label: "Pending" },
  { title: "Freelance services contract – R. Achterberg", status: "pending", label: "Pending" },
  { title: "Workshop booking terms", status: "draft", label: "Draft" },
  { title: "Studio lease renewal 2027", status: "rejected", label: "Rejected" },
  { title: "Equipment loan form", status: "completed", label: "Completed" },
  { title: "Gallery consignment note", status: "pending", label: "Pending" },
  { title: "Print run sign-off", status: "completed", label: "Completed" },
];

const DASHED =
  "inline-flex h-10 items-center gap-2 rounded-md border border-dashed border-[#e2e8f0] px-4 text-sm font-medium text-[#64748b] dark:border-[#474747] dark:text-[#d9d9d9]";

export default function DocumensoStatusFilterDemo() {
  const params = new URLSearchParams(location.search);
  const [statuses, setStatuses] = useState<string[]>([]);
  const rows = statuses.length ? DOCS.filter((d) => statuses.includes(d.status)) : DOCS;
  return (
    <div className="fixed inset-0 overflow-auto bg-white font-[Inter,ui-sans-serif,system-ui,sans-serif] text-[#0f172a] dark:bg-[#262626] dark:text-[#f7f7f7]">
      <header className="in-data-kesai-embed:hidden flex h-16 items-center border-b border-[#e2e8f0] px-6 dark:border-[#474747]">
        <p className="text-sm font-medium">Harbourline Studio – Documents</p>
      </header>
      <main className="mx-auto max-w-[1216px] px-4 pt-8 pb-12 sm:px-8">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-4">
          <input
            type="search"
            aria-label="Search documents"
            placeholder="Search documents..."
            className="h-10 w-56 rounded-md border border-[#e2e8f0] bg-transparent px-3 text-sm placeholder:text-[#94a3b8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3f7a14] dark:border-[#474747] dark:placeholder:text-[#a3a3a3] dark:focus-visible:outline-[#a2e771]"
          />
          <DocumensoStatusFilter
            defaultOpen={!params.has("closed")}
            value={statuses}
            onChange={setStatuses}
          />
          <span className={DASHED} aria-hidden="true">
            <User className="size-4" />
            Sender
            <ChevronDown className="size-4 opacity-50" />
          </span>
          <span className={DASHED} aria-hidden="true">
            <Calendar className="size-4" />
            Period
            <ChevronDown className="size-4 opacity-50" />
          </span>
        </div>
        <div className="mt-6 overflow-hidden rounded-md border border-[#e2e8f0] dark:border-[#474747]">
          <table className="w-full text-left text-sm">
            <thead className="text-[#64748b] dark:text-[#d9d9d9]">
              <tr>
                <th className="h-12 px-4 font-medium">Title</th>
                <th className="h-12 px-4 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((d) => (
                <tr key={d.title} className="border-t border-[#e2e8f0] dark:border-[#474747]">
                  <td className="h-14 px-4 font-medium">{d.title}</td>
                  <td className="h-14 px-4">{d.label}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}
