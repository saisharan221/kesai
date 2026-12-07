// Capture session for the local Documenso: signs in through the real sign-in form as the seeded
// owner (overlay/kesai-seed.ts; loopback only, never a real account). The theme follows
// prefers-color-scheme: remix-themes only pins it when its cookie is set, and the capture never
// sets it. Loaded by src/selfhost.ts.
import type { Page } from "playwright";

export const OWNER = {
  name: "Mara Quell",
  email: "mara@harbourline.example",
  password: "kesai-local-only",
} as const;

/** The seeded team: every document lives at /t/harbourline. */
export const TEAM = "/t/harbourline";

/** Fixed envelope ids from the seed. */
export const ENVELOPES = {
  /** Draft, four recipients in signing order: the envelope editor. */
  venue: "envelope_kesaivenuexxxxxx",
  /** Pending, Jonah to sign. */
  photo: "envelope_kesaiphotoxxxxxx",
  /** Template with two ordered recipients. */
  tplVenue: "envelope_kesaitplvenuexxx",
} as const;

/** Fixed signing tokens the seed gives some recipients (overlay/kesai-seed.ts `TOKENS`). */
export const TOKENS = {
  signer: "kesai-sign-jonah-photo-licence",
  done: "kesai-done-odile-mutual-nda",
} as const;

export const origin = `http://localhost:${process.env.DOCUMENSO_PORT ?? 3070}`;

export async function login(page: Page): Promise<void> {
  await page.goto(`${origin}/signin`, { waitUntil: "load" });
  await page.locator('input[name="email"]').fill(OWNER.email);
  await page.locator('input[name="password"]').fill(OWNER.password);
  await page.locator('button[type="submit"]').first().click();
  await page.waitForURL((url) => !url.pathname.startsWith("/signin"), { timeout: 30_000 });
}
