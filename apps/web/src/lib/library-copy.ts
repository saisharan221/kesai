// The words on one library's page in search: its title and its description.
import { plural, wholeSentences } from "@cc/core";
import { DESCRIPTION_MAX } from "./seo.ts";

export interface LibraryFacts {
  name: string;
  /** What the library says about itself. */
  description?: string | null;
  /** null when the library states none. */
  licence: string | null;
  /** Its components that run on the page. */
  previews: number;
  /** Everything its registry lists. */
  items: number;
}

/** "Magic UI components", but just "Fancy Components". */
export function libraryComponents(name: string): string {
  return /\bcomponents?$/i.test(name) ? name : `${name} components`;
}

export function libraryTitle({
  name,
  previews,
  items,
}: Pick<LibraryFacts, "name" | "previews" | "items">): string {
  const components = libraryComponents(name);
  if (previews) return `${components}: ${plural(previews, "live preview")}`;
  return items ? `${components} and install commands` : components;
}

/** The library's own words as far as they fit, then what there is to see here. */
export function libraryDescription(library: LibraryFacts): string {
  const { name, description, licence, previews, items } = library;
  const facts = [
    previews
      ? `${plural(previews, "live preview")}.`
      : items
        ? `${items.toLocaleString("en")} ${items === 1 ? "item" : "items"} to install.`
        : "",
    licence ? `Licence: ${licence}.` : "No licence stated.",
  ]
    .filter(Boolean)
    .join(" ");
  const words = description?.trim() || "UI component library";
  // Many begin with their own name: "Chakra UI is a component system for …".
  const own = letters(words).startsWith(letters(name)) ? words : `${name}: ${words}`;
  return `${wholeSentences(own, DESCRIPTION_MAX - facts.length - 1)} ${facts}`;
}

const letters = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
