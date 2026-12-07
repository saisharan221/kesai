// Capture session for the local Infisical: signs in through the real login form as the local admin
// (created by seed/seed.ts; loopback only, never a real account). Loaded by src/selfhost.ts.
import type { Page } from "playwright";
import { ADMIN } from "./seed/seed.ts";

export const origin = `http://localhost:${process.env.INFISICAL_PORT ?? 3100}`;

export async function login(page: Page): Promise<void> {
  await page.goto(`${origin}/login`, { waitUntil: "load" });
  await page.locator('input[type="email"], input[name="email"], input[placeholder*="mail" i]').first().fill(ADMIN.email);
  const password = page.locator('input[type="password"]');
  if (!(await password.isVisible())) await page.keyboard.press("Enter");
  await password.fill(ADMIN.password);
  await page.keyboard.press("Enter");
  await page.waitForURL((url) => !/\/login/.test(url.pathname), { timeout: 60_000 });
  // The theme then follows prefers-color-scheme, so light and dark are both captured.
  await page.evaluate(() => localStorage.setItem("infisical-theme", "system"));
}
