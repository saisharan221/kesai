// SPDX-License-Identifier: MIT
// Behaviour modelled on Documenso (AGPL-3.0); no Documenso code
//
// Demo for the Documenso signature pad kit, written by the clean-room builder: a signing page
// with a made-up agreement and the signature field near its foot. The dialog is open on load
// (?closed: not). ?embed hides the page header. On a wide screen the page sits where a signing
// page shows its document (a third of the way across, 800 wide), so the margin around the open
// dialog looks like the original's.
import { DocumensoSignaturePad } from "@/components/documenso-signature-pad";

const LINES = [
  "1. Grant of licence. Jonah Bramwell grants Fernhill Press a non-exclusive licence to reproduce the twelve photographs listed in Schedule A in the Spring catalogue, in print and online.",
  "2. Term of the licence. The licence runs from 1 March to 31 August 2027 and covers one print run of up to 8,000 copies.",
  "3. Credit. Each photograph is credited “Photo: Jonah Bramwell” beside or beneath the image.",
];

export default function DocumensoSignaturePadDemo() {
  const params = new URLSearchParams(location.search);
  return (
    <div className="fixed inset-0 overflow-auto bg-white font-[Inter,ui-sans-serif,system-ui,sans-serif] text-[#0f172a] dark:bg-[#262626] dark:text-[#f7f7f7]">
      <header className="in-data-kesai-embed:hidden flex h-16 items-center justify-between border-b border-[#e2e8f0] px-6 dark:border-[#474747]">
        <p className="text-sm font-medium">Photography licence – Spring catalogue</p>
        <p className="text-sm text-[#64748b] dark:text-[#d9d9d9]">Signing as Jonah Bramwell</p>
      </header>
      <main className="mx-auto max-w-3xl p-4 sm:p-8 xl:mx-0 xl:max-w-none xl:pt-[60px] xl:pr-0 xl:pb-0 xl:pl-[480px]">
        <article className="rounded-lg border border-[#e2e8f0] bg-white p-6 shadow-sm sm:p-10 xl:min-h-[730px] xl:w-[800px] xl:rounded-none xl:border-0 xl:shadow-none dark:border-[#474747] dark:bg-[#2b2b2b] xl:dark:bg-[#4b4b4b]">
          <h1 className="mb-6 text-xl font-semibold">Photography licence – Spring catalogue</h1>
          <div className="space-y-4 text-sm leading-6 text-[#334155] dark:text-[#d9d9d9]">
            {LINES.map((l) => (
              <p key={l}>{l}</p>
            ))}
          </div>
          <div className="mt-10 flex flex-col items-start gap-2">
            <DocumensoSignaturePad defaultOpen={!params.has("closed")} />
            <p className="text-xs text-[#64748b] dark:text-[#d9d9d9]">Jonah Bramwell, Licensor</p>
          </div>
        </article>
      </main>
    </div>
  );
}
