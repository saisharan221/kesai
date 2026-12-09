// Pushes a named event to the GTM dataLayer. GTM forwards it to GA4, where it can be marked as a key
// event. Consent Mode still applies: without analytics consent GA4 receives only cookieless pings.
export type TrackEvent = "start_comparing" | "browse_libraries" | "copy_mcp";

export function track(event: TrackEvent, params: Record<string, string> = {}): void {
  if (typeof window === "undefined") return;
  window.dataLayer = window.dataLayer || [];
  window.dataLayer.push({ event, ...params });
}
