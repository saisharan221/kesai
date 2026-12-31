// The words a section's page and its Markdown share. Only types come from the records themselves:
// those are a megabyte of text, and the client never needs them.
import type { SectionExtractability, SectionFile, SectionKind } from "@cc/core/sections";

/** What the page with all sections of a kind is called, and what those are called in a sentence. */
export const KIND_NAMES: Readonly<Record<SectionKind, { title: string; many: string }>> = {
  hero: { title: "Hero sections", many: "hero sections" },
  bento: { title: "Bento grids", many: "bento grids" },
  features: { title: "Feature sections", many: "feature sections" },
  showcase: { title: "Showcases and carousels", many: "showcases and carousels" },
  code: { title: "Code showcases", many: "code showcases" },
  demo: { title: "Interactive demos", many: "interactive demos" },
  "scroll-story": { title: "Scroll stories", many: "scroll stories" },
  testimonials: { title: "Testimonial sections", many: "testimonial sections" },
  stats: { title: "Stats sections", many: "stats sections" },
  faq: { title: "FAQ sections", many: "FAQ sections" },
  cta: { title: "Calls to action", many: "calls to action" },
  footer: { title: "Website footers", many: "website footers" },
};

/** The page with all sections, or with those of one kind. */
export const sectionsPath = (kind?: SectionKind) => (kind ? `/sections?kind=${kind}` : "/sections");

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
