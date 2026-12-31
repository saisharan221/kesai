// Which sections the /sections pages show, and in what order. The records are about a megabyte of
// text, so only server code reads them.
import {
  rankSections,
  SECTIONS,
  type SectionKind,
  type SectionRecord,
  sectionKindCounts,
} from "@cc/core/sections";
import { FRONT_SECTIONS } from "../content/sections.ts";
import { sectionsPath } from "./sections.ts";

/** The kinds there is something of, in the order a landing page has them. */
export const sectionKinds = () => sectionKindCounts().filter((k) => k.count > 0);

/** All of one kind: the picked ones first, the rest spread across the sites they are from. */
export function sectionsOfKind(kind: SectionKind): SectionRecord[] {
  const picked = FRONT_SECTIONS[kind];
  const place = ({ slug }: SectionRecord) =>
    picked.includes(slug) ? picked.indexOf(slug) : picked.length;
  return rankSections({ kind }).sort((a, b) => place(a) - place(b));
}

/** The next ones of the same kind: going on like this leads past all of them and back. */
export function nextOfKind({ kind, slug }: SectionRecord, count: number): SectionRecord[] {
  const all = sectionsOfKind(kind);
  const at = all.findIndex((s) => s.slug === slug);
  return [...all.slice(at + 1), ...all.slice(0, at)].slice(0, count);
}

/** Every page below /sections, for the sitemap: one per kind and one per section. */
export function sectionPaths(): string[] {
  return [
    ...sectionKinds().map((k) => sectionsPath(k.kind)),
    ...SECTIONS.map((s) => `/sections/${s.slug}`),
  ];
}
