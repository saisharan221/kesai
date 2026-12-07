// Capture session for the local Novu: signs in through the real self-hosted login form as the local
// admin (created by seed/seed.ts; loopback only, never a real account). Loaded by src/selfhost.ts.
import type { Page } from "playwright";
import { ADMIN } from "./seed/seed.ts";

export const origin = `http://localhost:${process.env.NOVU_PORT ?? 3170}`;

export async function login(page: Page): Promise<void> {
  await page.goto(`${origin}/auth/sign-in`, { waitUntil: "load", timeout: 90_000 });
  await page.locator('input[type="email"], input[name="email"]').first().fill(ADMIN.email);
  await page.locator('input[type="password"]').fill(ADMIN.password);
  await page.keyboard.press("Enter");
  await page.waitForURL((url) => !url.pathname.startsWith("/auth"), { timeout: 90_000 });
  // The workflow editor opens a first-steps checklist by itself until it is closed once; close it
  // here so it never covers a part. Novu remembers this on the local user.
  await page.waitForURL(/\/env\//, { timeout: 60_000 });
  const base = page.url().match(/^.*\/env\/[^/]+/)?.[0];
  await page.goto(`${base}/workflows/shipment-delayed`, { waitUntil: "load", timeout: 90_000 });
  const checklist = page.locator(
    "[data-radix-popper-content-wrapper]:has-text('Actions Recommended')",
  );
  await checklist.waitFor({ timeout: 10_000 }).catch(() => {});
  if (await checklist.count()) {
    await page.keyboard.press("Escape");
    await page.waitForTimeout(1500);
  }
}
