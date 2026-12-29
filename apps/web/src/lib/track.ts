// Pushes a named event to the GTM dataLayer. GTM forwards it to GA4, where it can be marked as a key
// event. Consent Mode still applies: without analytics consent GA4 receives only cookieless pings.
export type TrackEvent =
  | "start_comparing"
  | "browse_libraries"
  /** Any way of adding the MCP server: a copied command or prompt, or a one-click install link. */
  | "copy_mcp"
  /** The skill's install command. */
  | "copy_skill"
  /** A part's or component's install command, or the prompt that asks an agent for it. */
  | "copy_part"
  /** The prompt of the run on /design. */
  | "copy_prompt"
  /** Someone used a running screen on the home page or /design. */
  | "try_screen";

/** Where on the site it happened, so the pages and sections can be compared. */
export type Placement =
  | "home_hero"
  | "home_stage"
  | "home_setup"
  | "home_closing"
  | "design"
  | "docs"
  | "component"
  | "compare"
  | "library"
  | "shortlist"
  | "teardown";

export function track(event: TrackEvent, params: Record<string, string> = {}): void {
  if (typeof window === "undefined") return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event, ...params });
}
