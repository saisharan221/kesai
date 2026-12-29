// A sprint board in a project tracker: Plane's kanban board, rebuilt from a written spec, on a
// made-up mobile team. The sidebar and top bars are plain page.
import {
  Bell,
  BriefcaseBusiness,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  CircleDashed,
  Columns3,
  FileText,
  House,
  Layers,
  List,
  ListFilter,
  PencilLine,
  Search,
  SquareStack,
  Table2,
  UserRound,
} from "lucide-react";
import { KanbanBoard } from "@/components/plane-kanban-board";
import type { SceneProps } from "./index";
import { Take } from "./take";

const LINE = "border-[#e6e7e9] dark:border-[#26282a]";
const MUTED = "text-[#6d7078] dark:text-[#8b8f97]";

const TOP = [
  { label: "Home", icon: House },
  { label: "Drafts", icon: PencilLine },
  { label: "Your work", icon: UserRound },
];
const PROJECT = [
  { label: "Work items", icon: SquareStack, current: true },
  { label: "Cycles", icon: CircleDashed },
  { label: "Modules", icon: Layers },
  { label: "Pages", icon: FileText },
];

function Row({
  label,
  icon: Icon,
  current,
}: {
  label: string;
  icon: typeof House;
  current?: boolean;
}) {
  return (
    <span
      className={`flex h-8 items-center gap-2 rounded-md px-2 font-medium ${current ? "bg-[#eceef0] dark:bg-[#26282a]" : ""}`}
    >
      <Icon aria-hidden className={`size-4 ${MUTED}`} strokeWidth={1.75} />
      {label}
    </span>
  );
}

export default function ProjectsScene({ theme }: SceneProps) {
  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-[#f3f4f5] font-[Inter_Variable] text-[13px] text-[#1f2124] antialiased dark:bg-[#0e0f10] dark:text-[#e4e6e9]">
      <header className="hidden h-11 shrink-0 items-center gap-3 px-4 md:flex">
        <span className="flex items-center gap-2 font-medium">
          <span className="grid size-5 place-items-center rounded bg-[#1c7c43] font-semibold text-[10px] text-white">
            F
          </span>
          Fernhill Labs
          <ChevronDown aria-hidden className={`size-3.5 ${MUTED}`} />
        </span>
        <span
          className={`mx-auto flex h-7 w-[300px] items-center gap-2 rounded-md border bg-white px-2.5 dark:bg-[#17181a] ${LINE} ${MUTED}`}
        >
          <Search aria-hidden className="size-3.5" />
          Search
        </span>
        <Bell aria-hidden className={`size-4 ${MUTED}`} strokeWidth={1.75} />
        <span className="grid size-6 place-items-center rounded-full bg-[#b4231f] font-medium text-[11px] text-white">
          M
        </span>
      </header>
      <div
        className={`flex min-h-0 flex-1 overflow-hidden bg-white md:mx-2 md:rounded-t-lg md:border md:border-b-0 dark:bg-[#141516] ${LINE}`}
      >
        <aside className={`hidden w-[196px] shrink-0 border-r px-2.5 py-3 lg:block ${LINE}`}>
          <p className="px-2 pb-3 font-semibold text-sm">Projects</p>
          {TOP.map((item) => (
            <Row key={item.label} {...item} />
          ))}
          <p className={`flex items-center justify-between px-2 pt-5 pb-1.5 font-medium ${MUTED}`}>
            Your projects
            <ChevronDown aria-hidden className="size-3.5" />
          </p>
          <Row label="Lantern Docs" icon={BriefcaseBusiness} />
          <Row label="Orbit Mobile" icon={BriefcaseBusiness} />
          <div className={`mt-0.5 ml-4 border-l pl-2 ${LINE}`}>
            {PROJECT.map((item) => (
              <Row key={item.label} {...item} />
            ))}
          </div>
        </aside>
        <div className="flex min-w-0 flex-1 flex-col">
          <div className={`flex h-12 shrink-0 items-center gap-2 border-b px-4 ${LINE}`}>
            <span className={`hidden sm:inline ${MUTED}`}>Orbit Mobile</span>
            <ChevronRight aria-hidden className={`hidden size-3.5 sm:block ${MUTED}`} />
            <h1 className="font-medium">Work items</h1>
            <span className="rounded bg-[#e2effb] px-1.5 py-0.5 font-medium text-[#0b5fa5] text-[11px] dark:bg-[#12304a] dark:text-[#7cc0f5]">
              18
            </span>
            <span
              className={`ml-auto hidden items-center gap-0.5 rounded-md bg-[#f0f1f2] p-0.5 md:flex dark:bg-[#1f2123] ${MUTED}`}
            >
              {[List, Columns3, CalendarDays, Table2].map((Icon, i) => (
                <span
                  key={Icon.displayName ?? i}
                  className={`grid size-6 place-items-center rounded ${i === 1 ? "bg-white text-[#1f2124] shadow-sm dark:bg-[#33363a] dark:text-white" : ""}`}
                >
                  <Icon aria-hidden className="size-3.5" />
                </span>
              ))}
            </span>
            <span
              className={`hidden size-7 place-items-center rounded-md border sm:grid ${LINE} ${MUTED}`}
            >
              <ListFilter aria-hidden className="size-3.5" />
            </span>
            <span className="flex h-7 items-center rounded-md bg-[#0b76c5] px-2.5 font-medium text-white max-md:ml-auto">
              Add work item
            </span>
          </div>
          <Take part="plane/kanban-board" className="min-h-0 flex-1">
            <KanbanBoard
              theme={theme}
              today="2026-12-07"
              onMove={() => {}}
              onOpen={() => {}}
              onAdd={() => {}}
              onAction={() => {}}
            />
          </Take>
        </div>
      </div>
    </div>
  );
}
