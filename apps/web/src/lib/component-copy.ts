// The words on one component's page: its title and description in search, and its "About" line.
import { midSentence, withArticle } from "@cc/core";

export interface ComponentFacts {
  title: string;
  library: string;
  licence: string;
  /** "Date picker"; null for one that isn't any type we compare. */
  type: string | null;
  installable: boolean;
  hasSource: boolean;
  /** Other versions it can be compared with. */
  others: number;
}

/** "Mantine Accordion", or just "Kibo UI button" when the title already names the library. */
export function componentName({ title, library }: Pick<ComponentFacts, "title" | "library">) {
  return title.toLowerCase().startsWith(library.toLowerCase()) ? title : `${library} ${title}`;
}

export function componentTitle(c: ComponentFacts): string {
  return `${componentName(c)}: live preview${c.hasSource ? " and code" : ""}`;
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
  return `${c.title} from ${c.library}, live in light and dark, on desktop and phone.${next} Licence: ${c.licence}.`;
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
