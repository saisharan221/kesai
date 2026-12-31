// The words on one component's page: its title and description in search, and its "About" line.
import { capText, midSentence, withArticle } from "@cc/core";
import { DESCRIPTION_MAX, TITLE_MAX } from "./seo.ts";

export interface ComponentFacts {
  title: string;
  library: string;
  /** null when the library states none. */
  licence: string | null;
  /** "Date picker"; null for one that isn't any type we compare. */
  type: string | null;
  /** Its preview shows it. The page of one whose preview doesn't is about its code. */
  shown: boolean;
  installable: boolean;
  hasSource: boolean;
  /** Other versions it can be compared with. */
  others: number;
}

/** "Mantine Accordion", or just "Kibo UI button" when the title already names the library. */
export function componentName({ title, library }: Pick<ComponentFacts, "title" | "library">) {
  return title.toLowerCase().startsWith(library.toLowerCase()) ? title : `${library} ${title}`;
}

/** As much of what the page has as fits after the name. */
export function componentTitle(c: ComponentFacts): string {
  const name = componentName(c);
  const endings = c.shown
    ? [c.hasSource && ": live preview and code", ": live preview"]
    : [c.hasSource && c.installable && ": code and install command", c.hasSource && ": code"];
  const title = [...endings, ""]
    .filter((end) => end !== false)
    .map((end) => name + end)
    .find((t) => t.length <= TITLE_MAX);
  return title ?? capText(name, TITLE_MAX);
}

export function componentDescription(c: ComponentFacts): string {
  const code = [c.installable && "the install command", c.hasSource && "the source"]
    .filter(Boolean)
    .join(" and ");
  const versions = `it with ${c.others} ${c.others === 1 ? "other" : "others"}`;
  const next =
    c.others > 0
      ? code
        ? ` Get ${code}, or compare ${versions}.`
        : ` Compare ${versions}.`
      : code && ` Get ${code}.`;
  const licence = c.licence ? `Licence: ${c.licence}.` : "No licence stated.";
  const said = (what: string) => `${c.title} from ${c.library}${what}.${next} ${licence}`;
  if (!c.shown) return capText(said(""), DESCRIPTION_MAX);
  const full = said(", live in light and dark, on desktop and phone");
  return full.length <= DESCRIPTION_MAX ? full : capText(said(", live"), DESCRIPTION_MAX);
}

/** The registry's own description, or what it is, without "Accordion is an accordion". */
export function componentAbout(
  { title, library, type }: Pick<ComponentFacts, "title" | "library" | "type">,
  description?: string | null,
): string {
  // Another sentence follows it on the page.
  if (description) return description.replace(/([^.!?])$/, "$1.");
  if (!type) return `${title} is a component from ${library}.`;
  if (title.toLowerCase().includes(type.toLowerCase())) return `${title} is part of ${library}.`;
  return `${title} is ${withArticle(midSentence(type))} from ${library}.`;
}
