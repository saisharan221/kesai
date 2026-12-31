// The words on one library's page in search: its title and its description.
import { capText, plural } from "@cc/core";

export interface LibraryFacts {
  name: string;
  /** What the library says about itself. */
  description?: string | null;
  /** null when the library states none. */
  licence: string | null;
  /** Its components that run on the page. */
  previews: number;
}

/** About as much as a search engine shows. */
const DESCRIPTION_MAX = 160;

/** "Magic UI components", but just "Fancy Components". */
export function libraryComponents(name: string): string {
  return /\bcomponents?$/i.test(name) ? name : `${name} components`;
}

export function libraryTitle({ name, previews }: Pick<LibraryFacts, "name" | "previews">): string {
  return previews
    ? `${libraryComponents(name)}: ${plural(previews, "live preview")}`
    : libraryComponents(name);
}

/** The library's own words as far as they fit, then what there is to see here. */
export function libraryDescription({ name, description, licence, previews }: LibraryFacts): string {
  const facts = [
    previews ? `${plural(previews, "live preview")}.` : "",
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

/** As many whole sentences as fit in `max`, or the text cut at a word when that is less than half. */
function wholeSentences(text: string, max: number): string {
  const full = /[.!?…]$/.test(text) ? text : `${text}.`;
  if (full.length <= max) return full;
  const whole = full.slice(0, max + 1).match(/^.*[.!?](?=\s)/s)?.[0] ?? "";
  return whole.length > max / 2 ? whole : capText(full, max);
}
