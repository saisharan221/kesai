// Demo for the Twenty kanban-board kit, written by the clean-room builder (no Twenty code): a
// plain Opportunities page around the board (a 220px left column, a 48px top bar, a 40px view
// bar) so the board lands at x 229, y 88 on 1440×900, and at x 9, y 95 on a phone. A card's
// title fires kesai:run instead of navigating; moves live in local state. ?bare renders
// <KanbanBoard /> with no props; ?host uses theme="host".
import {
  IconChevronDown,
  IconHome,
  IconLayoutKanban,
  IconMessageCirclePlus,
  IconPlus,
  IconSearch,
  IconTargetArrow,
} from "@tabler/icons-react";
import { useEffect, useState } from "react";
import { KanbanBoard } from "@/components/twenty-kanban-board";

function usePhone() {
  const [phone, setPhone] = useState(() => window.matchMedia("(max-width: 767.98px)").matches);
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 767.98px)");
    const update = () => setPhone(mq.matches);
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return phone;
}

const LINE = "border-[#ebebeb] dark:border-[#222]";
const MUTED = "text-[#6e6e6e] dark:text-[#8f8f8f]";

export default function TwentyKanbanBoardDemo() {
  const params = new URLSearchParams(location.search);
  const theme = params.has("host") ? "host" : "twenty";
  const phone = usePhone();
  const [last, setLast] = useState<string | null>(null);
  return (
    <div className="fixed inset-0 overflow-hidden bg-[#f1f1f1] text-[13px] text-[#333] dark:bg-[#1d1d1d] dark:text-[#ebebeb]">
      <main
        className={`absolute inset-y-0 right-0 bg-white dark:bg-[#171717] ${phone ? "left-0" : `left-[220px] border-l ${LINE}`}`}
      >
        <header
          className={`flex items-center gap-2 border-b px-3 font-medium ${LINE} ${phone ? "h-[52px] text-[15px]" : "h-12"}`}
        >
          <IconTargetArrow size={16} stroke={2} className="text-[#dd3e42]" aria-hidden="true" />
          <h1>Opportunities</h1>
          {last && (
            <span className={`in-data-kesai-embed:hidden ml-3 font-normal ${MUTED}`}>
              Last: {last}
            </span>
          )}
          <span className="ml-auto flex h-6 items-center gap-1 rounded-md bg-[#3e63dd] px-2 text-white">
            <IconPlus size={14} stroke={2} aria-hidden="true" />
            {!phone && "Create"}
          </span>
        </header>
        <div
          className={`flex items-center gap-1.5 px-3 ${phone ? "h-[43px] text-[14px]" : "h-10"}`}
        >
          <IconLayoutKanban size={16} stroke={1.6} className={MUTED} aria-hidden="true" />
          <span className="font-medium">By Stage</span>
          <span className={MUTED}>· 14</span>
          <IconChevronDown size={14} stroke={1.6} className={MUTED} aria-hidden="true" />
          <span className={`ml-auto flex gap-4 ${MUTED}`}>
            <span>Filter</span>
            <span>Sort</span>
            <span>Options</span>
          </span>
        </div>
      </main>
      <div
        className={
          phone
            ? "absolute top-[95px] right-0 bottom-2 left-[9px]"
            : "absolute top-[88px] right-0 bottom-2 left-[229px]"
        }
      >
        {params.has("bare") ? (
          <KanbanBoard theme={theme} />
        ) : (
          <KanbanBoard
            theme={theme}
            onOpen={(card) => setLast(card.title)}
            onRun={(value) => setLast(value)}
          />
        )}
      </div>
      {phone && (
        <div className="absolute bottom-[13px] left-[14px] flex h-[53px] w-[146px] items-center justify-around rounded-full bg-white shadow-[0_2px_12px_rgba(0,0,0,0.12)] dark:bg-[#1d1d1d]">
          <IconHome size={20} stroke={1.6} aria-hidden="true" />
          <IconSearch size={20} stroke={1.6} aria-hidden="true" />
          <IconMessageCirclePlus size={20} stroke={1.6} aria-hidden="true" />
        </div>
      )}
    </div>
  );
}
