// The words a section's page and its Markdown share. Only types come from the records themselves:
// those are a megabyte of text, and the client never needs them.
import type { SectionExtractability, SectionFile } from "@cc/core/sections";

/** How much work reuse takes. */
export const EXTRACTABILITY_LABELS: Record<SectionExtractability, string> = {
  clean: "Easy to reuse",
  moderate: "Some rework",
  hard: "Hard to reuse",
};

/** `12-48` as "lines 12 to 48". */
export function fileLines({ lines }: Pick<SectionFile, "lines">): string {
  if (!lines) return "whole file";
  return `${lines.includes("-") ? "lines" : "line"} ${lines.replace("-", " to ")}`;
}

/** `maxWidth` as "Max width". */
export function specLabel(key: string): string {
  const words = key.replace(/[-_]+/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2");
  return words.charAt(0).toUpperCase() + words.slice(1).toLowerCase();
}
