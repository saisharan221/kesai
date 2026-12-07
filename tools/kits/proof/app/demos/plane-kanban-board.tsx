// Demo for the Plane kanban-board kit, written by the clean-room builder (no Plane code): the
// board alone, filling the page (1172×802 at a 1440×900 capture; on a phone one column shows
// and the board scrolls sideways). Proof-app params: ?theme=dark|light (App sets `.dark` on
// <html>). The example "today" is pinned so the due-date colours match the capture.

import { useEffect, useState } from "react";

import { KanbanBoard } from "@/components/plane-kanban-board";

/** Follows the `.dark` class App.tsx puts on <html>, so the kit gets an explicit theme. */
function useHtmlTheme(): "light" | "dark" {
  const read = (): "light" | "dark" =>
    document.documentElement.classList.contains("dark") ? "dark" : "light";
  const [theme, setTheme] = useState(read);
  useEffect(() => {
    const observer = new MutationObserver(() => setTheme(read()));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
    setTheme(read());
    return () => observer.disconnect();
  }, []);
  return theme;
}

export default function PlaneKanbanBoardDemo() {
  const theme = useHtmlTheme();
  return (
    <div className="h-dvh w-full overflow-hidden md:h-[802px] md:w-[1172px]">
      <KanbanBoard
        theme={theme}
        today="2026-12-07"
        onMove={(cardId, columnId, index) =>
          console.log("[kanban-board] move", cardId, "→", columnId, index)
        }
        onOpen={(cardId) => console.log("[kanban-board] open", cardId)}
        onAdd={(columnId) => console.log("[kanban-board] add in", columnId)}
        onAction={(cardId) => console.log("[kanban-board] actions", cardId)}
      />
    </div>
  );
}
