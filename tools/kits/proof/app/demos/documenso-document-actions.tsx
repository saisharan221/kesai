// SPDX-License-Identifier: MIT
// Behaviour modelled on Documenso (AGPL-3.0); no Documenso code
//
// Demo for the Documenso document actions kit, written by the clean-room builder: the first row
// of a documents table (a draft) where the captures had it, the ⋯ near the right edge, so the
// open menu sits where the original's did. The menu is open on load (?closed: not). ?embed hides
// the page header. Choosing an item shows what ran under the table.
import { FileText, SquarePen } from "lucide-react";
import { useState } from "react";
import { DocumentActionsMenu, exampleDocument } from "@/components/documenso-document-actions";

const RECIPIENTS = [
  { initials: "JB", cls: "bg-[#f1f5f9] text-[#475569] dark:bg-[#e2e8f0] dark:text-[#334155]" },
  { initials: "IO", cls: "bg-[#f1f5f9] text-[#475569] dark:bg-[#e2e8f0] dark:text-[#334155]" },
  { initials: "SW", cls: "bg-[#f1f5f9] text-[#475569] dark:bg-[#e2e8f0] dark:text-[#334155]" },
  { initials: "TV", cls: "bg-[#ecfccb] text-[#3f6212]" },
];

export default function DocumensoDocumentActionsDemo() {
  const [params] = useState(() => new URLSearchParams(location.search));
  const [ran, setRan] = useState("");
  const muted = "text-[#64748b] dark:text-[#a3a3a3]";
  return (
    <div className="fixed inset-0 overflow-auto bg-white font-[Inter,ui-sans-serif,system-ui,sans-serif] text-[#0f172a] dark:bg-[#262626] dark:text-[#e6e6e6]">
      <header className="in-data-kesai-embed:hidden absolute inset-x-0 top-0 flex h-16 items-center border-b border-[#e2e8f0] px-6 dark:border-[#474747]">
        <p className="text-sm font-medium">Documents · Harbourline Studio</p>
      </header>
      <main className="mx-auto max-w-[1248px] px-4 pt-[626px] pb-16 sm:px-4 sm:pt-[495px]">
        <div className="overflow-hidden rounded-md border border-[#e2e8f0] dark:border-[#474747]">
          <div
            className={`flex h-[49px] items-center border-b border-[#e2e8f0] text-sm font-medium dark:border-[#474747] ${muted}`}
          >
            <span className="hidden w-[58px] shrink-0 sm:block" />
            <span className="hidden w-[174px] shrink-0 sm:block">Created</span>
            <span className="hidden w-[336px] shrink-0 sm:block">Title</span>
            <span className="hidden w-[155px] shrink-0 sm:block">Sender</span>
            <span className="hidden w-[161px] shrink-0 sm:block">Recipient</span>
            <span className="w-[160px] shrink-0 pl-12 sm:w-[145px] sm:pl-0">Status</span>
            <span className="hidden sm:block">Actions</span>
          </div>
          <div className="flex h-[72px] items-center text-sm font-medium">
            <span className="hidden w-[58px] shrink-0 sm:block" />
            <span className="hidden w-[174px] shrink-0 sm:block">12/7/2026, 3:56 AM</span>
            <span className="hidden w-[336px] shrink-0 sm:block">{exampleDocument.title}</span>
            <span className="hidden w-[155px] shrink-0 sm:block">Mara Quell</span>
            <span className="hidden w-[161px] shrink-0 sm:flex">
              {RECIPIENTS.map((r) => (
                <span
                  key={r.initials}
                  className={`-mr-3 grid size-9 place-items-center rounded-full border-2 border-white text-sm dark:border-[#262626] ${r.cls}`}
                >
                  {r.initials}
                </span>
              ))}
            </span>
            <span className="flex w-[160px] shrink-0 items-center gap-2 pl-12 sm:w-[145px] sm:pl-0">
              <FileText aria-hidden="true" className="size-4 text-[#eab308]" />
              Draft
            </span>
            <span className="ml-auto flex items-center gap-3 pr-2 sm:ml-0 sm:pr-0">
              <button
                type="button"
                className="inline-flex h-10 w-[128px] items-center justify-center gap-2 rounded-md bg-[#a2e771] text-sm font-medium text-[#0f172a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3f7a14]"
                onClick={() => setRan("Edit (row button)")}
              >
                <SquarePen aria-hidden="true" className="size-4" />
                Edit
              </button>
              <DocumentActionsMenu
                document={exampleDocument}
                defaultOpen={!params.has("closed")}
                onAction={(id) => setRan(id)}
              />
            </span>
          </div>
        </div>
        <p role="status" className={`mt-3 min-h-5 text-sm ${muted}`}>
          {ran && `Ran: ${ran}`}
        </p>
      </main>
    </div>
  );
}
