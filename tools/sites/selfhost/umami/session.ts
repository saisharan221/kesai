// Capture session for the local Umami: signs in through the real login form as the local admin
// (password set by seed/seed.ts; loopback only, never a real account).
// The theme follows prefers-color-scheme: react-zen reads its `theme` key, so it is cleared.
// Loaded by src/selfhost.ts.
import type { Page } from "playwright";
import { ADMIN } from "./seed/seed.ts";

/** Tidepool Docs, the seed's busiest website: the overview every part is captured on. */
export const WEBSITE = "00000000-0000-4000-8000-00000000a002";

export const origin = `http://localhost:${process.env.UMAMI_PORT ?? 3040}`;

export async function login(page: Page): Promise<void> {
  await page.goto(`${origin}/login`, { waitUntil: "load" });
  await page.locator('input[name="username"]').fill(ADMIN.username);
  await page.locator('input[name="password"]').fill(ADMIN.password);
  await page.locator('button[type="submit"]').click();
  await page.waitForURL((url) => !url.pathname.startsWith("/login"), { timeout: 30_000 });
  await page.evaluate(() => localStorage.removeItem("theme"));
}
