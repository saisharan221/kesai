// Client-safe server functions for the /sections routes. The section records and their cleaned
// sources are large (about 240 KB of text), so they are only referenced inside handlers, which the
// Start compiler strips from the client: the gallery ships card fields only.
import {
  getSection,
  getSectionSource,
  SECTION_KIND_LABELS,
  SECTIONS,
  type SectionExtractability,
  type SectionKind,
  type SectionRecord,
} from "@cc/core/sections";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { FRONT_SECTIONS } from "../content/sections.ts";
import { nextOfKind, sectionKinds, sectionsOfKind } from "./sections.server.ts";

/** What a gallery card shows. */
export interface SectionCard {
  slug: string;
  name: string;
  siteName: string;
  extractability: SectionExtractability;
  sourceReady: boolean;
  image: string;
}

/** The sections of one kind that a page shows, and how many there are of it. */
export interface SectionGroup {
  kind: SectionKind;
  count: number;
  sections: SectionCard[];
}

function toCard(s: SectionRecord): SectionCard {
  return {
    slug: s.slug,
    name: s.name,
    siteName: s.site.name,
    extractability: s.extractability,
    sourceReady: Boolean(s.extracted),
    image: s.card,
  };
}

/** A few of every kind, or all of the one that was asked for. */
export const fetchSections = createServerFn({ method: "GET" })
  .validator(z.object({ kind: z.string().max(24).optional() }))
  .handler(({ data }) => {
    const kinds = sectionKinds();
    const groups: SectionGroup[] = kinds
      .filter((k) => !data.kind || k.kind === data.kind)
      .map(({ kind, count }) => ({
        kind,
        count,
        sections: sectionsOfKind(kind)
          .slice(0, data.kind ? count : FRONT_SECTIONS[kind].length)
          .map(toCard),
      }));
    return { total: SECTIONS.length, kinds, groups };
  });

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
      more: nextOfKind(section, 3).map(toCard),
    };
  });
