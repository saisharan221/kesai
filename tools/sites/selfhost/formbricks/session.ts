// Capture session for the local Formbricks: signs in through the real login form as the seeded,
// fictional owner (seed/host.ts; loopback only, never a real account). Loaded by src/selfhost.ts.
import type { Page } from "playwright";
import { HOST } from "./seed/host.ts";

export const origin = `http://localhost:${process.env.FORMBRICKS_PORT ?? 3090}`;

export async function login(page: Page): Promise<void> {
  await page.goto(`${origin}/auth/login`, { waitUntil: "load" });
  const email = page.locator('input[name="email"]');
  // With several sign-in methods the form first shows a "Login with Email" button.
  if (!(await email.isVisible().catch(() => false))) {
    await page.locator('button:has-text("Email")').first().click();
  }
  await email.fill(HOST.email);
  await page.locator('input[name="password"]').fill(HOST.password);
  await page.locator('button[type="submit"]').click();
  await page.waitForURL((url) => !url.pathname.startsWith("/auth/"), { timeout: 60_000 });
}
