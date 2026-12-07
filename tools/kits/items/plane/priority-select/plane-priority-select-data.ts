export type PriorityLevel = "urgent" | "high" | "medium" | "low" | "none";
// The notice follows the first statement on purpose: the shadcn CLI drops a comment block
// that opens a file, and it has to reach your copy.
//
// SPDX-License-Identifier: MIT
// Behaviour modelled on Plane (AGPL-3.0); no Plane code
//
// The fixed priority scale the priority select offers, most to least pressing.

export interface Priority {
  id: PriorityLevel;
  name: string;
}

/** Listed in this order: Urgent first, None last. */
export const defaultPriorities: Priority[] = [
  { id: "urgent", name: "Urgent" },
  { id: "high", name: "High" },
  { id: "medium", name: "Medium" },
  { id: "low", name: "Low" },
  { id: "none", name: "None" },
];

/** How many of the three signal bars are lit (urgent and none draw their own glyphs). */
export const litBars: Record<PriorityLevel, number> = {
  urgent: 3,
  high: 3,
  medium: 2,
  low: 1,
  none: 0,
};
