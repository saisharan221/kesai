// A page in a team wiki: Docmost's space switcher, page tree, formatting toolbar and comment
// thread, rebuilt from a written spec, on a made-up harbour crew. The page itself is plain text.
import { Bell, Ellipsis, House, Plus, Search, Settings } from "lucide-react";
import { useState } from "react";
import { CommentThread } from "@/components/docmost-comment-thread";
import { FormattingToolbar } from "@/components/docmost-formatting-toolbar";
import { PageTree } from "@/components/docmost-page-tree";
import { SpaceSwitcher } from "@/components/docmost-space-switcher";
import { Take } from "./take";

const LINE = "border-[#e6e8eb] dark:border-[#2e2e2e]";
const MUTED = "text-[#6b7280] dark:text-[#9a9a9a]";
const COMMENTS = [
  {
    author: "Mara Quillon",
    time: "Yesterday",
    text: "Should the radio check move before the pontoon walk?",
  },
  { author: "Teodor Vask", time: "2 hours ago", text: "Yes, the office is staffed from seven." },
  { author: "Wren Hallowell", time: "12 minutes ago", text: "I will update the order today." },
];
const FEES = [
  ["Under 8 m", "18", "96"],
  ["8 to 11 m", "26", "140"],
  ["Over 11 m", "34", "188"],
];

export default function DocsScene() {
  const [bold, setBold] = useState(true);
  return (
    <div className="flex h-dvh overflow-hidden bg-white font-[Inter_Variable] text-[#1f2328] text-sm antialiased dark:bg-[#1a1a1a] dark:text-[#d6d6d6]">
      <aside
        className={`hidden w-[264px] shrink-0 border-r bg-[#f7f8f9] px-2 py-3 md:block dark:bg-[#1f1f1f] ${LINE}`}
      >
        <Take part="docmost/space-switcher">
          <SpaceSwitcher />
        </Take>
        <div className={`mt-2 border-b pb-3 ${LINE}`}>
          {[
            [House, "Overview"],
            [Search, "Search"],
            [Settings, "Space settings"],
            [Plus, "New page"],
          ].map(([Icon, label]) => {
            const I = Icon as typeof House;
            return (
              <span key={label as string} className="flex h-8 items-center gap-3 px-2">
                <I aria-hidden className={`size-4 ${MUTED}`} strokeWidth={1.75} />
                {label as string}
              </span>
            );
          })}
        </div>
        <p className={`px-2 pt-3 pb-1 text-xs ${MUTED}`}>Pages</p>
        <Take part="docmost/page-tree">
          <PageTree onOpen={() => {}} onMenu={() => {}} onAddChild={() => {}} />
        </Take>
      </aside>
      <main className="flex min-w-0 flex-1 flex-col">
        <header className={`flex h-12 shrink-0 items-center gap-4 border-b px-5 ${LINE}`}>
          <span className="font-medium">Harbour handbook</span>
          <span className={`ml-auto ${MUTED}`}>Share</span>
          <Bell aria-hidden className={`size-4 ${MUTED}`} strokeWidth={1.75} />
          <Ellipsis aria-hidden className={`size-4 ${MUTED}`} />
        </header>
        <div className="grid min-h-0 flex-1 overflow-y-auto lg:grid-cols-[minmax(0,1fr)_319px]">
          <article className="relative mx-auto w-full max-w-[560px] px-5 pt-10 pb-10 text-[15px] leading-6">
            <h1 className="font-bold text-[34px] leading-10 tracking-tight">Harbour handbook</h1>
            <p className={`mt-3 text-sm ${MUTED}`}>By Mara Quillon, edited today</p>
            <div className="relative mt-6 sm:mt-17">
              <Take
                part="docmost/formatting-toolbar"
                className="absolute -top-12 left-0 hidden sm:block"
              >
                <FormattingToolbar
                  value={bold ? ["bold"] : []}
                  onValueChange={(marks) => setBold(marks.includes("bold"))}
                  onAction={() => {}}
                  blockType="Text"
                />
              </Take>
              <p>
                <span
                  className={`box-decoration-clone rounded-[2px] bg-[#cfe3fd] py-0.5 dark:bg-[#1f4a7d] ${bold ? "font-semibold" : ""}`}
                >
                  Everything the crew needs to open, run and close the harbour.
                </span>{" "}
                Update this page when the routine changes.
              </p>
            </div>
            <h2 className="mt-8 font-semibold text-xl">Before opening</h2>
            <ul className="mt-3 list-disc space-y-1.5 pl-5">
              <li>Walk the pontoon and check the cleats</li>
              <li>Charge both handheld radios</li>
              <li>Post the forecast on the board</li>
            </ul>
            <h2 className="mt-8 font-semibold text-xl">Berth fees</h2>
            <table className="mt-3 w-full border-collapse text-left text-sm">
              <thead>
                <tr className="bg-[#f3f4f6] dark:bg-[#262626]">
                  {["Boat length", "Per night", "Per week"].map((h) => (
                    <th key={h} className={`border px-3 py-2 font-semibold ${LINE}`}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {FEES.map((r) => (
                  <tr key={r[0]}>
                    {r.map((c) => (
                      <td key={c} className={`border px-3 py-2 ${LINE}`}>
                        {c}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </article>
          <aside className={`hidden border-l px-4 pt-6 lg:block ${LINE}`}>
            <p className="pb-4 font-medium">Comments</p>
            <Take part="docmost/comment-thread">
              <CommentThread comments={COMMENTS} author="Mara Quillon" />
            </Take>
          </aside>
        </div>
      </main>
    </div>
  );
}
