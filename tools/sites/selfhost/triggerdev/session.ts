// Capture session for the local Trigger.dev: the magic-link form with a made-up address. With no
// mail transport configured, development mode redirects straight to the link, so nothing is sent.
// Loaded by src/selfhost.ts.
import type { Page } from "playwright";

export const ADMIN_EMAIL = "rowan@tidepool.example";

export const origin = `http://localhost:${process.env.TRIGGERDEV_PORT ?? 3150}`;

export async function login(page: Page): Promise<void> {
  await page.goto(`${origin}/login/magic`, { waitUntil: "load" });
  await page.waitForTimeout(1500);
  await page.locator('input[name="email"]').fill(ADMIN_EMAIL);
  await page.locator('button[type="submit"]').first().click();
  await page.waitForURL((url) => !url.pathname.startsWith("/login"), { timeout: 120_000 });
}
