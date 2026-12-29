// The Opportunities board in a CRM: Twenty's navigation drawer and kanban board, rebuilt from a
// written spec, on made-up deals. The two bars above the board are plain page.
import {
  IconChevronDown,
  IconDotsVertical,
  IconLayoutKanban,
  IconPlus,
  IconTargetArrow,
} from "@tabler/icons-react";
import { useState } from "react";
import { KanbanBoard } from "@/components/twenty-kanban-board";
import { defaultBoardCards } from "@/components/twenty-kanban-board-data";
import { NavigationDrawer } from "@/components/twenty-navigation-drawer";
import { Take } from "./take";

const OWNERS = ["Mara Quillon", "Tomas Reyes", "Ines Varga", "Priya Nair"];
const CARDS = defaultBoardCards.map((card, i) => ({
  ...card,
  createdBy: OWNERS[i % OWNERS.length],
}));

const LINE = "border-[#ebebeb] dark:border-[#222]";
const MUTED = "text-[#6e6e6e] dark:text-[#8f8f8f]";

export default function CrmScene() {
  const [current, setCurrent] = useState("opportunities");
  return (
    <div className="flex h-dvh overflow-hidden bg-[#f1f1f1] font-[Inter_Variable] text-[13px] text-[#333] antialiased dark:bg-[#1d1d1d] dark:text-[#ebebeb]">
      <Take part="twenty/navigation-drawer" className="hidden h-full shrink-0 md:block">
        <NavigationDrawer
          workspace={{ name: "Northstar" }}
          current={current}
          onCurrentChange={setCurrent}
          onNavigate={() => {}}
          onRun={() => {}}
        />
      </Take>
      <main className={`flex min-w-0 flex-1 flex-col border-l bg-white dark:bg-[#171717] ${LINE}`}>
        <header className={`flex h-12 shrink-0 items-center gap-2 border-b px-3 ${LINE}`}>
          <IconTargetArrow size={16} stroke={2} className="text-[#dd3e42]" aria-hidden="true" />
          <h1 className="font-medium">Opportunities</h1>
          <span className="ml-auto flex h-6 items-center gap-1 rounded bg-[#3e63dd] px-2 font-medium text-white">
            <IconPlus size={14} stroke={2} aria-hidden="true" />
            Create
          </span>
          <span className={`flex size-6 items-center justify-center rounded border ${LINE}`}>
            <IconDotsVertical size={14} aria-hidden="true" />
          </span>
        </header>
        <div className="flex h-10 shrink-0 items-center gap-1.5 px-3">
          <IconLayoutKanban size={16} stroke={1.6} className={MUTED} aria-hidden="true" />
          <span className="font-medium">By stage</span>
          <IconChevronDown size={14} stroke={1.6} className={MUTED} aria-hidden="true" />
          <span className={`ml-auto flex gap-4 ${MUTED}`}>
            <span>Filter</span>
            <span>Sort</span>
            <span>Options</span>
          </span>
        </div>
        <Take part="twenty/kanban-board" className="ml-2 min-h-0 flex-1">
          <KanbanBoard cards={CARDS} onOpen={() => {}} onRun={() => {}} />
        </Take>
      </main>
    </div>
  );
}
