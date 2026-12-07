"use client";
// The directive comes first on purpose: the shadcn CLI drops a comment block that opens a file,
// and the notice below has to reach your copy.
//
// SPDX-License-Identifier: MIT
// Behaviour modelled on Plane (AGPL-3.0); no Plane code
//
// A work-item board: one column per workflow state, each with a header (state icon, name,
// count, collapse and add buttons), a scrolling stack of cards and a "New work item" row. Cards
// move between columns by pointer drag, or from the keyboard: focus a card, Space picks it up,
// the arrow keys move it (Left/Right between columns, Up/Down within one), Space drops it and
// Escape puts it back. Every move is announced in a polite live region.
//
// Usage — works with no props at all (a shipped example board):
//
//   import { KanbanBoard } from "@/components/plane-kanban-board";
//
//   <div style={{ height: 800 }}>
//     <KanbanBoard
//       columns={columns}               // optional: [{ id, name, color, group }, …]
//       cards={cards}                   // optional: [{ id, column, title, priority, … }, …]
//       onMove={(cardId, columnId, index) => save(cardId, columnId, index)}
//       onOpen={(cardId) => openPeek(cardId)}
//       onAdd={(columnId) => startNew(columnId)}
//       theme="dark"                    // "auto" (default) | "light" | "dark" | "host"
//     />
//   </div>
//
// Every completed move (pointer or keyboard) dispatches a bubbling `kesai:run` CustomEvent
// ({ detail: { value: cardId, column } }) from the board and calls onMove(cardId, columnId, index).
// The board fills its parent's height; columns keep 336px and the board scrolls sideways.
//
// Styling ships with the kit (a scoped <style> keyed on `.kkb`). theme="auto" follows a `.dark`
// class on an ancestor (else the system preference); theme="host" maps onto shadcn tokens.

import {
  Calendar,
  CalendarClock,
  Maximize2,
  Minimize2,
  MoreHorizontal,
  Plus,
  Tag,
  Users,
} from "lucide-react";
import * as React from "react";
import { createPortal } from "react-dom";

import { cn } from "@/lib/utils";

import {
  type BoardCard,
  type BoardColumn,
  type BoardCycle,
  type BoardLabel,
  type BoardMember,
  type BoardModule,
  type BoardOrder,
  defaultCards,
  defaultColumns,
  defaultCycles,
  defaultLabels,
  defaultMembers,
  defaultModules,
  dueTone,
  formatDay,
  formatRange,
  isoDay,
  LIT_BARS,
  locate,
  moveInOrder,
  orderFromCards,
  PRIORITY_NAMES,
  type Priority,
  shapeOf,
} from "./plane-kanban-board-data";

export type {
  BoardCard,
  BoardColumn,
  BoardCycle,
  BoardLabel,
  BoardMember,
  BoardModule,
  BoardOrder,
  Priority,
  StateGroup,
  StateShape,
} from "./plane-kanban-board-data";
export {
  defaultCards,
  defaultColumns,
  defaultCycles,
  defaultLabels,
  defaultMembers,
  defaultModules,
  formatRange,
  moveInOrder,
  orderFromCards,
} from "./plane-kanban-board-data";

export type KanbanBoardTheme = "auto" | "light" | "dark" | "host";
export type CardProperty =
  | "state"
  | "priority"
  | "dates"
  | "startDate"
  | "dueDate"
  | "assignees"
  | "module"
  | "cycle"
  | "labels";

export interface KanbanBoardProps {
  /** One column per state, left to right. */
  columns?: BoardColumn[];
  /** Work items; each names its column. Order within a column is the given order. */
  cards?: BoardCard[];
  members?: BoardMember[];
  labels?: BoardLabel[];
  modules?: BoardModule[];
  cycles?: BoardCycle[];
  /** "auto" (default): light, dark under `.dark`. "light" / "dark": fixed. "host": shadcn tokens. */
  theme?: KanbanBoardTheme;
  /** Marks due dates today (amber) or past (red). Default: the current date. */
  today?: Date | string;
  /** Column ids that start collapsed. */
  defaultCollapsed?: string[];
  /** A card was moved (pointer or keyboard) to `columnId` at `index`. */
  onMove?: (cardId: string, columnId: string, index: number) => void;
  /** The cards after a move, in board order, with their new columns. */
  onCardsChange?: (cards: BoardCard[]) => void;
  /** A card was clicked, or Enter pressed on it. */
  onOpen?: (cardId: string) => void;
  /** The header "+" or the footer "New work item" of a column. */
  onAdd?: (columnId: string) => void;
  /** A card's "More actions" button. */
  onAction?: (cardId: string) => void;
  /** A property pill on a card (the pills are display-only otherwise). */
  onProperty?: (cardId: string, property: CardProperty) => void;
  className?: string;
}

/* -------------------------------------------------------------------------- */
/* Scoped styles                                                              */
/* -------------------------------------------------------------------------- */
// Unlayered CSS, so it outranks Tailwind's layers (and shadcn's `* { border-color }`).

const VARS_LIGHT = `
  --kkb-bg: #ffffff;
  --kkb-col: #f9f9f9;
  --kkb-card: #ffffff;
  --kkb-card-border: #e1e2e3;
  --kkb-card-border-hover: #d5d7d9;
  --kkb-text: #0f0f10;
  --kkb-muted: #494d50;
  --kkb-icon: #313435;
  --kkb-pill-text: #313435;
  --kkb-pill-hover: #fcfcfc;
  --kkb-hover: rgba(9, 11, 11, 0.05);
  --kkb-avatar-ring: #eaebec;
  --kkb-avatar-text: #ffffff;
  --kkb-drop-bg: rgba(58, 106, 224, 0.06);
  --kkb-drop-border: #8fa9ea;
  --kkb-lift: 0 12px 28px -8px rgba(41, 47, 61, 0.22), 0 2px 6px rgba(41, 47, 61, 0.08);
  --kkb-urgent: #c0221f;
  --kkb-high: #c2410c;
  --kkb-medium: #c2760c;
  --kkb-low: #2563eb;
  --kkb-none: #7e858e;
  --kkb-unlit: #aeb4bd;
  --kkb-due-today: #b4470b;
  --kkb-overdue: #c0221f;
  --kkb-cycle-current: #e08e0b;
  --kkb-cycle-upcoming: #3e63dd;
  --kkb-cycle-done: #46a758;
  /* Not in the original (it shows no focus indicator on cards): the kit's focus colour. */
  --kkb-ring: #3a6ae0;`;

const VARS_DARK = `
  --kkb-bg: #141415;
  --kkb-col: #181a1b;
  --kkb-card: #1d1f20;
  --kkb-card-border: #2c2e30;
  --kkb-card-border-hover: #36393a;
  --kkb-text: #e4e6e7;
  --kkb-muted: #afb3b6;
  --kkb-icon: #cacdce;
  --kkb-pill-text: #cacdce;
  --kkb-pill-hover: #222425;
  --kkb-hover: rgba(255, 255, 255, 0.06);
  --kkb-avatar-ring: #222425;
  --kkb-avatar-text: #fafafa;
  --kkb-drop-bg: rgba(122, 156, 245, 0.08);
  --kkb-drop-border: #4d68ad;
  --kkb-lift: 0 12px 28px -8px rgba(0, 0, 0, 0.6), 0 2px 6px rgba(0, 0, 0, 0.3);
  --kkb-urgent: #e7413c;
  --kkb-high: #f97d2e;
  --kkb-medium: #c99b45;
  --kkb-low: #7cb0ff;
  --kkb-none: #858c95;
  --kkb-unlit: #525961;
  --kkb-due-today: #f5a524;
  --kkb-overdue: #f2706c;
  --kkb-cycle-current: #f5a524;
  --kkb-cycle-upcoming: #7a9cf5;
  --kkb-cycle-done: #5bb96b;
  --kkb-ring: #7a9cf5;`;

const VARS_HOST = `
  --kkb-bg: var(--background, #fff);
  --kkb-col: var(--muted, #f5f5f5);
  --kkb-card: var(--card, #fff);
  --kkb-card-border: var(--border, #e5e5e5);
  --kkb-card-border-hover: var(--input, #d4d4d4);
  --kkb-text: var(--card-foreground, #0a0a0a);
  --kkb-muted: var(--muted-foreground, #737373);
  --kkb-icon: var(--foreground, #0a0a0a);
  --kkb-pill-text: var(--foreground, #0a0a0a);
  --kkb-pill-hover: var(--accent, #f5f5f5);
  --kkb-hover: var(--accent, #f5f5f5);
  --kkb-avatar-ring: var(--border, #e5e5e5);
  --kkb-drop-bg: var(--accent, #f5f5f5);
  --kkb-drop-border: var(--ring, #a1a1a1);
  --kkb-ring: var(--ring, #a1a1a1);
  --kkb-font: var(--font-sans, inherit);`;

const VARS_METRICS = `
  --kkb-font: "Inter Variable", Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;`;

const AUTO = '.kkb[data-kesai-theme="auto"]';

const KIT_CSS = `
.kkb {${VARS_LIGHT}${VARS_METRICS}
}
.kkb[data-kesai-theme="dark"], .dark ${AUTO} {${VARS_DARK}
}
@media (prefers-color-scheme: dark) {
  :root:not(.light):not(.dark) ${AUTO} {${VARS_DARK}
  }
}
.kkb[data-kesai-theme="host"] {${VARS_HOST}
}
.kkb, .kkb *, .kkb *::before, .kkb *::after { box-sizing: border-box; }
.kkb {
  font-family: var(--kkb-font); color: var(--kkb-text); letter-spacing: normal;
  -webkit-font-smoothing: antialiased; text-align: left;
}
.kkb button {
  margin: 0; font: inherit; color: inherit; background: none; border: 0; box-shadow: none;
  text-transform: none; cursor: pointer; outline: none;
}
.kkb button:focus-visible { outline: 2px solid var(--kkb-ring); outline-offset: 1px; }
.kkb svg { display: block; flex: 0 0 auto; }

/* board */
.kkb.kkb-board {
  display: flex; align-items: stretch; gap: 16px; width: 100%; height: 100%; min-height: 0;
  padding: 16px; overflow-x: auto; overflow-y: hidden; background: var(--kkb-bg);
  overscroll-behavior-x: contain;
}
.kkb-board[data-dragging] { cursor: grabbing; user-select: none; }

/* column */
.kkb-col {
  position: relative; display: flex; flex: 0 0 336px; flex-direction: column; width: 336px;
  min-height: 0; padding: 8px 8px 8px; border-radius: 8px; background: var(--kkb-col);
}
.kkb-head {
  display: flex; flex: 0 0 auto; align-items: center; gap: 4px; height: 34px; padding: 6px 4px;
  background: var(--kkb-col);
}
.kkb-head-icon { display: flex; flex: 0 0 auto; align-items: center; justify-content: center; width: 20px; height: 20px; }
.kkb-head-name {
  min-width: 0; overflow: hidden; color: var(--kkb-text); font-size: 14px; font-weight: 500;
  line-height: 20px; white-space: nowrap; text-overflow: ellipsis;
}
.kkb-count { flex: 0 0 auto; padding-left: 8px; color: var(--kkb-muted); font-size: 13px; font-weight: 500; line-height: 20px; }
.kkb-head-actions { display: flex; flex: 0 0 auto; align-items: center; gap: 4px; margin-left: auto; }
.kkb .kkb-icon-btn {
  display: inline-flex; align-items: center; justify-content: center; width: 20px; height: 20px;
  padding: 0; border-radius: 4px; color: var(--kkb-icon);
  transition: background-color 100ms ease;
}
.kkb .kkb-icon-btn:hover { background: var(--kkb-hover); }
.kkb-icon-btn svg { width: 14px; height: 14px; }

.kkb-list {
  position: relative; display: flex; flex: 0 1 auto; flex-direction: column; gap: 8px;
  min-height: 0; margin: 0 -4px; padding: 8px 4px 2px; overflow-x: hidden; overflow-y: auto;
  scrollbar-width: thin;
}
.kkb .kkb-foot {
  display: flex; flex: 0 0 auto; align-items: center; gap: 8px; width: 100%; height: 28px;
  margin-top: 6px; padding: 4px 8px; border-radius: 8px; color: var(--kkb-icon);
  font-size: 13px; font-weight: 500; line-height: 20px; text-align: left;
  transition: background-color 100ms ease;
}
.kkb .kkb-foot:hover { background: var(--kkb-hover); }
.kkb-foot svg { width: 14px; height: 14px; }

/* collapsed column: a narrow strip */
.kkb-col.kkb-col-collapsed {
  flex: 0 0 44px; width: 44px; align-items: center; gap: 8px; padding: 8px 0;
}
.kkb-col-collapsed .kkb-head-name, .kkb-col-collapsed .kkb-count {
  writing-mode: vertical-rl; padding-left: 0; overflow: visible;
}
.kkb-strip { display: flex; flex-direction: column; align-items: center; gap: 8px; padding-top: 4px; }

/* card */
.kkb-card {
  position: relative; display: flex; flex: 0 0 auto; flex-direction: column; width: 100%;
  padding: 12px; border: 1px solid var(--kkb-card-border); border-radius: 8px;
  background: var(--kkb-card); color: var(--kkb-text); user-select: none;
  -webkit-touch-callout: none; transition: border-color 150ms ease, box-shadow 150ms ease;
}
.kkb-card:hover { border-color: var(--kkb-card-border-hover); }
.kkb-card[data-picked] { border-color: var(--kkb-ring); box-shadow: var(--kkb-lift); }
.kkb .kkb-card-link {
  position: absolute; inset: -1px; z-index: 0; width: auto; height: auto; padding: 0;
  border-radius: 8px; cursor: pointer;
}
.kkb .kkb-card-link:focus-visible { outline: 2px solid var(--kkb-ring); outline-offset: -2px; }
.kkb-card-top {
  position: relative; display: flex; align-items: center; justify-content: space-between;
  gap: 8px; height: 16px; pointer-events: none;
}
.kkb-card-id { color: var(--kkb-muted); font-size: 12px; font-weight: 500; line-height: 16px; }
.kkb .kkb-more {
  position: relative; z-index: 1; display: inline-flex; align-items: center; justify-content: center;
  width: 22px; height: 22px; margin: -3px -4px -3px 0; padding: 4px; border-radius: 4px;
  color: var(--kkb-icon); opacity: 0; pointer-events: auto;
  transition: opacity 100ms ease, background-color 100ms ease;
}
.kkb-more svg { width: 14px; height: 14px; }
.kkb .kkb-more:hover { background: var(--kkb-hover); }
.kkb-card:hover .kkb-more, .kkb-card:focus-within .kkb-more, .kkb-card[data-kesai-hover] .kkb-more { opacity: 1; }
.kkb-card-title {
  position: relative; margin-top: 12px; overflow: hidden; color: var(--kkb-text);
  font-size: 14px; font-weight: 500; line-height: 21.5px; pointer-events: none;
  display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; overflow-wrap: anywhere;
}
.kkb-pills { position: relative; display: flex; flex-wrap: wrap; gap: 8px; margin-top: 12px; pointer-events: none; }
.kkb .kkb-pill {
  display: inline-flex; flex: 0 0 auto; align-items: center; gap: 4px; max-width: 100%;
  height: 24px; padding: 0 8px; border: 1px solid var(--kkb-card-border); border-radius: 6px;
  background: var(--kkb-card); color: var(--kkb-pill-text); pointer-events: auto;
  font-size: 12px; font-weight: 450; line-height: 14.4px; white-space: nowrap;
  transition: background-color 100ms ease, border-color 100ms ease;
}
.kkb .kkb-pill:hover { background: var(--kkb-pill-hover); border-color: var(--kkb-card-border-hover); }
.kkb .kkb-pill.kkb-pill-bare { padding: 0; border-color: transparent; background: transparent; }
.kkb .kkb-pill.kkb-pill-bare:hover { padding: 0 2px; border-color: var(--kkb-card-border-hover); background: var(--kkb-pill-hover); }
.kkb .kkb-pill[data-tone="placeholder"] { color: var(--kkb-muted); }
.kkb .kkb-pill[data-tone="today"] { color: var(--kkb-due-today); }
.kkb .kkb-pill[data-tone="overdue"] { color: var(--kkb-overdue); }
.kkb-pill svg { width: 14px; height: 14px; }
.kkb-pill-text { min-width: 0; overflow: hidden; text-overflow: ellipsis; }
.kkb-dot { flex: 0 0 auto; width: 8px; height: 8px; border-radius: 9999px; }
.kkb-avatars { display: flex; align-items: center; }
.kkb-avatar {
  display: inline-flex; flex: 0 0 auto; align-items: center; justify-content: center;
  width: 20px; height: 20px; border: 1px solid var(--kkb-avatar-ring); border-radius: 9999px;
  color: var(--kkb-avatar-text); font-size: 9px; font-weight: 450; line-height: 1;
  text-transform: uppercase; background-clip: padding-box;
}
.kkb-avatar::before { content: attr(data-initial); }
.kkb-avatar + .kkb-avatar { margin-left: -6px; }
.kkb-avatar-more { background: var(--kkb-col); color: var(--kkb-text); }

/* drag */
.kkb-card[data-dragging] { opacity: 0.4; }
.kkb-drop {
  flex: 0 0 auto; width: 100%; border: 1px dashed var(--kkb-drop-border); border-radius: 8px;
  background: var(--kkb-drop-bg);
}
.kkb.kkb-overlay {
  position: fixed; z-index: 1000; margin: 0; pointer-events: none; opacity: 0.85;
  transform: rotate(1.5deg);
}
.kkb-overlay .kkb-card { border-color: var(--kkb-card-border-hover); box-shadow: var(--kkb-lift); }
.kkb-overlay .kkb-more { opacity: 1; }

.kkb-sr {
  position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; border: 0;
  overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap;
}

@media (prefers-reduced-motion: reduce) {
  .kkb *, .kkb.kkb-overlay { transition: none !important; }
  .kkb.kkb-overlay { transform: none; }
}
`;

/** Injected once per document (React 19 hoists and de-duplicates by href). */
function KitStyles() {
  return (
    <style href="kesai-plane-kanban-board" precedence="medium">
      {KIT_CSS}
    </style>
  );
}

/* -------------------------------------------------------------------------- */
/* Icons                                                                      */
/* -------------------------------------------------------------------------- */

/** The state's group icon (16px artwork) drawn in the column's colour. */
export function StateIcon({ column, size = 16 }: { column: BoardColumn; size?: number }) {
  const c = column.color;
  const shape = shapeOf(column);
  return (
    <svg
      viewBox="0 0 16 16"
      width={size}
      height={size}
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      {shape === "dashed-ring" && (
        <circle
          cx="8"
          cy="8"
          r="6.25"
          stroke={c}
          strokeWidth="1.4"
          pathLength={28}
          strokeDasharray="1 1"
        />
      )}
      {shape === "ring" && <circle cx="8" cy="8" r="6.25" stroke={c} strokeWidth="1.5" />}
      {shape === "progress" && (
        <>
          <circle
            cx="8"
            cy="8"
            r="6.5"
            stroke={c}
            strokeWidth="1.5"
            pathLength={24}
            strokeDasharray="1.1 0.9"
          />
          <circle cx="8" cy="8" r="3.25" stroke={c} strokeWidth="1.5" />
        </>
      )}
      {shape === "double-ring" && (
        <>
          <circle cx="8" cy="8" r="6.25" stroke={c} strokeWidth="1.5" />
          <circle cx="8" cy="8" r="3" stroke={c} strokeWidth="1.5" />
        </>
      )}
      {shape === "check" && (
        <>
          <circle cx="8" cy="8" r="7" fill={c} />
          <path
            d="M5.1 8.2 7.1 10.1 10.9 6.2"
            stroke="#fff"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}
      {shape === "cross" && (
        <>
          <circle cx="8" cy="8" r="7" fill={c} />
          <path
            d="M5.8 5.8l4.4 4.4M10.2 5.8l-4.4 4.4"
            stroke="#fff"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </>
      )}
    </svg>
  );
}

const BAR_X = [2.75, 6.75, 10.75];
const BAR_H = [4.5, 8.5, 12.5];

/** Signal bars (lit in the priority colour), a "!" square for urgent, a dash for none. */
export function PriorityIcon({ priority, size = 14 }: { priority: Priority; size?: number }) {
  const colour = `var(--kkb-${priority})`;
  return (
    <svg
      viewBox="0 0 16 16"
      width={size}
      height={size}
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      {priority === "urgent" && (
        <>
          <rect x="1.5" y="1.5" width="13" height="13" rx="3" fill={colour} />
          <path d="M8 4.6v4.1" stroke="#fff" strokeWidth="1.7" strokeLinecap="round" />
          <circle cx="8" cy="11.1" r="0.95" fill="#fff" />
        </>
      )}
      {priority === "none" && (
        <path d="M3.5 8h9" stroke={colour} strokeWidth="1.6" strokeLinecap="round" />
      )}
      {priority !== "urgent" &&
        priority !== "none" &&
        BAR_X.map((x, i) => (
          <rect
            key={x}
            x={x}
            y={14 - (BAR_H[i] ?? 0)}
            width="2.5"
            height={BAR_H[i]}
            rx="1.25"
            fill={i < LIT_BARS[priority] ? colour : "var(--kkb-unlit)"}
          />
        ))}
    </svg>
  );
}

/** A module: a rounded square holding four dots. */
function ModuleIcon() {
  return (
    <svg
      viewBox="0 0 16 16"
      width={14}
      height={14}
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <rect x="2" y="2" width="12" height="12" rx="2.5" stroke="currentColor" strokeWidth="1.3" />
      <circle cx="6" cy="6" r="1.05" fill="currentColor" />
      <circle cx="10" cy="6" r="1.05" fill="currentColor" />
      <circle cx="6" cy="10" r="1.05" fill="currentColor" />
      <circle cx="10" cy="10" r="1.05" fill="currentColor" />
    </svg>
  );
}

/** A cycle: half-filled ring (current), dashed ring (upcoming), filled check (completed). */
function CycleIcon({ status }: { status?: BoardCycle["status"] }) {
  if (status === "upcoming") {
    return (
      <svg
        viewBox="0 0 16 16"
        width={14}
        height={14}
        fill="none"
        aria-hidden="true"
        focusable="false"
      >
        <circle
          cx="8"
          cy="8"
          r="6"
          stroke="var(--kkb-cycle-upcoming)"
          strokeWidth="1.4"
          pathLength={24}
          strokeDasharray="1 1"
        />
        <circle cx="8" cy="8" r="2" fill="var(--kkb-cycle-upcoming)" />
      </svg>
    );
  }
  if (status === "completed") {
    return (
      <svg
        viewBox="0 0 16 16"
        width={14}
        height={14}
        fill="none"
        aria-hidden="true"
        focusable="false"
      >
        <circle cx="8" cy="8" r="6.75" fill="var(--kkb-cycle-done)" />
        <path
          d="M5.3 8.2 7.1 9.9 10.7 6.3"
          stroke="#fff"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  const c = status === "current" ? "var(--kkb-cycle-current)" : "currentColor";
  return (
    <svg
      viewBox="0 0 16 16"
      width={14}
      height={14}
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="8" cy="8" r="6.25" stroke={c} strokeWidth="1.5" />
      <path d="M8 4.25a3.75 3.75 0 0 0 0 7.5z" fill={c} />
    </svg>
  );
}

/* -------------------------------------------------------------------------- */
/* Card                                                                       */
/* -------------------------------------------------------------------------- */

interface Lookup {
  members: Map<string, BoardMember>;
  labels: Map<string, BoardLabel>;
  modules: Map<string, BoardModule>;
  cycles: Map<string, BoardCycle>;
}

interface CardViewProps {
  card: BoardCard;
  column: BoardColumn;
  lookup: Lookup;
  today: string;
  /** For ids on the title/id text (accessible name of the card button). */
  idBase: string;
  hintId?: string;
  picked?: boolean;
  dragging?: boolean;
  /** The floating copy under the pointer: inert, no handlers. */
  ghost?: boolean;
  onLinkClick?: () => void;
  onLinkKeyDown?: (e: React.KeyboardEvent<HTMLButtonElement>) => void;
  onAction?: () => void;
  onProperty?: (property: CardProperty) => void;
  onPointerDown?: (e: React.PointerEvent<HTMLDivElement>) => void;
}

function Pill({
  label,
  tone,
  bare,
  onClick,
  children,
}: {
  label: string;
  tone?: "placeholder" | "today" | "overdue" | null;
  bare?: boolean;
  onClick?: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      data-tone={tone ?? undefined}
      onClick={onClick}
      className={cn("kkb-pill", bare && "kkb-pill-bare")}
    >
      {children}
    </button>
  );
}

/** "Labels, none" / "Labels, Bug" / "Labels, 2 labels: Bug, Offline" (keeps the visible text). */
function labelsName(labels: BoardLabel[]): string {
  if (labels.length === 0) return "Labels, none";
  const names = labels.map((l) => l.name).join(", ");
  return labels.length === 1 ? `Labels, ${names}` : `Labels, ${labels.length} labels: ${names}`;
}

function CardView({
  card,
  column,
  lookup,
  today,
  idBase,
  hintId,
  picked,
  dragging,
  ghost,
  onLinkClick,
  onLinkKeyDown,
  onAction,
  onProperty,
  onPointerDown,
}: CardViewProps) {
  const idId = `${idBase}-id`;
  const titleId = `${idBase}-title`;
  const priority = card.priority ?? "none";
  const assignees = (card.assignees ?? [])
    .map((id) => lookup.members.get(id))
    .filter(Boolean) as BoardMember[];
  const labels = (card.labels ?? [])
    .map((id) => lookup.labels.get(id))
    .filter(Boolean) as BoardLabel[];
  const module = card.module ? lookup.modules.get(card.module) : undefined;
  const cycle = card.cycle ? lookup.cycles.get(card.cycle) : undefined;
  const tone = dueTone(card, column.group, today);
  const prop = (p: CardProperty) => (onProperty ? () => onProperty(p) : undefined);

  let dates: React.ReactNode;
  if (card.startDate && card.dueDate) {
    const text = formatRange(card.startDate, card.dueDate);
    dates = (
      <Pill label={`Dates, ${text}`} tone={tone} onClick={prop("dates")}>
        <CalendarClock strokeWidth={1.5} aria-hidden />
        <span className="kkb-pill-text">{text}</span>
      </Pill>
    );
  } else {
    dates = (
      <>
        <Pill
          label={card.startDate ? `Start date, ${formatDay(card.startDate)}` : "Start date, none"}
          tone={card.startDate ? null : "placeholder"}
          onClick={prop("startDate")}
        >
          <CalendarClock strokeWidth={1.5} aria-hidden />
          <span className="kkb-pill-text">
            {card.startDate ? formatDay(card.startDate) : "Start date"}
          </span>
        </Pill>
        <Pill
          label={card.dueDate ? `Due date, ${formatDay(card.dueDate)}` : "Due date, none"}
          tone={card.dueDate ? tone : "placeholder"}
          onClick={prop("dueDate")}
        >
          <Calendar strokeWidth={1.5} aria-hidden />
          <span className="kkb-pill-text">
            {card.dueDate ? formatDay(card.dueDate) : "Due date"}
          </span>
        </Pill>
      </>
    );
  }

  const shown = assignees.slice(0, 3);
  const extra = assignees.length - shown.length;

  return (
    <div
      className="kkb-card"
      data-kesai-item={ghost ? undefined : ""}
      data-value={card.id}
      data-picked={picked ? "" : undefined}
      data-dragging={dragging ? "" : undefined}
      onPointerDown={onPointerDown}
    >
      <button
        type="button"
        className="kkb-card-link"
        aria-labelledby={`${idId} ${titleId}`}
        aria-describedby={hintId}
        aria-pressed={picked ? true : undefined}
        onClick={onLinkClick}
        onKeyDown={onLinkKeyDown}
        onKeyUp={(e) => {
          // A button clicks on Space keyup; Space here picks the card up instead.
          if (e.key === " ") e.preventDefault();
        }}
      />
      <div className="kkb-card-top">
        <span id={idId} className="kkb-card-id">
          {card.id}
        </span>
        <button
          type="button"
          className="kkb-more"
          aria-label={`More actions, ${card.id}`}
          onClick={onAction}
        >
          <MoreHorizontal strokeWidth={1.75} aria-hidden />
        </button>
      </div>
      <div id={titleId} className="kkb-card-title">
        {card.title}
      </div>
      <div className="kkb-pills">
        <Pill label={`State, ${column.name}`} onClick={prop("state")}>
          <StateIcon column={column} size={14} />
          <span className="kkb-pill-text">{column.name}</span>
        </Pill>
        <Pill label={`Priority, ${PRIORITY_NAMES[priority]}`} onClick={prop("priority")}>
          <PriorityIcon priority={priority} />
          <span className="kkb-pill-text">{PRIORITY_NAMES[priority]}</span>
        </Pill>
        {dates}
        {assignees.length > 0 ? (
          <Pill
            label={`Assignees, ${assignees.map((m) => m.name).join(", ")}`}
            bare
            onClick={prop("assignees")}
          >
            <span className="kkb-avatars" aria-hidden="true">
              {shown.map((m) => (
                // The initial is drawn by CSS (data-initial), so the pill's text is its name only.
                <span
                  key={m.id}
                  className="kkb-avatar"
                  data-initial={m.name.slice(0, 1)}
                  style={{ backgroundColor: m.color }}
                />
              ))}
              {extra > 0 && (
                <span className="kkb-avatar kkb-avatar-more" data-initial={`+${extra}`} />
              )}
            </span>
          </Pill>
        ) : (
          <Pill label="Assignees, none" onClick={prop("assignees")}>
            <Users strokeWidth={1.5} aria-hidden />
          </Pill>
        )}
        <Pill label={`Module, ${module?.name ?? "none"}`} onClick={prop("module")}>
          <ModuleIcon />
          {module && <span className="kkb-pill-text">{module.name}</span>}
        </Pill>
        <Pill label={`Cycle, ${cycle?.name ?? "none"}`} onClick={prop("cycle")}>
          <CycleIcon status={cycle?.status} />
          {cycle && <span className="kkb-pill-text">{cycle.name}</span>}
        </Pill>
        <Pill label={labelsName(labels)} onClick={prop("labels")}>
          {labels[0] ? (
            <span className="kkb-dot" style={{ backgroundColor: labels[0].color }} aria-hidden />
          ) : (
            <Tag strokeWidth={1.5} aria-hidden />
          )}
          {labels.length === 1 && <span className="kkb-pill-text">{labels[0]?.name}</span>}
          {labels.length > 1 && <span className="kkb-pill-text">{labels.length} labels</span>}
        </Pill>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Board                                                                      */
/* -------------------------------------------------------------------------- */

interface Target {
  column: string;
  index: number;
}

interface PointerDrag {
  cardId: string;
  pointerId: number;
  pointerType: string;
  startX: number;
  startY: number;
  x: number;
  y: number;
  started: boolean;
  offsetX: number;
  offsetY: number;
  width: number;
  height: number;
  /** Per column: the other cards' midpoints in list-content coordinates, measured at start. */
  mids: Map<string, number[]>;
  target: Target | null;
  timer: number | null;
}

interface DragView {
  cardId: string;
  x: number;
  y: number;
  offsetX: number;
  offsetY: number;
  width: number;
  height: number;
  target: Target | null;
}

interface Picked {
  cardId: string;
  from: Target;
  snapshot: BoardOrder;
}

const DRAG_DISTANCE = 4;
const TOUCH_DELAY = 250;
const EDGE = 48;

const toIso = (d: Date | string | undefined) =>
  d === undefined ? isoDay(new Date()) : typeof d === "string" ? d.slice(0, 10) : isoDay(d);

export function KanbanBoard({
  columns = defaultColumns,
  cards: cardsProp = defaultCards,
  members = defaultMembers,
  labels = defaultLabels,
  modules = defaultModules,
  cycles = defaultCycles,
  theme = "auto",
  today: todayProp,
  defaultCollapsed,
  onMove,
  onCardsChange,
  onOpen,
  onAdd,
  onAction,
  onProperty,
  className,
}: KanbanBoardProps) {
  const today = toIso(todayProp);
  const baseId = React.useId();
  const hintId = `${baseId}-hint`;

  const lookup = React.useMemo<Lookup>(
    () => ({
      members: new Map(members.map((m) => [m.id, m])),
      labels: new Map(labels.map((l) => [l.id, l])),
      modules: new Map(modules.map((m) => [m.id, m])),
      cycles: new Map(cycles.map((c) => [c.id, c])),
    }),
    [members, labels, modules, cycles],
  );

  /* ---- cards and their order ---- */
  const [cardMap, setCardMap] = React.useState(() => new Map(cardsProp.map((c) => [c.id, c])));
  const [order, setOrder] = React.useState<BoardOrder>(() => orderFromCards(columns, cardsProp));
  React.useEffect(() => {
    setCardMap(new Map(cardsProp.map((c) => [c.id, c])));
    setOrder(orderFromCards(columns, cardsProp));
  }, [cardsProp, columns]);
  const orderRef = React.useRef(order);
  orderRef.current = order;

  const columnById = React.useMemo(() => new Map(columns.map((c) => [c.id, c])), [columns]);

  /* ---- collapse ---- */
  const [collapsed, setCollapsed] = React.useState<Set<string>>(() => new Set(defaultCollapsed));
  const refocusToggle = React.useRef<string | null>(null);
  const toggle = (columnId: string) => {
    refocusToggle.current = columnId;
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(columnId)) next.delete(columnId);
      else next.add(columnId);
      return next;
    });
  };

  /* ---- announcements ---- */
  const [message, setMessage] = React.useState("");
  const announce = React.useCallback((text: string) => {
    // Clear first so a repeated sentence is read again.
    setMessage("");
    window.requestAnimationFrame(() => setMessage(text));
  }, []);

  const rootRef = React.useRef<HTMLDivElement>(null);

  const position = (o: BoardOrder, cardId: string) => {
    const at = locate(o, cardId);
    if (!at) return "";
    const name = columnById.get(at.column)?.name ?? at.column;
    return `${name}, position ${at.index + 1} of ${o[at.column]?.length ?? 0}`;
  };

  /** Commit a finished move: event, callbacks. `next` is the order after the move. */
  const finishMove = (cardId: string, from: Target, next: BoardOrder) => {
    const at = locate(next, cardId);
    if (!at) return;
    if (at.column === from.column && at.index === from.index) return;
    const card = cardMap.get(cardId);
    let nextMap = cardMap;
    if (card && card.column !== at.column) {
      nextMap = new Map(cardMap);
      nextMap.set(cardId, { ...card, column: at.column });
      setCardMap(nextMap);
    }
    rootRef.current?.dispatchEvent(
      new CustomEvent("kesai:run", { bubbles: true, detail: { value: cardId, column: at.column } }),
    );
    onMove?.(cardId, at.column, at.index);
    if (onCardsChange) {
      const list: BoardCard[] = [];
      for (const col of columns) {
        for (const id of next[col.id] ?? []) {
          const c = nextMap.get(id);
          if (c) list.push(c);
        }
      }
      onCardsChange(list);
    }
  };

  /* ---- keyboard move ---- */
  const [picked, setPicked] = React.useState<Picked | null>(null);

  const focusCard = React.useCallback((cardId: string) => {
    const root = rootRef.current;
    const el = root?.querySelector<HTMLElement>(
      `[data-kesai-item][data-value="${CSS.escape(cardId)}"] .kkb-card-link`,
    );
    if (el && document.activeElement !== el) el.focus({ preventScroll: true });
    el?.closest(".kkb-card")?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, []);

  // Keep focus on the card while it moves (it remounts in its new column) and after a cancel.
  const refocusCard = React.useRef<string | null>(null);
  React.useLayoutEffect(() => {
    const id = picked?.cardId ?? refocusCard.current;
    refocusCard.current = null;
    if (id) focusCard(id);
  });

  React.useLayoutEffect(() => {
    const id = refocusToggle.current;
    if (!id) return;
    refocusToggle.current = null;
    rootRef.current?.querySelector<HTMLElement>(`[data-toggle-for="${CSS.escape(id)}"]`)?.focus();
  });

  const openColumns = columns.filter((c) => !collapsed.has(c.id));

  const drop = (p: Picked, keepFocus = true) => {
    const next = orderRef.current;
    setPicked(null);
    if (keepFocus) refocusCard.current = p.cardId;
    announce(`Dropped ${p.cardId} in ${position(next, p.cardId)}.`);
    finishMove(p.cardId, p.from, next);
  };

  const onCardKeyDown = (cardId: string) => (e: React.KeyboardEvent<HTMLButtonElement>) => {
    const p = picked?.cardId === cardId ? picked : null;
    if (e.key === " ") {
      e.preventDefault();
      if (p) {
        drop(p);
        return;
      }
      const from = locate(orderRef.current, cardId);
      if (!from) return;
      setPicked({ cardId, from, snapshot: orderRef.current });
      announce(
        `Picked up ${cardId}, in ${position(orderRef.current, cardId)}. Arrow keys move it, Space drops it, Escape cancels.`,
      );
      return;
    }
    if (!p) return;
    const at = locate(orderRef.current, cardId);
    if (!at) return;
    let target: Target | null = null;
    switch (e.key) {
      case "Enter":
        e.preventDefault();
        drop(p);
        return;
      case "Tab":
        drop(p, false);
        return;
      case "Escape": {
        e.preventDefault();
        setOrder(p.snapshot);
        orderRef.current = p.snapshot;
        setPicked(null);
        refocusCard.current = cardId;
        announce(`Move cancelled. ${cardId} is back in ${position(p.snapshot, cardId)}.`);
        return;
      }
      case "ArrowUp":
        e.preventDefault();
        if (at.index > 0) target = { column: at.column, index: at.index - 1 };
        break;
      case "ArrowDown":
        e.preventDefault();
        if (at.index < (orderRef.current[at.column]?.length ?? 0) - 1)
          target = { column: at.column, index: at.index + 1 };
        break;
      case "ArrowLeft":
      case "ArrowRight": {
        e.preventDefault();
        const i = openColumns.findIndex((c) => c.id === at.column);
        const col = openColumns[i + (e.key === "ArrowLeft" ? -1 : 1)];
        if (i >= 0 && col) {
          const len = orderRef.current[col.id]?.length ?? 0;
          target = { column: col.id, index: Math.min(at.index, len) };
        }
        break;
      }
      default:
        return;
    }
    if (!target) return;
    const next = moveInOrder(orderRef.current, cardId, target.column, target.index);
    orderRef.current = next;
    setOrder(next);
    setPicked({ ...p });
    announce(`Moved to ${position(next, cardId)}.`);
  };

  /* ---- pointer drag ---- */
  const dragRef = React.useRef<PointerDrag | null>(null);
  const [dragView, setDragView] = React.useState<DragView | null>(null);
  const suppressClick = React.useRef(false);
  const rafRef = React.useRef<number | null>(null);

  const listOf = (columnId: string) =>
    rootRef.current?.querySelector<HTMLElement>(
      `[data-column-id="${CSS.escape(columnId)}"] .kkb-list`,
    ) ?? null;

  const computeTarget = React.useCallback((d: PointerDrag): Target | null => {
    const root = rootRef.current;
    if (!root) return d.target;
    let best: HTMLElement | null = null;
    for (const el of root.querySelectorAll<HTMLElement>("[data-column-id]:not([data-collapsed])")) {
      const r = el.getBoundingClientRect();
      if (d.x >= r.left - 8 && d.x <= r.right + 8) {
        best = el;
        break;
      }
    }
    if (!best) return d.target;
    const columnId = best.dataset.columnId ?? "";
    const list = best.querySelector<HTMLElement>(".kkb-list");
    const mids = d.mids.get(columnId) ?? [];
    if (!list) return { column: columnId, index: mids.length };
    const y = d.y - list.getBoundingClientRect().top + list.scrollTop;
    return { column: columnId, index: mids.filter((m) => m < y).length };
  }, []);

  const endDrag = React.useCallback(
    (commit: boolean) => {
      const d = dragRef.current;
      dragRef.current = null;
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
      if (!d) return;
      if (d.timer !== null) window.clearTimeout(d.timer);
      if (!d.started) return;
      suppressClick.current = true;
      window.setTimeout(() => {
        suppressClick.current = false;
      }, 0);
      setDragView(null);
      if (!commit || !d.target) {
        announce(`Move cancelled. ${d.cardId} is back in ${position(orderRef.current, d.cardId)}.`);
        return;
      }
      const from = locate(orderRef.current, d.cardId);
      if (!from) return;
      const next = moveInOrder(orderRef.current, d.cardId, d.target.column, d.target.index);
      orderRef.current = next;
      setOrder(next);
      announce(`Dropped ${d.cardId} in ${position(next, d.cardId)}.`);
      finishMove(d.cardId, from, next);
    },
    [announce, finishMove, position],
  );

  const publish = React.useCallback((d: PointerDrag) => {
    setDragView({
      cardId: d.cardId,
      x: d.x,
      y: d.y,
      offsetX: d.offsetX,
      offsetY: d.offsetY,
      width: d.width,
      height: d.height,
      target: d.target,
    });
  }, []);

  /** Edge auto-scroll while dragging: the board sideways, the column list under the pointer. */
  const tick = React.useCallback(() => {
    const d = dragRef.current;
    const root = rootRef.current;
    if (!d?.started || !root) return;
    const r = root.getBoundingClientRect();
    let moved = false;
    if (d.x < r.left + EDGE) {
      root.scrollLeft -= Math.ceil((r.left + EDGE - d.x) / 4);
      moved = true;
    } else if (d.x > r.right - EDGE) {
      root.scrollLeft += Math.ceil((d.x - (r.right - EDGE)) / 4);
      moved = true;
    }
    const list = d.target ? listOf(d.target.column) : null;
    if (list) {
      const lr = list.getBoundingClientRect();
      if (d.y < lr.top + 32 && d.y > lr.top - 40) {
        list.scrollTop -= 8;
        moved = true;
      } else if (d.y > lr.bottom - 32 && d.y < lr.bottom + 40) {
        list.scrollTop += 8;
        moved = true;
      }
    }
    if (moved) {
      d.target = computeTarget(d);
      publish(d);
    }
    rafRef.current = requestAnimationFrame(tick);
  }, [computeTarget, publish]);

  const startDrag = React.useCallback(
    (d: PointerDrag, cardEl: HTMLElement) => {
      const rect = cardEl.getBoundingClientRect();
      d.started = true;
      d.offsetX = d.startX - rect.left;
      d.offsetY = d.startY - rect.top;
      d.width = rect.width;
      d.height = rect.height;
      // Midpoints of the other cards, in each list's content coordinates.
      for (const [columnId, ids] of Object.entries(orderRef.current)) {
        const list = listOf(columnId);
        if (!list) continue;
        const top = list.getBoundingClientRect().top - list.scrollTop;
        const mids: number[] = [];
        for (const id of ids) {
          if (id === d.cardId) continue;
          const el = list.querySelector<HTMLElement>(`[data-value="${CSS.escape(id)}"]`);
          if (!el) continue;
          const r = el.getBoundingClientRect();
          mids.push(r.top - top + r.height / 2);
        }
        d.mids.set(columnId, mids);
      }
      d.target = locate(orderRef.current, d.cardId);
      d.target = computeTarget(d);
      publish(d);
      announce(`Picked up ${d.cardId}.`);
      rafRef.current = requestAnimationFrame(tick);
    },
    [announce, computeTarget, publish, tick],
  );

  React.useEffect(() => {
    const onMoveEvt = (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d || e.pointerId !== d.pointerId) return;
      d.x = e.clientX;
      d.y = e.clientY;
      if (!d.started) {
        const far = Math.hypot(d.x - d.startX, d.y - d.startY) > DRAG_DISTANCE;
        if (!far) return;
        if (d.pointerType !== "mouse") {
          // Touch and pen: moving before the hold delay is a scroll, not a drag.
          endDrag(false);
          return;
        }
        const el = rootRef.current?.querySelector<HTMLElement>(
          `[data-kesai-item][data-value="${CSS.escape(d.cardId)}"]`,
        );
        if (!el) return;
        startDrag(d, el);
        return;
      }
      d.target = computeTarget(d);
      publish(d);
    };
    const onUp = (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d || e.pointerId !== d.pointerId) return;
      endDrag(true);
    };
    const onCancel = (e: PointerEvent) => {
      const d = dragRef.current;
      if (!d || e.pointerId !== d.pointerId) return;
      endDrag(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && dragRef.current?.started) {
        e.preventDefault();
        endDrag(false);
      }
    };
    // While a touch drag runs, the page must not scroll under it.
    const onTouchMove = (e: TouchEvent) => {
      if (dragRef.current?.started) e.preventDefault();
    };
    window.addEventListener("pointermove", onMoveEvt);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onCancel);
    window.addEventListener("keydown", onKey, true);
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    return () => {
      window.removeEventListener("pointermove", onMoveEvt);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onCancel);
      window.removeEventListener("keydown", onKey, true);
      window.removeEventListener("touchmove", onTouchMove);
    };
  }, [computeTarget, endDrag, publish, startDrag]);

  const onCardPointerDown = (cardId: string) => (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0 || dragRef.current || picked) return;
    const d: PointerDrag = {
      cardId,
      pointerId: e.pointerId,
      pointerType: e.pointerType,
      startX: e.clientX,
      startY: e.clientY,
      x: e.clientX,
      y: e.clientY,
      started: false,
      offsetX: 0,
      offsetY: 0,
      width: 0,
      height: 0,
      mids: new Map(),
      target: null,
      timer: null,
    };
    dragRef.current = d;
    if (e.pointerType !== "mouse") {
      const el = e.currentTarget;
      d.timer = window.setTimeout(() => {
        d.timer = null;
        if (dragRef.current === d && !d.started) startDrag(d, el);
      }, TOUCH_DELAY);
    }
  };

  /* ---- render ---- */
  const dragId = dragView?.cardId ?? null;

  const renderList = (column: BoardColumn) => {
    const ids = order[column.id] ?? [];
    const nodes: React.ReactNode[] = [];
    const visible = dragId ? ids.filter((id) => id !== dragId) : ids;
    const dropAt =
      dragView?.target?.column === column.id ? Math.min(dragView.target.index, visible.length) : -1;
    visible.forEach((id, index) => {
      if (index === dropAt) nodes.push(<DropSlot key="kkb-drop" height={dragView?.height ?? 0} />);
      const card = cardMap.get(id);
      if (!card) return;
      nodes.push(
        <CardView
          key={id}
          card={card}
          column={column}
          lookup={lookup}
          today={today}
          idBase={`${baseId}-${id}`}
          hintId={hintId}
          picked={picked?.cardId === id}
          onPointerDown={onCardPointerDown(id)}
          onLinkClick={() => {
            if (suppressClick.current) return;
            onOpen?.(id);
          }}
          onLinkKeyDown={onCardKeyDown(id)}
          onAction={() => onAction?.(id)}
          onProperty={onProperty ? (p) => onProperty(id, p) : undefined}
        />,
      );
    });
    if (dropAt === visible.length)
      nodes.push(<DropSlot key="kkb-drop" height={dragView?.height ?? 0} />);
    return nodes;
  };

  const dragCard = dragId ? cardMap.get(dragId) : undefined;
  const dragColumn = dragCard
    ? columnById.get(locate(order, dragCard.id)?.column ?? "")
    : undefined;

  return (
    <div
      ref={rootRef}
      data-kesai-part="kanban-board"
      data-kesai-theme={theme}
      data-dragging={dragView ? "" : undefined}
      onClickCapture={(e) => {
        if (suppressClick.current) {
          e.preventDefault();
          e.stopPropagation();
        }
      }}
      className={cn("kkb kkb-board", className)}
    >
      <KitStyles />
      {columns.map((column) => {
        const count = order[column.id]?.length ?? 0;
        const name = `${column.name} column, ${count} ${count === 1 ? "item" : "items"}`;
        if (collapsed.has(column.id)) {
          return (
            <section
              key={column.id}
              aria-label={name}
              data-column-id={column.id}
              data-collapsed=""
              className="kkb-col kkb-col-collapsed"
            >
              <button
                type="button"
                className="kkb-icon-btn"
                aria-label={`Expand ${column.name}`}
                aria-expanded={false}
                data-toggle-for={column.id}
                onClick={() => toggle(column.id)}
              >
                <Maximize2 strokeWidth={1.5} aria-hidden />
              </button>
              <div className="kkb-strip">
                <span className="kkb-head-icon">
                  <StateIcon column={column} />
                </span>
                <span className="kkb-head-name">{column.name}</span>
                <span className="kkb-count">{count}</span>
              </div>
            </section>
          );
        }
        return (
          <section key={column.id} aria-label={name} data-column-id={column.id} className="kkb-col">
            <div className="kkb-head">
              <span className="kkb-head-icon">
                <StateIcon column={column} />
              </span>
              <span className="kkb-head-name">{column.name}</span>
              <span className="kkb-count">{count}</span>
              <span className="kkb-head-actions">
                <button
                  type="button"
                  className="kkb-icon-btn"
                  aria-label={`Collapse ${column.name}`}
                  aria-expanded={true}
                  data-toggle-for={column.id}
                  onClick={() => toggle(column.id)}
                >
                  <Minimize2 strokeWidth={1.5} aria-hidden />
                </button>
                <button
                  type="button"
                  className="kkb-icon-btn"
                  aria-label={`Add work item to ${column.name}`}
                  onClick={() => onAdd?.(column.id)}
                >
                  <Plus strokeWidth={1.5} aria-hidden />
                </button>
              </span>
            </div>
            <div className="kkb-list">{renderList(column)}</div>
            <button
              type="button"
              className="kkb-foot"
              aria-label={`New work item in ${column.name}`}
              onClick={() => onAdd?.(column.id)}
            >
              <Plus strokeWidth={1.5} aria-hidden />
              New work item
            </button>
          </section>
        );
      })}
      <p id={hintId} hidden>
        Enter opens the work item. Space picks it up; then the arrow keys move it, Space drops it
        and Escape cancels.
      </p>
      <div aria-live="polite" aria-atomic="true" className="kkb-sr">
        {message}
      </div>
      {dragView &&
        dragCard &&
        dragColumn &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            aria-hidden="true"
            inert
            data-kesai-theme={theme}
            className="kkb kkb-overlay"
            style={{
              left: dragView.x - dragView.offsetX,
              top: dragView.y - dragView.offsetY,
              width: dragView.width,
            }}
          >
            <CardView
              card={dragCard}
              column={columnById.get(dragView.target?.column ?? "") ?? dragColumn}
              lookup={lookup}
              today={today}
              idBase={`${baseId}-ghost`}
              ghost
            />
          </div>,
          document.body,
        )}
    </div>
  );
}

function DropSlot({ height }: { height: number }) {
  return <div className="kkb-drop" style={{ height }} aria-hidden="true" />;
}
