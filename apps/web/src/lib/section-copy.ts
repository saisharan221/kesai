// The words on one landing-page section's page in search: its title and its description.
import { capText, wholeSentences } from "@cc/core";
import type { SectionKind, SectionRecord } from "@cc/core/sections";
import { DESCRIPTION_MAX, TITLE_MAX } from "./seo.ts";

/** One of a kind, after the name of its site: "Supabase hero section". */
const ONE: Readonly<Record<SectionKind, string>> = {
  hero: "hero section",
  bento: "bento grid",
  features: "feature section",
  showcase: "showcase",
  code: "code showcase",
  demo: "interactive demo",
  "scroll-story": "scroll story",
  testimonials: "testimonials",
  stats: "stats section",
  faq: "FAQ section",
  cta: "call to action",
  footer: "footer",
};

type SectionWords = Pick<SectionRecord, "name" | "kind" | "whyItWorks"> & {
  site: Pick<SectionRecord["site"], "name">;
};

/** "Polar testimonials: Shared-border quote cells with hover tint", cut where search would cut it. */
export function sectionTitle({ name, kind, site }: SectionWords): string {
  return capText(`${site.name} ${ONE[kind]}: ${name}`, TITLE_MAX);
}

export function sectionDescription({ whyItWorks }: SectionWords): string {
  return wholeSentences(whyItWorks.replace(/`/g, ""), DESCRIPTION_MAX);
}
