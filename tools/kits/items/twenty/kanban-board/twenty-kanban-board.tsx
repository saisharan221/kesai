import "@fontsource-variable/inter";
import {
  IconApi,
  IconArrowRight,
  IconBuildingSkyscraper,
  IconCalendarEvent,
  IconCheck,
  IconCreativeCommonsSa,
  IconCurrencyDollar,
  IconDotsVertical,
  IconEyeOff,
  IconPlus,
  IconSettings,
  IconUser,
} from "@tabler/icons-react";

// SPDX-License-Identifier: MIT
// Behaviour modelled on Twenty (AGPL-3.0); no Twenty code
//
// A board of records grouped by stage: one 200px column per stage with a coloured stage tag and
// the column's total, a stack of record cards (title chip, amount, created by, close date,
// company and contact chips) and a New button. Cards can be selected with their checkbox and
// moved between columns by keyboard: Space picks a card up, Arrow Left / Right move it, Space
// drops it, Escape puts it back. Every step is announced by name in a polite live region.
//
// Usage — works with no props at all (shipped example content):
//
//   import { KanbanBoard } from "@/components/twenty-kanban-board";
//
//   <div style={{ height: 800 }}>
//     <KanbanBoard
//       stages={stages}                 // optional: [{ id, label, color: [bg, fg, darkBg, darkFg] }]
//       cards={cards}                   // optional: [{ id, stage, title, amount, closeDate, company, contact }]
//       onCardsChange={setCards}        // after a drop
//       selected={ids} onSelectedChange={setIds}
//       onOpen={(card) => …}            // a card's title link: called instead of following href
//       onRun={(value) => …}            // "new:<stage>", "edit:<stage>", "move-right:<stage>", "hide:<stage>"
//     />
//   </div>
//
// Semantics: each column's card stack is a role="group" named by its stage tag; each card is a
// focusable group named by its title (its fields are its description), so it isn't a button
// wrapped round a link and a checkbox. The stage tag opens a role="menu" (focus moves in; Escape
// returns it). Every activation also dispatches a bubbling `kesai:run` CustomEvent.
//
// Styling ships with the kit (a scoped <style> keyed on `.tkb`, every value a --tkb-* variable).
// Pass theme="host" to use the host's shadcn tokens instead.

import * as React from "react";

import {
  type BoardCard,
  type BoardChip,
  type BoardHue,
  type BoardStage,
  defaultBoardCards,
  defaultBoardStages,
  formatCloseDate,
  formatThousands,
  hueOf,
} from "./twenty-kanban-board-data";

export type {
  BoardCard,
  BoardChip,
  BoardHue,
  BoardHueName,
  BoardStage,
} from "./twenty-kanban-board-data";
export { BOARD_HUES, defaultBoardCards, defaultBoardStages } from "./twenty-kanban-board-data";

export type KanbanBoardTheme = "twenty" | "host";

export interface KanbanBoardProps {
  stages?: BoardStage[];
  /** Cards (controlled when onCardsChange is given; otherwise the board keeps its own). */
  cards?: BoardCard[];
  onCardsChange?: (cards: BoardCard[]) => void;
  /** Selected card ids (controlled). */
  selected?: string[];
  onSelectedChange?: (ids: string[]) => void;
  /** A card's title link: called instead of following its href. */
  onOpen?: (card: BoardCard) => void;
  /** Buttons and menu rows: "new:<stage>", "edit:<stage>", "move-right:<stage>", "hide:<stage>". */
  onRun?: (value: string) => void;
  /** Currency symbol before amounts. */
  currency?: string;
  /** The board's accessible name. */
  label?: string;
  /** "twenty" (default): the measured Twenty look. "host": the host's shadcn tokens. */
  theme?: KanbanBoardTheme;
  className?: string;
}

/* -------------------------------------------------------------------------- */
/* Scoped styles                                                              */
/* -------------------------------------------------------------------------- */
// Unlayered CSS, so it outranks Tailwind's layers. Deviation from the reference: the column
// totals and New buttons are #6e6e6e (dark #8f8f8f) rather than #999999 / #818181, for 4.5:1.

const VARS_LIGHT = `
  --tkb-col-bg: #ffffff;
  --tkb-lane: #f1f1f1;
  --tkb-text: #333333;
  --tkb-text-secondary: #666666;
  --tkb-text-muted: #6e6e6e;
  --tkb-icon-muted: #999999;
  --tkb-card-bg: #fcfcfc;
  --tkb-card-border: #ebebeb;
  --tkb-card-border-hover: #d6d6d6;
  --tkb-card-selected: #f7f9ff;
  --tkb-tint: color(display-p3 0 0 0 / 0.039);
  --tkb-check-border: #d6d6d6;
  --tkb-accent: #3e63dd;
  --tkb-on-accent: #ffffff;
  --tkb-menu-bg: color(display-p3 1 1 1 / 0.5);
  --tkb-menu-border: color(display-p3 0 0 0 / 0.04);
  --tkb-menu-shadow: 2px 4px 16px rgba(0, 0, 0, 0.16), 0 2px 4px rgba(0, 0, 0, 0.08);`;

const VARS_DARK = `
  --tkb-col-bg: #171717;
  --tkb-lane: #1d1d1d;
  --tkb-text: #ebebeb;
  --tkb-text-secondary: #b3b3b3;
  --tkb-text-muted: #8f8f8f;
  --tkb-icon-muted: #818181;
  --tkb-card-bg: #1b1b1b;
  --tkb-card-border: #222222;
  --tkb-card-border-hover: #484848;
  --tkb-card-selected: #141726;
  --tkb-tint: color(display-p3 1 1 1 / 0.059);
  --tkb-check-border: #484848;
  --tkb-accent: #3e63dd;
  --tkb-on-accent: #ffffff;
  --tkb-menu-bg: color(display-p3 0 0 0 / 0.5);
  --tkb-menu-border: color(display-p3 1 1 1 / 0.06);
  --tkb-menu-shadow: 2px 4px 16px rgba(0, 0, 0, 0.32), 0 2px 4px rgba(0, 0, 0, 0.16);`;

const VARS_HOST = `
  --tkb-col-bg: var(--background, #ffffff);
  --tkb-lane: var(--border, #e5e5e5);
  --tkb-text: var(--foreground, #0a0a0a);
  --tkb-text-secondary: var(--muted-foreground, #737373);
  --tkb-text-muted: var(--muted-foreground, #737373);
  --tkb-icon-muted: var(--muted-foreground, #737373);
  --tkb-card-bg: var(--card, #ffffff);
  --tkb-card-border: var(--border, #e5e5e5);
  --tkb-card-border-hover: var(--ring, #a1a1a1);
  --tkb-card-selected: var(--accent, #f5f5f5);
  --tkb-tint: var(--accent, #f5f5f5);
  --tkb-check-border: var(--input, #e5e5e5);
  --tkb-accent: var(--primary, #171717);
  --tkb-on-accent: var(--primary-foreground, #fafafa);
  --tkb-menu-bg: var(--popover, #ffffff);
  --tkb-menu-border: var(--border, #e5e5e5);
  --tkb-menu-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
  --tkb-font-family: var(--font-sans, inherit);`;

const TWENTY = `.tkb:not([data-kesai-theme="host"])`;
const DARK = (sel: string, body: string) => `
.dark ${TWENTY} ${sel} {${body}}
@media (prefers-color-scheme: dark) {
  :root:not(.light):not(.dark) ${TWENTY} ${sel} {${body}}
}`;

const KIT_CSS = `
.tkb {${VARS_LIGHT}
  --tkb-font-family: "Inter Variable", Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
}
${DARK("", VARS_DARK)}
.tkb[data-kesai-theme="host"] {${VARS_HOST}
}

.tkb {
  position: relative; box-sizing: border-box; width: 100%; height: 100%; overflow: auto;
  color: var(--tkb-text); font-family: var(--tkb-font-family); font-size: 13px; font-weight: 400;
  line-height: 16px; letter-spacing: normal; text-align: left; -webkit-font-smoothing: antialiased;
}
@media (max-width: 767.98px) {
  /* The reference draws its phone layout at 14/13 of desktop. */
  .tkb > .tkb-lanes { zoom: 1.0769; }
}
.tkb *, .tkb *::before, .tkb *::after { box-sizing: border-box; }
:where(.tkb) svg { display: block; flex: none; }
:where(.tkb) button {
  font: inherit; color: inherit; background: none; border: 0; margin: 0; padding: 0;
  cursor: pointer; text-align: inherit; letter-spacing: inherit;
}
:where(.tkb) a { color: inherit; text-decoration: none; }
:where(.tkb) :focus { outline: none; }
.tkb .tkb-sr {
  position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; overflow: hidden;
  clip: rect(0 0 0 0); white-space: nowrap; border: 0;
}
.tkb .tkb-round { border-radius: 8px; }
@supports (corner-shape: squircle) {
  .tkb .tkb-round { border-radius: 16px; corner-shape: squircle; }
  .tkb .tkb-menu { border-radius: 32px; corner-shape: squircle; }
}

.tkb .tkb-lanes { display: flex; min-height: 100%; width: max-content; }
.tkb .tkb-col {
  position: relative; display: flex; flex-direction: column; flex: none; width: 200px;
  background: var(--tkb-col-bg);
}
.tkb .tkb-col + .tkb-col { border-left: 1px solid var(--tkb-lane); }

/* header */
.tkb .tkb-head { position: relative; display: flex; align-items: center; height: 40px; padding: 8px; }
.tkb .tkb-tag {
  display: flex; align-items: center; height: 20px; padding: 0 8px; border-radius: 4px;
  background: var(--tkb-tag-bg); color: var(--tkb-tag-fg); white-space: nowrap;
}
${DARK(".tkb-tag", "background: var(--tkb-tag-bg-dark); color: var(--tkb-tag-fg-dark);")}
.tkb[data-kesai-theme="host"] .tkb-tag { background: var(--secondary, #f5f5f5); color: var(--secondary-foreground, #171717); }
.tkb .tkb-total {
  display: flex; align-items: center; height: 24px; margin-left: 4px; padding: 0 8px;
  color: var(--tkb-text-muted); white-space: nowrap;
}
.tkb .tkb-total:hover, .tkb .tkb-icon-button:hover, .tkb .tkb-new:hover { background: var(--tkb-tint); }
.tkb .tkb-icon-button {
  display: flex; align-items: center; justify-content: center; flex: none;
  width: 24px; height: 24px; color: var(--tkb-icon-muted); opacity: 0;
}
.tkb .tkb-head .tkb-push { margin-left: auto; }
.tkb .tkb-head:hover .tkb-icon-button, .tkb .tkb-head[data-menu-open] .tkb-icon-button,
.tkb .tkb-icon-button:focus-visible { opacity: 1; }

/* stack */
.tkb .tkb-body { display: flex; flex-direction: column; flex: 1 1 auto; padding: 0 8px 16px; }
.tkb .tkb-stack { display: flex; flex-direction: column; gap: 8px; }
.tkb .tkb-new {
  display: flex; align-items: center; gap: 4px; width: 64px; height: 24px; margin-top: 8px;
  padding: 0 8px; color: var(--tkb-text-muted); flex: none;
}
.tkb .tkb-stack:empty + .tkb-new { margin-top: 0; }
.tkb .tkb-new svg { color: var(--tkb-icon-muted); }

/* card */
.tkb .tkb-card {
  position: relative; display: flex; flex-direction: column; width: 100%;
  border: 1px solid var(--tkb-card-border); border-radius: 8px; background: var(--tkb-card-bg);
  transition: border-color 100ms ease, background-color 100ms ease; cursor: pointer;
}
.tkb .tkb-card:hover { border-color: var(--tkb-card-border-hover); }
.tkb .tkb-card[data-selected="true"] { background: var(--tkb-card-selected); }
.tkb .tkb-card[data-grabbed="true"] {
  border-color: var(--tkb-accent); box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12);
}
.tkb .tkb-card:focus-visible { outline: 1px solid var(--tkb-accent); outline-offset: -1px; }
.tkb .tkb-card-title {
  display: flex; align-items: center; gap: 4px; height: 32px; padding: 8px 8px 4px;
  font-weight: 500; min-width: 0;
}
.tkb .tkb-card:hover .tkb-card-title, .tkb .tkb-card[data-selected="true"] .tkb-card-title,
.tkb .tkb-card:focus-within .tkb-card-title { padding-right: 32px; }
.tkb .tkb-title-link {
  min-width: 0; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; border-radius: 2px;
}
.tkb .tkb-title-link:hover { text-decoration: underline; }
.tkb .tkb-title-link:focus-visible { outline: 1px solid var(--tkb-accent); outline-offset: 1px; }
.tkb .tkb-check {
  position: absolute; top: 3px; right: 8px; display: flex; align-items: center;
  justify-content: center; width: 24px; height: 24px; opacity: 0;
}
.tkb .tkb-card:hover .tkb-check, .tkb .tkb-check[aria-checked="true"], .tkb .tkb-check:focus-visible { opacity: 1; }
.tkb .tkb-check > span {
  display: flex; align-items: center; justify-content: center; width: 14px; height: 14px;
  border: 1px solid var(--tkb-check-border); border-radius: 4px; background: var(--tkb-col-bg);
  color: var(--tkb-on-accent);
}
.tkb .tkb-check[aria-checked="true"] > span { background: var(--tkb-accent); border-color: var(--tkb-accent); }
.tkb .tkb-check:focus-visible { outline: 2px solid var(--tkb-accent); outline-offset: -3px; border-radius: 6px; }
.tkb .tkb-fields { display: flex; flex-direction: column; gap: 2px; padding: 0 8px 8px 10px; }
.tkb .tkb-field { display: flex; align-items: center; gap: 4px; height: 24px; min-width: 0; }
.tkb .tkb-field > svg { color: var(--tkb-icon-muted); }
.tkb .tkb-value {
  display: inline-flex; align-items: center; gap: 4px; height: 24px; max-width: 141px;
  padding: 0 4px; border-radius: 4px; overflow: hidden; white-space: nowrap;
}
.tkb .tkb-value:hover { background: var(--tkb-tint); }
.tkb .tkb-value[data-chip] { padding: 0 3px; }
.tkb .tkb-value[data-chip]:hover { background: none; }
.tkb .tkb-value svg { color: var(--tkb-text); }
.tkb .tkb-chip {
  display: inline-flex; align-items: center; gap: 4px; height: 20px; padding: 4px;
  border-radius: 4px; background: var(--tkb-tint); white-space: nowrap; flex: none;
}
.tkb .tkb-avatar {
  display: flex; align-items: center; justify-content: center; flex: none; width: 14px;
  height: 14px; border-radius: 2px; font-size: 10px; font-weight: 500; line-height: 1;
  background: var(--tkb-av-bg); color: var(--tkb-av-fg);
}
.tkb .tkb-avatar[data-round] { border-radius: 50%; }
${DARK(".tkb-avatar", "background: var(--tkb-av-bg-dark); color: var(--tkb-av-fg-dark);")}
.tkb[data-kesai-theme="host"] .tkb-avatar { background: var(--muted, #f5f5f5); color: var(--foreground, #0a0a0a); }

/* column menu */
.tkb .tkb-menu {
  position: absolute; z-index: 30; top: 40px; left: 8px; width: 200px; padding: 4px;
  display: flex; flex-direction: column; gap: 2px; border-radius: 16px;
  border: 1px solid var(--tkb-menu-border); background: var(--tkb-menu-bg);
  -webkit-backdrop-filter: blur(12px) saturate(200%); backdrop-filter: blur(12px) saturate(200%);
  box-shadow: var(--tkb-menu-shadow);
}
.tkb .tkb-menu-item {
  display: flex; align-items: center; gap: 8px; height: 32px; padding: 0 8px; border-radius: 4px;
  color: var(--tkb-text-secondary);
}
.tkb .tkb-menu-item svg { color: var(--tkb-text-secondary); }
.tkb .tkb-menu-item:hover, .tkb .tkb-menu-item:focus-visible { background: var(--tkb-tint); color: var(--tkb-text); }

/* focus rings on the header and buttons */
.tkb .tkb-tag:focus-visible, .tkb .tkb-total:focus-visible, .tkb .tkb-icon-button:focus-visible,
.tkb .tkb-new:focus-visible { outline: 2px solid var(--tkb-accent); outline-offset: 0; }
`;

/* -------------------------------------------------------------------------- */

const vars = (prefix: string, hue: BoardHue) =>
  ({
    [`--${prefix}-bg`]: hue[0],
    [`--${prefix}-fg`]: hue[1],
    [`--${prefix}-bg-dark`]: hue[2],
    [`--${prefix}-fg-dark`]: hue[3],
  }) as React.CSSProperties;

function Avatar({ name, hue, round }: { name: string; hue: BoardHue; round?: boolean }) {
  return (
    <span
      className="tkb-avatar"
      data-round={round ? "" : undefined}
      style={vars("tkb-av", hue)}
      aria-hidden="true"
    >
      {(name.trim()[0] ?? "?").toUpperCase()}
    </span>
  );
}

function Chip({ chip, round }: { chip: BoardChip; round?: boolean }) {
  return (
    <span className="tkb-chip">
      <Avatar name={chip.name} hue={hueOf(chip.name, chip.hue)} round={round} />
      {chip.name}
    </span>
  );
}

type Grab = { id: string; snapshot: BoardCard[]; from: string };

/** Move `id` to stage `to`, keeping its place in the column where it can. */
function moveCard(cards: BoardCard[], id: string, to: string): BoardCard[] {
  const card = cards.find((c) => c.id === id);
  if (!card) return cards;
  const from = cards.filter((c) => c.stage === card.stage);
  const index = from.indexOf(card);
  const rest = cards.filter((c) => c.id !== id);
  const target = rest.filter((c) => c.stage === to);
  const moved = { ...card, stage: to };
  const before = target[Math.min(index, target.length)];
  if (before) {
    const at = rest.indexOf(before);
    return [...rest.slice(0, at), moved, ...rest.slice(at)];
  }
  const last = target[target.length - 1];
  const at = last ? rest.indexOf(last) + 1 : rest.length;
  return [...rest.slice(0, at), moved, ...rest.slice(at)];
}

export function KanbanBoard({
  stages = defaultBoardStages,
  cards: cardsProp,
  onCardsChange,
  selected: selectedProp,
  onSelectedChange,
  onOpen,
  onRun,
  currency = "€",
  label = "Opportunities by stage",
  theme = "twenty",
  className,
}: KanbanBoardProps) {
  const rootRef = React.useRef<HTMLElement>(null);
  const uid = React.useId().replace(/:/g, "");
  const [ownCards, setOwnCards] = React.useState(cardsProp ?? defaultBoardCards);
  // Controlled when onCardsChange is given; while a card is held the board shows its own copy.
  const [held, setHeld] = React.useState<BoardCard[] | null>(null);
  const base = onCardsChange && cardsProp ? cardsProp : ownCards;
  const cards = held ?? base;
  const [ownSelected, setOwnSelected] = React.useState<string[]>([]);
  const selected = selectedProp ?? ownSelected;
  const [grab, setGrab] = React.useState<Grab | null>(null);
  const [said, setSaid] = React.useState("");
  const [menu, setMenu] = React.useState<string | null>(null);
  const refocus = React.useRef<string | null>(null);
  const menuRef = React.useRef<HTMLDivElement>(null);

  const fire = (value: string) => {
    rootRef.current?.dispatchEvent(
      new CustomEvent("kesai:run", { bubbles: true, detail: { value } }),
    );
    onRun?.(value);
  };

  const stageLabel = (id: string) => stages.find((s) => s.id === id)?.label ?? id;
  const cardId = (id: string) => `${uid}-card-${id}`;
  const tagId = (id: string) => `${uid}-tag-${id}`;

  // A card moved to another column remounts there: put focus back on it.
  React.useLayoutEffect(() => {
    if (!refocus.current) return;
    document.getElementById(refocus.current)?.focus();
    refocus.current = null;
  });

  const commit = (next: BoardCard[]) => {
    if (onCardsChange && cardsProp) onCardsChange(next);
    else {
      setOwnCards(next);
      onCardsChange?.(next);
    }
  };

  const onCardKey = (e: React.KeyboardEvent<HTMLDivElement>, card: BoardCard) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === " " || e.key === "Spacebar") {
      e.preventDefault();
      if (!grab) {
        setGrab({ id: card.id, snapshot: cards, from: card.stage });
        setHeld(cards);
        setSaid(
          `Picked up ${card.title}. Use the arrow keys to move it, Space to drop, Escape to cancel.`,
        );
      } else {
        commit(cards);
        setHeld(null);
        setGrab(null);
        setSaid(`Dropped ${card.title} in ${stageLabel(card.stage)}.`);
        fire(`move:${card.id}:${card.stage}`);
      }
      return;
    }
    if (!grab || grab.id !== card.id) return;
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      const i = stages.findIndex((s) => s.id === card.stage);
      const to = stages[i + (e.key === "ArrowRight" ? 1 : -1)];
      if (!to) {
        setSaid(
          `${card.title} is already in ${stageLabel(card.stage)}, the ${i === 0 ? "first" : "last"} column.`,
        );
        return;
      }
      setHeld(moveCard(cards, card.id, to.id));
      refocus.current = cardId(card.id);
      setSaid(`${card.title} moved to ${to.label}.`);
    } else if (e.key === "Escape") {
      e.preventDefault();
      setHeld(null);
      setGrab(null);
      refocus.current = cardId(card.id);
      setSaid(`Cancelled. ${card.title} returned to ${stageLabel(grab.from)}.`);
    }
  };

  const toggleSelected = (id: string) => {
    const next = selected.includes(id) ? selected.filter((s) => s !== id) : [...selected, id];
    if (selectedProp === undefined) setOwnSelected(next);
    onSelectedChange?.(next);
  };

  // The column menu: focus its first row on open; a click outside closes it.
  React.useEffect(() => {
    if (!menu) return;
    menuRef.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
    const onDown = (e: PointerEvent) => {
      const t = e.target as Element;
      if (!menuRef.current?.contains(t) && !t.closest?.(`[data-tkb-menu-for="${menu}"]`))
        setMenu(null);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [menu]);

  const closeMenu = (refocusTag: boolean) => {
    const stage = menu;
    setMenu(null);
    if (refocusTag && stage) document.getElementById(tagId(stage))?.focus();
  };

  const onMenuKey = (e: React.KeyboardEvent) => {
    const rows = [...(menuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])];
    const at = rows.indexOf(document.activeElement as HTMLElement);
    if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      closeMenu(true);
    } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      rows[(at + (e.key === "ArrowDown" ? 1 : -1) + rows.length) % rows.length]?.focus();
    } else if (e.key === "Home" || e.key === "End") {
      e.preventDefault();
      (e.key === "Home" ? rows[0] : rows[rows.length - 1])?.focus();
    } else if (e.key === "Tab") {
      setMenu(null);
    }
  };

  const MENU = [
    { id: "edit", label: "Edit", icon: IconSettings },
    { id: "move-right", label: "Move right", icon: IconArrowRight },
    { id: "hide", label: "Hide", icon: IconEyeOff },
  ];

  return (
    <section
      ref={rootRef}
      aria-label={label}
      className={`tkb${className ? ` ${className}` : ""}`}
      data-kesai-part="kanban-board"
      data-kesai-theme={theme}
    >
      <style href="kesai-twenty-kanban-board" precedence="medium">
        {KIT_CSS}
      </style>
      <div className="tkb-lanes">
        {stages.map((stage) => {
          const stageCards = cards.filter((c) => c.stage === stage.id);
          const total = stageCards.reduce((t, c) => t + c.amount, 0);
          const open = menu === stage.id;
          return (
            <div key={stage.id} className="tkb-col">
              <div className="tkb-head" data-menu-open={open ? "" : undefined}>
                <button
                  type="button"
                  id={tagId(stage.id)}
                  className="tkb-tag"
                  style={vars("tkb-tag", stage.color)}
                  data-kesai-expand=""
                  data-tkb-menu-for={stage.id}
                  aria-haspopup="menu"
                  aria-expanded={open}
                  aria-controls={open ? `${uid}-menu-${stage.id}` : undefined}
                  onClick={() => setMenu(open ? null : stage.id)}
                >
                  {stage.label}
                </button>
                <button
                  type="button"
                  className="tkb-total tkb-round"
                  aria-label={`${stage.label} total ${formatThousands(total)}`}
                  onClick={() => fire(`total:${stage.id}`)}
                >
                  {formatThousands(total)}
                </button>
                <button
                  type="button"
                  className="tkb-icon-button tkb-push tkb-round"
                  aria-label={`More options for ${stage.label}`}
                  aria-haspopup="menu"
                  aria-expanded={open}
                  data-tkb-menu-for={stage.id}
                  onClick={() => setMenu(open ? null : stage.id)}
                >
                  <IconDotsVertical size={16} stroke={1.6} aria-hidden="true" />
                </button>
                <button
                  type="button"
                  className="tkb-icon-button tkb-round"
                  aria-label={`Add new to ${stage.label}`}
                  onClick={() => fire(`new:${stage.id}`)}
                >
                  <IconPlus size={16} stroke={1.6} aria-hidden="true" />
                </button>
                {open && (
                  <div
                    ref={menuRef}
                    id={`${uid}-menu-${stage.id}`}
                    role="menu"
                    aria-label={`${stage.label} column`}
                    className="tkb-menu"
                    tabIndex={-1}
                    onKeyDown={onMenuKey}
                  >
                    {MENU.map(({ id, label: text, icon: Icon }) => (
                      <button
                        key={id}
                        type="button"
                        role="menuitem"
                        tabIndex={-1}
                        className="tkb-menu-item"
                        onClick={() => {
                          fire(`${id}:${stage.id}`);
                          closeMenu(true);
                        }}
                      >
                        <Icon size={16} stroke={1.6} aria-hidden="true" />
                        {text}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div className="tkb-body">
                {/* biome-ignore lint/a11y/useSemanticElements: a named group of cards, not a form fieldset */}
                <div
                  className="tkb-stack"
                  role="group"
                  aria-labelledby={tagId(stage.id)}
                  data-kesai-column=""
                >
                  {stageCards.map((card) => {
                    const isSelected = selected.includes(card.id);
                    const titleId = `${cardId(card.id)}-title`;
                    return (
                      // biome-ignore lint/a11y/useSemanticElements: a focusable card holding its own link and checkbox
                      <div
                        key={card.id}
                        id={cardId(card.id)}
                        role="group"
                        // biome-ignore lint/a11y/noNoninteractiveTabindex: the card is a stop so it can be picked up with Space
                        tabIndex={0}
                        className="tkb-card"
                        data-kesai-item=""
                        data-selected={isSelected ? "true" : undefined}
                        data-grabbed={grab?.id === card.id ? "true" : undefined}
                        aria-labelledby={titleId}
                        aria-describedby={`${cardId(card.id)}-fields`}
                        onKeyDown={(e) => onCardKey(e, card)}
                      >
                        <div className="tkb-card-title">
                          <Avatar name={card.title} hue={hueOf(card.title, card.titleHue)} round />
                          <a
                            id={titleId}
                            className="tkb-title-link"
                            href={card.href ?? `#${card.id}`}
                            onClick={(e) => {
                              fire(card.title);
                              if (onOpen) {
                                e.preventDefault();
                                onOpen(card);
                              }
                            }}
                          >
                            {card.title}
                          </a>
                          {/* biome-ignore lint/a11y/useSemanticElements: a styled toggle; role and aria-checked say what it is */}
                          <button
                            type="button"
                            role="checkbox"
                            aria-checked={isSelected}
                            aria-label={`Select ${card.title}`}
                            className="tkb-check"
                            onClick={() => toggleSelected(card.id)}
                          >
                            <span>
                              {isSelected && <IconCheck size={11} stroke={3} aria-hidden="true" />}
                            </span>
                          </button>
                        </div>
                        <div className="tkb-fields" id={`${cardId(card.id)}-fields`}>
                          <div className="tkb-field">
                            <IconCurrencyDollar size={16} stroke={1.6} aria-hidden="true" />
                            <span className="tkb-sr">Amount </span>
                            <span className="tkb-value">
                              {currency}
                              {formatThousands(card.amount)}
                            </span>
                          </div>
                          <div className="tkb-field">
                            <IconCreativeCommonsSa size={16} stroke={1.6} aria-hidden="true" />
                            <span className="tkb-sr">Created by </span>
                            <span className="tkb-value">
                              <IconApi size={14} stroke={1.6} aria-hidden="true" />
                              {card.createdBy ?? "API"}
                            </span>
                          </div>
                          <div className="tkb-field">
                            <IconCalendarEvent size={16} stroke={1.6} aria-hidden="true" />
                            <span className="tkb-sr">Close date </span>
                            <span className="tkb-value">{formatCloseDate(card.closeDate)}</span>
                          </div>
                          <div className="tkb-field">
                            <IconBuildingSkyscraper size={16} stroke={1.6} aria-hidden="true" />
                            <span className="tkb-sr">Company </span>
                            <span className="tkb-value" data-chip="">
                              <Chip chip={card.company} />
                            </span>
                          </div>
                          <div className="tkb-field">
                            <IconUser size={16} stroke={1.6} aria-hidden="true" />
                            <span className="tkb-sr">Point of contact </span>
                            <span className="tkb-value" data-chip="">
                              <Chip chip={card.contact} round />
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <button
                  type="button"
                  className="tkb-new tkb-round"
                  aria-label={`New ${stage.label} record`}
                  onClick={() => fire(`new:${stage.id}`)}
                >
                  <IconPlus size={14} stroke={1.6} aria-hidden="true" />
                  New
                </button>
              </div>
            </div>
          );
        })}
      </div>
      <div className="tkb-sr" aria-live="polite" aria-atomic="true">
        {said}
      </div>
    </section>
  );
}

export default KanbanBoard;
