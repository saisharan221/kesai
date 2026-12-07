export interface WorkItemLabel {
  id: string;
  name: string;
  /** Any CSS colour; drawn as an 8px dot. */
  color: string;
}
// The notice follows the first statement on purpose: the shadcn CLI drops a comment block
// that opens a file, and it has to reach your copy.
//
// SPDX-License-Identifier: MIT
// Behaviour modelled on Plane (AGPL-3.0); no Plane code
//
// Data for the label select: the label shape, example labels, and the pure helpers the
// component uses (filter, order on open, make a new label). No React here, so they are easy to
// test and to reuse on a server.

/** Example project labels, in project order. */
export const defaultLabels: WorkItemLabel[] = [
  { id: "performance", name: "Performance", color: "#F76B15" },
  { id: "offline", name: "Offline", color: "#0090FF" },
  { id: "bug", name: "Bug", color: "#E5484D" },
  { id: "feature", name: "Feature", color: "#3E63DD" },
  { id: "design", name: "Design", color: "#D6409F" },
  { id: "accessibility", name: "Accessibility", color: "#12A594" },
  { id: "tech-debt", name: "Tech debt", color: "#8E8C99" },
];

/** The labels checked in the example. */
export const defaultValue: string[] = ["performance", "offline"];

/** Colour given to a label made from the search field. */
export const NEW_LABEL_COLOR = "#60646C";

/** Case-insensitive substring match on the name; an empty query keeps every label. */
export function filterLabels(labels: WorkItemLabel[], query: string): WorkItemLabel[] {
  const q = query.trim().toLowerCase();
  if (!q) return labels;
  return labels.filter((label) => label.name.toLowerCase().includes(q));
}

/** The order the list takes when it opens: checked labels first, then project order. */
export function orderOnOpen(labels: WorkItemLabel[], checked: readonly string[]): string[] {
  const on = new Set(checked);
  return [
    ...labels.filter((l) => on.has(l.id)).map((l) => l.id),
    ...labels.filter((l) => !on.has(l.id)).map((l) => l.id),
  ];
}

/** A new label with a unique id, made from a name typed in the search field. */
export function makeLabel(name: string, taken: WorkItemLabel[]): WorkItemLabel {
  const base =
    name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "label";
  const ids = new Set(taken.map((l) => l.id));
  let id = base;
  for (let n = 2; ids.has(id); n++) id = `${base}-${n}`;
  return { id, name: name.trim(), color: NEW_LABEL_COLOR };
}
