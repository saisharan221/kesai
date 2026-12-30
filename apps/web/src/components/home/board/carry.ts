// Moves the board's cards like paper. The board takes a card out of one place and puts it in
// another. Here a copy of the card is picked up, carried after it on a spring and laid down there,
// and the cards around it make room.

/** How hard a card is pulled to its place and how much of its speed it loses: in the hand, laid
    down, and how it turns. */
const HELD = { pull: 170, slows: 21 };
const LAID = { pull: 380, slows: 36 };
const TURNS = { pull: 150, slows: 13 };
/** How high it is held (px), and how far it leans at most (degrees), in the hand and laid down. */
const LIFT = 14;
const LEAN = { held: 7, laid: 1.8 };
const ROOM: KeyframeAnimationOptions = { duration: 300, easing: "cubic-bezier(0.22, 1, 0.36, 1)" };

interface Spring {
  at: number;
  speed: number;
}
const follow = (s: Spring, to: number, { pull, slows }: typeof HELD, dt: number) => {
  s.speed += (pull * (to - s.at) - slows * s.speed) * dt;
  s.at += s.speed * dt;
};
const still = (s: Spring, to: number, near: number) =>
  Math.abs(s.at - to) < near && Math.abs(s.speed) < near * 12;

interface Carried {
  id: string;
  el: HTMLElement;
  x: Spring;
  y: Spring;
  high: Spring;
  turn: Spring;
  /** On its way down, into its place. */
  laid: boolean;
}

/** Follows what happens on the board. `air` is a layer above it that nothing is cut off by. */
export function carry(board: HTMLElement, air: HTMLElement): () => void {
  const places = new Map<string, { column?: string; y: number }>();
  let held: Carried | undefined;
  /** The card a pointer let go of, and where. */
  let dropped: { id: string; el: Element; x: number; y: number; w: number } | undefined;
  let [frame, last] = [0, 0];

  const find = (id: string) =>
    board.querySelector<HTMLElement>(`[data-kesai-item][data-value="${CSS.escape(id)}"]`);

  const putAway = () => {
    if (!held) return;
    find(held.id)?.removeAttribute("data-landing");
    held.el.remove();
    held = undefined;
  };

  const step = (now: number) => {
    frame = 0;
    const slot = held && find(held.id);
    if (!held || !slot) return putAway();
    const dt = Math.min((now - last) / 1000, 0.032) / 2;
    last = now;
    const [a, b] = [slot.getBoundingClientRect(), air.getBoundingClientRect()];
    const [x, y, high] = [a.left - b.left, a.top - b.top, held.laid ? 0 : 1];
    const how = held.laid ? LAID : HELD;
    const most = held.laid ? LEAN.laid : LEAN.held;
    for (let i = 0; i < 2; i++) {
      follow(held.x, x, how, dt);
      follow(held.y, y, how, dt);
      follow(held.high, high, how, dt);
      const lean = Math.min(Math.max(held.x.speed * 0.008, -most), most);
      follow(held.turn, lean - 1.6 * high, TURNS, dt);
    }
    const { el } = held;
    el.style.transform = `translate(${held.x.at}px, ${held.y.at - LIFT * held.high.at}px) rotate(${held.turn.at}deg) scale(${1 + 0.03 * held.high.at})`;
    el.style.setProperty("--high", String(Math.max(held.high.at, 0).toFixed(3)));
    const there = still(held.x, x, 0.5) && still(held.y, y, 0.5) && still(held.high, high, 0.02);
    if (held.laid) {
      slot.dataset.landing = "";
      if (there && still(held.turn, 0, 0.3)) return putAway();
    } else if (there && still(held.turn, -1.6, 0.1)) return;
    wake();
  };
  const wake = () => {
    if (frame || !held) return;
    if (!last || performance.now() - last > 100) last = performance.now();
    frame = requestAnimationFrame(step);
  };

  /** Takes a card up, from where it lies or from where a pointer had it. */
  const pickUp = (
    id: string,
    from: Element,
    at: { x: number; y: number; w: number },
    high: number,
  ) => {
    putAway();
    const el = document.createElement("div");
    el.className = "kkb board-held";
    el.dataset.kesaiTheme = "host";
    const copy = from.cloneNode(true) as HTMLElement;
    for (const name of ["data-picked", "data-kesai-item", "data-landing"])
      copy.removeAttribute(name);
    for (const named of copy.querySelectorAll("[id]")) named.removeAttribute("id");
    el.style.width = `${at.w}px`;
    el.append(copy);
    air.append(el);
    held = {
      id,
      el,
      x: { at: at.x, speed: 0 },
      y: { at: at.y + LIFT * high, speed: 0 },
      high: { at: high, speed: 0 },
      turn: { at: -1.6 * high, speed: 0 },
      laid: false,
    };
  };

  const makeRoom = () => {
    for (const el of board.querySelectorAll<HTMLElement>("[data-kesai-item]")) {
      const id = el.dataset.value ?? "";
      const column = el.closest<HTMLElement>("[data-column-id]")?.dataset.columnId;
      const was = places.get(id);
      const y = el.offsetTop;
      places.set(id, { column, y });
      if (!was || was.column !== column || id === held?.id) continue;
      const moving = Number.parseFloat(getComputedStyle(el).translate.split(" ")[1] ?? "0");
      const off = was.y - y + (Number.isNaN(moving) ? 0 : moving);
      if (Math.abs(off) > 1) el.animate({ translate: [`0 ${off}px`, "0 0"] }, ROOM);
    }
  };

  const change = () => {
    const picked = board.querySelector<HTMLElement>("[data-picked]");
    const id = picked?.dataset.value;
    if (picked && id) {
      if (held?.id !== id) {
        const [a, b] = [picked.getBoundingClientRect(), air.getBoundingClientRect()];
        pickUp(id, picked, { x: a.left - b.left, y: a.top - b.top, w: a.width }, 0);
      }
      if (held) held.laid = false;
      picked.removeAttribute("data-landing");
    } else if (dropped && find(dropped.id)) {
      const { id, el, x, y, w } = dropped;
      const b = air.getBoundingClientRect();
      pickUp(id, el, { x: x - b.left, y: y - b.top, w }, 1);
      dropped = undefined;
    }
    if (held && !picked) {
      held.laid = true;
      const slot = find(held.id);
      if (slot) slot.dataset.landing = "";
    }
    makeRoom();
    wake();
  };

  /** The board draws the card under a pointer itself, and takes it away once it is let go of. */
  const letGo = () => {
    const ghost = document.querySelector<HTMLElement>(".kkb-overlay");
    const card = ghost?.querySelector<HTMLElement>(".kkb-card");
    if (!ghost || !card?.dataset.value) return;
    const { offsetLeft: x, offsetTop: y, offsetWidth: w } = ghost;
    dropped = { id: card.dataset.value, el: card, x, y: y - LIFT, w };
  };

  const seen = new MutationObserver(change);
  seen.observe(board, { childList: true, subtree: true, attributeFilter: ["data-picked"] });
  window.addEventListener("pointerup", letGo, true);
  window.addEventListener("pointercancel", letGo, true);
  window.addEventListener("keydown", letGo, true);
  board.addEventListener("scroll", wake, { passive: true, capture: true });
  window.addEventListener("resize", wake);
  makeRoom();
  return () => {
    seen.disconnect();
    window.removeEventListener("pointerup", letGo, true);
    window.removeEventListener("pointercancel", letGo, true);
    window.removeEventListener("keydown", letGo, true);
    board.removeEventListener("scroll", wake, true);
    window.removeEventListener("resize", wake);
    cancelAnimationFrame(frame);
    putAway();
  };
}
