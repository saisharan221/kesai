// Capture session for the local Medusa admin: signs in through the real login form as the local
// admin (created by ../up.sh; loopback only, never a real account). The theme follows
// prefers-color-scheme: the admin's `medusa_admin_theme` key is cleared, so "system" applies.
// Loaded by src/selfhost.ts.
import type { Page } from "playwright";

export const ADMIN = { email: "admin@kesai.example", password: "kesai-local-admin" };

export const origin = `http://localhost:${process.env.MEDUSA_ADMIN_PORT ?? 3060}`;

export async function login(page: Page): Promise<void> {
  await page.goto(`${origin}/login`, { waitUntil: "load" });
  await page.locator('input[name="email"]').fill(ADMIN.email);
  await page.locator('input[name="password"]').fill(ADMIN.password);
  await page.locator('button[type="submit"]').click();
  await page.waitForURL((url) => !url.pathname.startsWith("/login"), { timeout: 30_000 });
  await page.evaluate(() => localStorage.removeItem("medusa_admin_theme"));
}
