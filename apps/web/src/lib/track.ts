// Pushes a named event to the GTM dataLayer. GTM forwards it to GA4, where it can be marked as a key
// event. Consent Mode still applies: without analytics consent GA4 receives only cookieless pings.
export type TrackEvent =
  /** Any way of adding the MCP server: a copied command or prompt, or a one-click install link. */
  | "copy_mcp"
  /** The skill's install command. */
  | "copy_skill"
  /** A part or component taken away: its install command, its code, or the prompt that asks for it. */
  | "copy_part"
  /** The prompt behind one of the screens an agent built (/design, /skill). */
  | "copy_prompt"
  /** Someone used a running screen on the home page, /design or /skill. */
  | "try_screen";

/** Where on the site it happened, so the pages and sections can be compared. */
export type Placement =
  | "home_hero"
  | "home_stage"
  | "home_setup"
  | "home_closing"
  | "design"
  | "skill"
  | "docs"
  /** A preview card's own button, wherever the card is. */
  | "card"
  | "component"
  | "compare"
  | "library"
  | "shortlist"
  | "teardown";

/** The event for copying a snippet out of the docs, or null when it isn't about getting Kesai. */
export function snippetEvent(code: string): TrackEvent | null {
  if (/\bskills add\b/.test(code)) return "copy_skill";
  // A command, a config file, or the bare address some clients ask for.
  if (/\bmcp add\b|--add-mcp|\/mcp"|^https:\S+\/mcp$/.test(code.trim())) return "copy_mcp";
  return null;
}

export interface TrackParams {
  placement?: Placement;
  /** What was taken: a part, a component, a library or a type. */
  part?: string;
  /** How the MCP server was added. */
  client?: string;
  /** Which running screen. */
  screen?: string;
}

/** GTM remembers a value until it is pushed again, so an event without one has to clear it. */
const EMPTY = { placement: undefined, part: undefined, client: undefined, screen: undefined };

export function track(event: TrackEvent, params: TrackParams = {}): void {
  if (typeof window === "undefined") return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event, ...EMPTY, ...params });
}
