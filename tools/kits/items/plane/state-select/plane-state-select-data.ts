export const STATE_GROUPS = ["backlog", "unstarted", "started", "completed", "cancelled"] as const;
// The notice follows the first statement on purpose: the shadcn CLI drops a comment block
// that opens a file, and it has to reach your copy.
//
// SPDX-License-Identifier: MIT
// Behaviour modelled on Plane (AGPL-3.0); no Plane code
//
// Data model and pure helpers for the state select: a state's group decides its icon and its
// place in the list; the search is a case-insensitive substring match on the name.
// STATE_GROUPS (above) is the group list, in list order.

export type StateGroup = (typeof STATE_GROUPS)[number];

/** Icon artwork. Each group has a default; `started` states can pick the progress or ring look. */
export type StateShape = "dashed-ring" | "ring" | "progress" | "double-ring" | "check" | "cross";

export interface WorkflowState {
  id: string;
  name: string;
  /** Any CSS colour; the icon is drawn in it. */
  color: string;
  group: StateGroup;
  /** Overrides the group's icon (e.g. "double-ring" for a review step). */
  shape?: StateShape;
}

export const GROUP_SHAPE: Record<StateGroup, StateShape> = {
  backlog: "dashed-ring",
  unstarted: "ring",
  started: "progress",
  completed: "check",
  cancelled: "cross",
};

export const shapeOf = (state: WorkflowState): StateShape =>
  state.shape ?? GROUP_SHAPE[state.group];

/** Example workflow (fictional project), used when no `states` are passed. */
export const defaultStates: WorkflowState[] = [
  { id: "backlog", name: "Backlog", color: "#60646C", group: "backlog" },
  { id: "todo", name: "Todo", color: "#60646C", group: "unstarted" },
  { id: "in-progress", name: "In Progress", color: "#F59E0B", group: "started" },
  { id: "in-review", name: "In Review", color: "#6E56CF", group: "started", shape: "double-ring" },
  { id: "done", name: "Done", color: "#46A758", group: "completed" },
  { id: "cancelled", name: "Cancelled", color: "#9AA4BC", group: "cancelled" },
];

/** By group (backlog → cancelled), then in the order given inside a group. */
export function sortStates(states: WorkflowState[]): WorkflowState[] {
  return states
    .map((state, index) => ({ state, index }))
    .sort(
      (a, b) =>
        STATE_GROUPS.indexOf(a.state.group) - STATE_GROUPS.indexOf(b.state.group) ||
        a.index - b.index,
    )
    .map(({ state }) => state);
}

/** Case-insensitive substring match on the name; an empty query keeps everything. */
export function filterStates(states: WorkflowState[], query: string): WorkflowState[] {
  const q = query.trim().toLowerCase();
  return q ? states.filter((s) => s.name.toLowerCase().includes(q)) : states;
}
