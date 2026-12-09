// Where a preview may post its messages (cmp:height, cmp:ready). Pure, so it is unit-tested.

const ALLOWED_PARENT_ORIGINS = new Set(["https://kesai.dev", "https://www.kesai.dev"]);

/** Local development servers on any port (the web app, the coordinator, preview tooling). */
const LOCAL_ORIGIN = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;

/**
 * The target origin for `postMessage` to the parent.
 * - Top level (no parent frame: the build gate, or a preview opened directly): our own origin.
 *   Posting to kesai.dev here sends the message nowhere, and the gate then reads a height of 0
 *   for every preview (the December 4 manifest: 0 passed, 3620 failed).
 * - Framed by an allowed page (kesai.dev, a local dev server, or our own origin): that page.
 * - Anything else: the canonical kesai.dev, so other embedders never receive messages.
 */
export function targetOrigin(referrer: string, selfOrigin: string, topLevel: boolean): string {
  if (topLevel) return selfOrigin;
  try {
    if (referrer) {
      const origin = new URL(referrer).origin;
      if (
        ALLOWED_PARENT_ORIGINS.has(origin) ||
        LOCAL_ORIGIN.test(origin) ||
        origin === selfOrigin
      ) {
        return origin;
      }
    }
  } catch {
    // Malformed referrer: fall back to the canonical origin.
  }
  return "https://kesai.dev";
}
