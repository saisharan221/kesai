export const STATE_GROUPS = ["backlog", "unstarted", "started", "completed", "cancelled"] as const;
// The notice follows the first statement on purpose: the shadcn CLI drops a comment block
// that opens a file, and it has to reach your copy.
//
// SPDX-License-Identifier: MIT
// Behaviour modelled on Plane (AGPL-3.0); no Plane code
//
// Data model, example board and pure helpers for the kanban board: columns are workflow states,
// cards are work items, and moving a card is a pure function over the column → card-id map.

export type StateGroup = (typeof STATE_GROUPS)[number];
/** State icon artwork. Each group has a default; a `started` state can pick "double-ring". */
export type StateShape = "dashed-ring" | "ring" | "progress" | "double-ring" | "check" | "cross";
export type Priority = "urgent" | "high" | "medium" | "low" | "none";

export interface BoardColumn {
  id: string;
  name: string;
  /** Any CSS colour; the state icon is drawn in it. */
  color: string;
  group: StateGroup;
  shape?: StateShape;
}

export interface BoardMember {
  id: string;
  name: string;
  /** Avatar disc colour (white initial on it). */
  color: string;
}

export interface BoardLabel {
  id: string;
  name: string;
  color: string;
}

export interface BoardCycle {
  id: string;
  name: string;
  /** "current" draws a half-filled ring, "upcoming" a dashed ring, "completed" a filled check. */
  status: "current" | "upcoming" | "completed";
}

export interface BoardModule {
  id: string;
  name: string;
}

export interface BoardCard {
  id: string;
  /** Column (state) id. */
  column: string;
  title: string;
  priority?: Priority;
  /** ISO dates, "YYYY-MM-DD". */
  startDate?: string;
  dueDate?: string;
  /** Member ids. */
  assignees?: string[];
  /** Label ids; the first one's colour leads the "<n> labels" pill. */
  labels?: string[];
  module?: string;
  cycle?: string;
}

/** Column id → card ids, top to bottom. */
export type BoardOrder = Record<string, string[]>;

export const GROUP_SHAPE: Record<StateGroup, StateShape> = {
  backlog: "dashed-ring",
  unstarted: "ring",
  started: "progress",
  completed: "check",
  cancelled: "cross",
};

export const shapeOf = (column: BoardColumn): StateShape =>
  column.shape ?? GROUP_SHAPE[column.group];

export const PRIORITY_NAMES: Record<Priority, string> = {
  urgent: "Urgent",
  high: "High",
  medium: "Medium",
  low: "Low",
  none: "None",
};

/** How many of the three signal bars are lit. */
export const LIT_BARS: Record<Priority, number> = {
  urgent: 3,
  high: 3,
  medium: 2,
  low: 1,
  none: 0,
};

/* -------------------------------------------------------------------------- */
/* Example board (fictional project "Orbit", used when no props are passed)   */
/* -------------------------------------------------------------------------- */

export const defaultColumns: BoardColumn[] = [
  { id: "backlog", name: "Backlog", color: "#60646C", group: "backlog" },
  { id: "todo", name: "Todo", color: "#60646C", group: "unstarted" },
  { id: "in-progress", name: "In Progress", color: "#F59E0B", group: "started" },
  { id: "in-review", name: "In Review", color: "#6E56CF", group: "started", shape: "double-ring" },
  { id: "done", name: "Done", color: "#46A758", group: "completed" },
  { id: "cancelled", name: "Cancelled", color: "#9AA4BC", group: "cancelled" },
];

export const defaultMembers: BoardMember[] = [
  { id: "priya", name: "priya", color: "#a5261d" },
  { id: "ilya", name: "ilya", color: "#5d4cb3" },
  { id: "jun", name: "jun", color: "#a5261d" },
  { id: "sela", name: "sela", color: "#1e4fc2" },
  { id: "teo", name: "teo", color: "#b3488f" },
];

export const defaultLabels: BoardLabel[] = [
  { id: "performance", name: "Performance", color: "#F76B15" },
  { id: "offline", name: "Offline", color: "#0090FF" },
  { id: "bug", name: "Bug", color: "#E5484D" },
  { id: "feature", name: "Feature", color: "#3E63DD" },
  { id: "design", name: "Design", color: "#D6409F" },
  { id: "accessibility", name: "Accessibility", color: "#12A594" },
  { id: "tech-debt", name: "Tech debt", color: "#8E8C99" },
];

export const defaultModules: BoardModule[] = [
  { id: "offline-sync", name: "Offline sync" },
  { id: "push", name: "Push notifications" },
  { id: "onboarding", name: "Onboarding v2" },
  { id: "map", name: "Map view" },
];

export const defaultCycles: BoardCycle[] = [
  { id: "sprint-15", name: "Sprint 15", status: "current" },
  { id: "sprint-16", name: "Sprint 16", status: "upcoming" },
];

/** Newest first within a column. */
export const defaultCards: BoardCard[] = [
  // Backlog
  {
    id: "ORB-17",
    column: "backlog",
    title: "Cache job attachments for offline viewing",
    priority: "medium",
    startDate: "2026-12-08",
    dueDate: "2026-12-16",
    assignees: ["priya"],
    labels: ["performance", "offline"],
    module: "offline-sync",
    cycle: "sprint-15",
  },
  {
    id: "ORB-12",
    column: "backlog",
    title: "Badge count on the app icon",
    priority: "none",
    assignees: ["ilya"],
    labels: ["feature"],
    module: "push",
  },
  {
    id: "ORB-11",
    column: "backlog",
    title: "Empty state for a crew with no jobs",
    priority: "low",
    dueDate: "2026-12-31",
    assignees: ["sela"],
    labels: ["design"],
    module: "onboarding",
    cycle: "sprint-16",
  },
  {
    id: "ORB-9",
    column: "backlog",
    title: "Remove the legacy image cache",
    priority: "low",
    labels: ["tech-debt"],
  },
  {
    id: "ORB-6",
    column: "backlog",
    title: "Cold start takes 4 s on older phones",
    priority: "high",
    assignees: ["ilya"],
    labels: ["performance"],
    cycle: "sprint-16",
  },
  // Todo
  {
    id: "ORB-16",
    column: "todo",
    title: "Profile photo upload fails over 5 MB",
    priority: "high",
    startDate: "2026-12-07",
    dueDate: "2026-12-11",
    assignees: ["teo"],
    labels: ["bug"],
    cycle: "sprint-15",
  },
  {
    id: "ORB-13",
    column: "todo",
    title: "Quiet hours for job reminders",
    priority: "medium",
    startDate: "2026-12-10",
    dueDate: "2026-12-19",
    assignees: ["ilya"],
    labels: ["feature"],
    module: "push",
    cycle: "sprint-15",
  },
  {
    id: "ORB-10",
    column: "todo",
    title: "Welcome checklist for new crews",
    priority: "medium",
    startDate: "2026-12-16",
    dueDate: "2026-12-27",
    assignees: ["sela", "teo"],
    labels: ["design", "feature"],
    module: "onboarding",
    cycle: "sprint-16",
  },
  {
    id: "ORB-5",
    column: "todo",
    title: "VoiceOver reads the task count twice",
    priority: "medium",
    dueDate: "2026-12-13",
    assignees: ["sela"],
    labels: ["accessibility", "bug"],
    cycle: "sprint-15",
  },
  {
    id: "ORB-2",
    column: "todo",
    title: "Show a banner when the device is offline",
    priority: "high",
    startDate: "2026-12-06",
    dueDate: "2026-12-12",
    assignees: ["sela"],
    labels: ["feature", "offline", "design"],
    module: "offline-sync",
    cycle: "sprint-15",
  },
  // In Progress
  {
    id: "ORB-4",
    column: "in-progress",
    title: "Crash when rotating the map on tablets",
    priority: "urgent",
    startDate: "2026-12-04",
    dueDate: "2026-12-07",
    assignees: ["jun"],
    labels: ["bug"],
    module: "map",
    cycle: "sprint-15",
  },
  {
    id: "ORB-1",
    column: "in-progress",
    title: "Sync queue drops edits made while the app is backgrounded",
    priority: "urgent",
    startDate: "2026-12-03",
    dueDate: "2026-12-09",
    assignees: ["priya"],
    labels: ["bug", "offline"],
    module: "offline-sync",
    cycle: "sprint-15",
  },
  // In Review
  {
    id: "ORB-14",
    column: "in-review",
    title: "Dark map tiles follow the system theme",
    priority: "low",
    startDate: "2026-12-05",
    dueDate: "2026-12-10",
    assignees: ["jun"],
    labels: ["design"],
    module: "map",
    cycle: "sprint-15",
  },
  {
    id: "ORB-3",
    column: "in-review",
    title: "Conflict screen for edits made on two devices",
    priority: "high",
    startDate: "2026-12-01",
    dueDate: "2026-12-08",
    assignees: ["priya", "jun"],
    labels: ["feature", "offline"],
    module: "offline-sync",
    cycle: "sprint-15",
  },
  // Done
  {
    id: "ORB-18",
    column: "done",
    title: "Pin favourite job sites to the top",
    priority: "none",
    assignees: ["teo"],
    labels: ["feature"],
    module: "map",
  },
  {
    id: "ORB-8",
    column: "done",
    title: "Magic-link sign-in on Android",
    priority: "high",
    startDate: "2026-11-23",
    dueDate: "2026-11-30",
    assignees: ["priya"],
    labels: ["feature"],
    module: "onboarding",
  },
  {
    id: "ORB-7",
    column: "done",
    title: "Retry uploads with exponential backoff",
    priority: "medium",
    startDate: "2026-11-24",
    dueDate: "2026-12-02",
    assignees: ["ilya"],
    labels: ["offline"],
    module: "offline-sync",
  },
  // Cancelled
  {
    id: "ORB-15",
    column: "cancelled",
    title: "Larger tap targets on the job card",
    priority: "low",
    assignees: ["sela"],
    labels: ["design", "accessibility"],
  },
];

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

/** Group cards by column, keeping their given order. Cards in unknown columns are dropped. */
export function orderFromCards(columns: BoardColumn[], cards: BoardCard[]): BoardOrder {
  const order: BoardOrder = Object.fromEntries(columns.map((c) => [c.id, [] as string[]]));
  for (const card of cards) order[card.column]?.push(card.id);
  return order;
}

/** Where a card is: its column and index, or null. */
export function locate(
  order: BoardOrder,
  cardId: string,
): { column: string; index: number } | null {
  for (const [column, ids] of Object.entries(order)) {
    const index = ids.indexOf(cardId);
    if (index >= 0) return { column, index };
  }
  return null;
}

/** A new order with `cardId` moved to `column` at `index` (clamped). Pure. */
export function moveInOrder(
  order: BoardOrder,
  cardId: string,
  column: string,
  index: number,
): BoardOrder {
  const next: BoardOrder = {};
  for (const [col, ids] of Object.entries(order)) next[col] = ids.filter((id) => id !== cardId);
  const target = next[column];
  if (!target) return order;
  const at = Math.max(0, Math.min(index, target.length));
  target.splice(at, 0, cardId);
  return next;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function parseDay(iso: string): { y: number; m: number; d: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!match) return null;
  return { y: Number(match[1]), m: Number(match[2]) - 1, d: Number(match[3]) };
}

const pad = (n: number) => String(n).padStart(2, "0");

/** "Dec 31, 2026". */
export function formatDay(iso: string): string {
  const p = parseDay(iso);
  return p ? `${MONTHS[p.m]} ${pad(p.d)}, ${p.y}` : iso;
}

/** "Dec 08 - 16, 2026", "Nov 28 - Dec 04, 2026", "Dec 28, 2026 - Jan 04, 2027". */
export function formatRange(start: string, end: string): string {
  const a = parseDay(start);
  const b = parseDay(end);
  if (!a || !b) return `${start} - ${end}`;
  if (a.y !== b.y) return `${formatDay(start)} - ${formatDay(end)}`;
  if (a.m !== b.m) return `${MONTHS[a.m]} ${pad(a.d)} - ${MONTHS[b.m]} ${pad(b.d)}, ${b.y}`;
  return `${MONTHS[a.m]} ${pad(a.d)} - ${pad(b.d)}, ${b.y}`;
}

/** "YYYY-MM-DD" for a local date. */
export const isoDay = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

/** "overdue" (due before today), "today" (due today) or null. Done/cancelled cards are never late. */
export function dueTone(
  card: BoardCard,
  group: StateGroup | undefined,
  today: string,
): "overdue" | "today" | null {
  if (!card.dueDate || group === "completed" || group === "cancelled") return null;
  const due = card.dueDate.slice(0, 10);
  if (due < today) return "overdue";
  return due === today ? "today" : null;
}
