// Plane's board on its own, straight on the page. Keys pressed on the page move one card, and what
// the board's live region says goes back to be shown there.
import { useEffect, useRef } from "react";
import { KanbanBoard } from "@/components/plane-kanban-board";
import { listen, tell } from "../frame";
import type { SceneProps } from "./index";
import { Take } from "./take";

/** The card the keys move until someone picks up another. */
const FIRST_CARD = "ORB-16";

export default function BoardScene({ theme }: SceneProps) {
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const board = root.current;
    if (!board) return;
    let current = FIRST_CARD;
    const region = board.querySelector('[aria-live="polite"]');
    const heard = new MutationObserver(() => {
      const text = region?.textContent?.trim();
      const picked = board.querySelector<HTMLElement>("[data-picked]")?.dataset.value;
      if (picked) current = picked;
      if (text) tell({ type: "say", scene: "board", text });
    });
    if (region) heard.observe(region, { childList: true, characterData: true, subtree: true });
    const stop = listen(({ press }) => {
      if (!press) return;
      const card = board.querySelector(`[data-value="${CSS.escape(current)}"] .kkb-card-link`);
      card?.dispatchEvent(
        new KeyboardEvent("keydown", { key: press, bubbles: true, cancelable: true }),
      );
    });
    return () => {
      heard.disconnect();
      stop();
    };
  }, []);
  return (
    <div ref={root} className="scene-board h-dvh">
      <Take part="plane/kanban-board" className="h-full">
        <KanbanBoard theme={theme} today="2026-12-07" />
      </Take>
    </div>
  );
}
