// SPDX-License-Identifier: MIT
// Behaviour modelled on Documenso (AGPL-3.0); no Documenso code
//
// Demo for the Documenso send dialog kit, written by the clean-room builder: a simplified
// document editor (a header with the title, a Draft badge and the green Send Document button,
// and a quiet page behind it) with the dialog open over it on load (?closed: not). After Send a
// status line says what went out; ?embed hides that line (the demo's own chrome).
import { useState } from "react";
import { DocumensoSendDialog } from "@/components/documenso-send-dialog";

const STEPS = ["Document & Recipients", "Add Fields", "Preview"];

export default function DocumensoSendDialogDemo() {
  const params = new URLSearchParams(location.search);
  const [status, setStatus] = useState("");
  return (
    <div className="fixed inset-0 overflow-auto bg-white font-[Inter,ui-sans-serif,system-ui,sans-serif] text-[#0f172a] dark:bg-[#262626] dark:text-[#f7f7f7]">
      <header className="flex h-[58px] items-center gap-4 border-b border-[#e2e8f0] bg-white px-4 sm:px-6 dark:border-[#474747] dark:bg-[#262626]">
        <p className="min-w-0 truncate text-sm font-medium">
          Venue hire agreement – Saltmarsh Hall
        </p>
        <span className="hidden rounded-md border border-[#fde68a] bg-[#fffbeb] px-2 py-0.5 text-xs font-medium text-[#92400e] sm:inline dark:border-[#78350f] dark:bg-[#451a03] dark:text-[#fcd34d]">
          Draft
        </span>
        <div className="ml-auto flex-none">
          <DocumensoSendDialog
            defaultOpen={!params.has("closed")}
            onSend={(v) =>
              setStatus(
                v.method === "email"
                  ? `Sent by email${v.replyTo ? `, replies to ${v.replyTo}` : ""}.`
                  : "Sent without email: share the signing links yourself.",
              )
            }
          />
        </div>
      </header>
      <div className="flex min-h-[calc(100%-58px)]">
        <aside className="hidden w-[308px] flex-none border-r border-[#e2e8f0] p-4 lg:block dark:border-[#474747]">
          <p className="mb-4 text-sm font-medium">Document Editor</p>
          <ul className="space-y-3">
            {STEPS.map((s, i) => (
              <li
                key={s}
                className={`rounded-lg border p-4 text-sm ${i === 0 ? "border-[#bbf7d0] bg-[#f0fdf4] dark:border-[#365314] dark:bg-[#1a2e05]" : "border-[#e2e8f0] dark:border-[#474747]"}`}
              >
                {s}
              </li>
            ))}
          </ul>
        </aside>
        <main className="flex-1 bg-[#f8fafc] p-4 sm:p-8 lg:px-[140px] lg:pt-[60px] dark:bg-[#202020]">
          <section className="rounded-lg border border-[#e2e8f0] bg-white p-6 dark:border-[#474747] dark:bg-[#262626]">
            <h1 className="text-lg font-semibold">Documents</h1>
            <p className="mt-1 text-sm text-[#64748b] dark:text-[#d9d9d9]">
              Venue hire agreement – Saltmarsh Hall.pdf
            </p>
            <div className="mt-6 h-[300px] rounded-md border border-dashed border-[#e2e8f0] dark:border-[#474747]" />
          </section>
          <p
            role="status"
            className="in-data-kesai-embed:hidden mt-3 min-h-5 text-sm text-[#64748b] dark:text-[#d9d9d9]"
          >
            {status}
          </p>
        </main>
      </div>
    </div>
  );
}
