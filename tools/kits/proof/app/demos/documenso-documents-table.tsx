// SPDX-License-Identifier: MIT
// Behaviour modelled on Documenso (AGPL-3.0); no Documenso code
//
// Demo for the Documenso documents table kit, written by the clean-room builder: the table on
// the page background, 1216 wide and centred at 1440 (112px each side), with a "Documents"
// heading above it. ?embed hides the heading.
import { DocumensoDocumentsTable } from "@/components/documenso-documents-table";

export default function DocumensoDocumentsTableDemo() {
  return (
    <div className="fixed inset-0 overflow-auto bg-white text-[#0f172a] dark:bg-[#262626] dark:text-[#f7f7f7]">
      <main className="mx-auto max-w-[1248px] px-4 pt-8 pb-28 sm:pt-12">
        <h1 className="in-data-kesai-embed:hidden mb-6 font-[Inter,ui-sans-serif,system-ui,sans-serif] text-2xl font-semibold tracking-tight">
          Documents
        </h1>
        <DocumensoDocumentsTable />
      </main>
    </div>
  );
}
