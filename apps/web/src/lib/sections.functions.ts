// Client-safe server functions for the /sections routes. The section records and their cleaned
// sources are large (about 240 KB of text), so they are only referenced inside handlers, which the
// Start compiler strips from the client: the gallery ships card fields only.
import {
  findSections,
  getSection,
  getSectionSource,
  SECTION_KIND_LABELS,
  SECTIONS,
  type SectionExtractability,
  type SectionKind,
  type SectionRecord,
  sectionKindCounts,
} from "@cc/core/sections";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

/** What a gallery card shows. */
export interface SectionCard {
  slug: string;
  kind: SectionKind;
  kindLabel: string;
  name: string;
  siteName: string;
  extractability: SectionExtractability;
  sourceReady: boolean;
  image: string;
}

function toCard(s: SectionRecord): SectionCard {
  return {
    slug: s.slug,
    kind: s.kind,
    kindLabel: SECTION_KIND_LABELS[s.kind],
    name: s.name,
    siteName: s.site.name,
    extractability: s.extractability,
    sourceReady: Boolean(s.extracted),
    image: s.card,
  };
}

export const fetchSections = createServerFn({ method: "GET" }).handler(() => ({
  sections: SECTIONS.map(toCard),
  kinds: sectionKindCounts().filter((k) => k.count > 0),
}));

export const fetchSection = createServerFn({ method: "GET" })
  .validator(
    z.object({
      slug: z
        .string()
        .trim()
        .min(1)
        .max(80)
        .regex(/^[a-z0-9-]+$/),
    }),
  )
  .handler(({ data }) => {
    const section = getSection(data.slug);
    if (!section) return null;
    return {
      section,
      kindLabel: SECTION_KIND_LABELS[section.kind],
      source: section.extracted ? (getSectionSource(section.extracted) ?? null) : null,
      more: findSections({ kind: section.kind, limit: 20 })
        .filter((s) => s.slug !== section.slug)
        .slice(0, 3)
        .map(toCard),
    };
  });
