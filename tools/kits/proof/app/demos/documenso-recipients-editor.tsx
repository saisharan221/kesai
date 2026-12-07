// SPDX-License-Identifier: MIT
// Behaviour modelled on Documenso (AGPL-3.0); no Documenso code
//
// Demo for the Documenso recipients editor kit, written by the clean-room builder: the card alone
// on the page, 832 wide and centred, as in a document editor's first step. Nothing saves; the
// sparkle button shows a short note. ?embed hides the page header.
import { useState } from "react";
import { DocumensoRecipientsEditor } from "@/components/documenso-recipients-editor";

export default function DocumensoRecipientsEditorDemo() {
  const [note, setNote] = useState("");
  return (
    <div className="fixed inset-0 overflow-auto bg-white font-[Inter,ui-sans-serif,system-ui,sans-serif] text-[#0f172a] dark:bg-[#1f1f1f] dark:text-[#f7f7f7]">
      <header className="in-data-kesai-embed:hidden flex h-16 items-center border-b border-[#e2e8f0] px-6 dark:border-[#474747]">
        <p className="text-sm font-medium">Venue hire agreement – Saltmarsh Hall</p>
      </header>
      <main className="mx-auto max-w-[864px] px-4 pt-12 pb-12">
        <DocumensoRecipientsEditor
          onSuggest={() => setNote("No suggestions yet: add recipients by hand.")}
        />
        <p role="status" className="mt-3 min-h-5 text-sm text-[#64748b] dark:text-[#d9d9d9]">
          {note}
        </p>
      </main>
    </div>
  );
}
