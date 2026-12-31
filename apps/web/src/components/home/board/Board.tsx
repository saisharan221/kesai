// "It works when you use it": a board from the parts, in our colours, with its columns cut into the
// page and its cards of paper. The keys below it are the ones the board answers to. The line beside
// them is what it tells a screen reader.
import { cn, Icon } from "@cc/ui";
import {
  type KeyboardEvent,
  type PointerEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";
import { reduceMotion } from "../../../lib/motion.ts";
import { track } from "../../../lib/track.ts";
import { useOnceSeen } from "../../useOnceSeen.ts";
import { useNear } from "../examples/useOnScreen.ts";
import { Later, later } from "../Later.tsx";
import { Braille } from "./Braille.tsx";
import { carry } from "./carry.ts";
import { CARDS, COLUMNS, FIRST, MEMBERS } from "./work.ts";

const KanbanBoard = later(() =>
  import("@cc/kits-demo/board").then((m) => ({ default: m.KanbanBoard })),
);

/** The keys on the page, named the way a keyboard's are. */
const KEYS = [
  { key: " ", name: "space" },
  { key: "ArrowUp", name: "up" },
  { key: "ArrowLeft", name: "left" },
  { key: "ArrowDown", name: "down" },
  { key: "ArrowRight", name: "right" },
] as const;
type Key = (typeof KEYS)[number]["key"];
const isKey = (key: string): key is Key => KEYS.some((k) => k.key === key);

/** Played once: a card is picked up, taken two columns on and put down. */
const SHOWN: readonly { key: Key; after: number }[] = [
  { key: " ", after: 700 },
  { key: "ArrowRight", after: 900 },
  { key: "ArrowRight", after: 900 },
  { key: " ", after: 1000 },
];
const PRESSED = 170;
/** How far a mouse goes before somebody means the board by it (px). */
const REACHES = 12;

export function Board() {
  const stage = useRef<HTMLDivElement>(null);
  const air = useRef<HTMLDivElement>(null);
  const near = useNear(stage);
  const [ready, setReady] = useState(false);
  const [said, setSaid] = useState("");
  const [down, setDown] = useState<ReadonlySet<string>>(() => new Set());
  const [playing, setPlaying] = useState(false);
  const card = useRef(FIRST);
  /** The keys on the page do the moving, rather than those of a keyboard, or a pointer. */
  const byPage = useRef(false);
  const timers = useRef<number[]>([]);
  /** Somebody has been here, so it doesn't play anything by itself any more. */
  const taken = useRef(false);
  const used = useRef(false);
  const reached = useRef(0);

  const later = (run: () => void, wait: number) => {
    timers.current.push(window.setTimeout(run, wait));
  };
  const stop = useCallback(() => {
    for (const t of timers.current.splice(0)) window.clearTimeout(t);
    setPlaying(false);
  }, []);
  useEffect(() => stop, [stop]);

  useEffect(() => {
    if (!ready || !stage.current || !air.current) return;
    const board = stage.current;
    const line = board.querySelector("[aria-live]");
    // The board looks for the card it moves, to give it the focus and scroll to it. As long as the
    // keys on the page do the moving, both stay where they are, so it doesn't find one.
    const list = board.querySelector<HTMLElement>(".kkb-board");
    if (list) {
      const find = list.querySelector.bind(list);
      list.querySelector = (css: string) =>
        byPage.current && css.endsWith(".kkb-card-link") ? null : find(css);
    }
    const hear = new MutationObserver(() => {
      const text = line?.textContent?.trim();
      if (text) setSaid(text);
      const picked = board.querySelector<HTMLElement>("[data-picked]")?.dataset.value;
      if (picked) card.current = picked;
    });
    if (line) hear.observe(line, { childList: true, characterData: true, subtree: true });
    // What is on a card can't be changed here, so Tab goes from card to card.
    const pass = () => {
      for (const pill of board.querySelectorAll<HTMLElement>(".kkb-pill")) pill.tabIndex = -1;
    };
    pass();
    const drawn = new MutationObserver(pass);
    drawn.observe(board, { childList: true, subtree: true });
    // The page stays where it is while a finger drags a card. The card is taken out of its place as
    // that begins, and from then on what the finger does is only told to what it had touched.
    const stay = (e: TouchEvent) => {
      if (document.querySelector(".kkb-overlay")) e.preventDefault();
    };
    const touched = (e: TouchEvent) =>
      e.target?.addEventListener("touchmove", stay as EventListener, { passive: false });
    board.addEventListener("touchstart", touched, { passive: true });
    const letGo = reduceMotion() ? undefined : carry(board, air.current);
    return () => {
      hear.disconnect();
      drawn.disconnect();
      board.removeEventListener("touchstart", touched);
      letGo?.();
    };
  }, [ready]);

  const press = (key: Key) => {
    const board = stage.current;
    const link = board?.querySelector<HTMLElement>(
      `[data-value="${CSS.escape(card.current)}"] .kkb-card-link`,
    );
    const list = board?.querySelector<HTMLElement>(".kkb-board");
    if (!board || !link || !list) return;
    setDown((was) => new Set(was).add(key));
    window.setTimeout(() => {
      setDown((was) => new Set([...was].filter((k) => k !== key)));
    }, PRESSED);
    byPage.current = true;
    flushSync(() => {
      link.dispatchEvent(
        new window.KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }),
      );
    });
    // On a narrow window the columns are beside it.
    const column = board
      .querySelector(`[data-value="${CSS.escape(card.current)}"]`)
      ?.closest<HTMLElement>(".kkb-col");
    if (!column) return;
    const inset = Number.parseFloat(getComputedStyle(list).paddingLeft);
    const [from, to] = [list.scrollLeft + inset, list.scrollLeft + list.clientWidth - inset / 2];
    const [left, right] = [column.offsetLeft, column.offsetLeft + column.offsetWidth];
    if (left < from || right > to)
      list.scrollTo({ left: left - inset, behavior: reduceMotion() ? "auto" : "smooth" });
  };

  const use = () => {
    if (used.current) return;
    used.current = true;
    track("try_screen", { screen: "board" });
  };
  const takeOver = () => {
    taken.current = true;
    stop();
  };
  /** Somebody comes with a pointer or with Tab. No card can be dragged while another is in the air,
      so the one it still holds is laid down first. */
  const layDown = () => {
    takeOver();
    const held = stage.current?.querySelector<HTMLElement>("[data-picked]")?.dataset.value;
    if (!held) return;
    card.current = held;
    press(" ");
  };
  /** A mouse that rests while the board is scrolled under it moves by nothing. */
  const reach = (e: PointerEvent) => {
    reached.current += Math.abs(e.movementX) + Math.abs(e.movementY);
    if (reached.current > REACHES) layDown();
  };
  const pressed = (key: Key) => {
    takeOver();
    use();
    // An arrow does nothing to a card that lies in its place, so it is picked up first.
    const lies = !stage.current?.querySelector("[data-picked]");
    if (key === " " || !lies) return press(key);
    press(" ");
    later(() => press(key), 220);
  };
  const mirror = (e: KeyboardEvent) => {
    if (!isKey(e.key) || !e.nativeEvent.isTrusted) return;
    const { key } = e;
    byPage.current = false;
    takeOver();
    use();
    setDown((was) => {
      const next = new Set(was);
      if (e.type === "keydown") next.add(key);
      else next.delete(key);
      return next;
    });
  };

  useOnceSeen(
    stage,
    () => {
      if (taken.current) return;
      setPlaying(true);
      let at = 0;
      for (const { key, after } of SHOWN) {
        at += after;
        later(() => press(key), at);
      }
      later(() => setPlaying(false), at + 1200);
    },
    { when: ready, threshold: 0.7 },
  );

  return (
    <section className="board" aria-labelledby="board-title">
      <div className="frame board-words">
        <h2 id="board-title" className="section-heading">
          It works when you use it
        </h2>
        <p className="section-lede">
          Take this example board.{" "}
          <span className="board-type">
            Drag a card, or pick it up with Space and move it with the arrow keys.
          </span>
          <span className="board-touch">
            Hold a card to drag it, or move it with the keys below.
          </span>
        </p>
      </div>
      <div
        ref={stage}
        className="board-stage"
        data-near={near || undefined}
        // Plane's board, at the density and in the type of the original.
        data-kesai-reproduction="plane/kanban-board"
        // What it plays by itself is not for a screen reader to call out.
        aria-hidden={playing || undefined}
        onPointerMove={playing ? reach : undefined}
        onPointerDownCapture={() => {
          layDown();
          byPage.current = false;
        }}
        onPointerUp={use}
        // A finger that only scrolls past. It has not used the board, and may still see it play.
        onPointerCancel={() => {
          taken.current = used.current;
        }}
        onFocus={playing ? layDown : undefined}
        onKeyDownCapture={mirror}
        onKeyUpCapture={mirror}
      >
        {near ? (
          <Later until={<Trays />}>
            <KanbanBoard
              theme="host"
              columns={COLUMNS}
              cards={CARDS}
              members={MEMBERS}
              today="2026-12-30"
              onOpen={(id) => {
                card.current = id;
              }}
            />
            <Then run={() => setReady(true)} />
          </Later>
        ) : (
          <Trays />
        )}
        <div ref={air} className="board-air" aria-hidden="true" />
      </div>
      <div className="frame board-desk">
        {/* Whoever has a keyboard has these keys, so Tab passes them by. */}
        <fieldset className="board-keys">
          <legend className="sr-only">Keys for the board</legend>
          {KEYS.map(({ key, name }) => (
            <button
              key={key}
              type="button"
              tabIndex={-1}
              className="keycap board-key"
              aria-label={key === " " ? undefined : `Arrow ${name}`}
              data-key={name}
              data-down={down.has(key) || undefined}
              // The focus stays where it was, on a card for example.
              onPointerDown={(e) => e.preventDefault()}
              onClick={() => pressed(key)}
            >
              <span>
                {key === " " ? (
                  "Space"
                ) : (
                  <Icon name="arrowRight" size={20} className={TURNED[name]} />
                )}
              </span>
            </button>
          ))}
        </fieldset>
        <div className="board-heard" aria-hidden="true">
          <p>
            <span>A screen reader says</span>
            <b className={cn(!said && "opacity-60")}>{said ? first(said) : "Nothing yet"}</b>
          </p>
          <Braille text={first(said)} />
        </div>
      </div>
    </section>
  );
}

const TURNED: Partial<Record<(typeof KEYS)[number]["name"], string>> = {
  up: "-rotate-90",
  left: "rotate-180",
  down: "rotate-90",
};
/** What happened, without the help that follows it. */
const first = (text: string) => text.replace(/\. Arrow keys.*$/, ".");

/** The columns before there is anything in them. */
function Trays() {
  return (
    <div className="kkb kkb-board">
      {COLUMNS.map(({ id }) => (
        <section key={id} className="kkb-col" data-column-id={id} />
      ))}
    </div>
  );
}

/** Runs once what is beside it has been drawn. */
function Then({ run }: { run: () => void }) {
  const latest = useRef(run);
  useEffect(() => latest.current(), []);
  return null;
}
