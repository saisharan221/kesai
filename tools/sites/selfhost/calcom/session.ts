// Capture session for the local Cal.com: signs in through the real login form as the seeded,
// fictional host (seed/seed.ts; loopback only, never a real account). Loaded by src/selfhost.ts.
import type { Page } from "playwright";
import { HOST } from "./seed/seed.ts";

export const origin = `http://localhost:${process.env.CALCOM_PORT ?? 3050}`;

export async function login(page: Page): Promise<void> {
  await page.goto(`${origin}/auth/login`, { waitUntil: "load" });
  await page.locator('input[name="email"]').fill(HOST.email);
  await page.locator('input[name="password"]').fill(HOST.password);
  await page.locator('button[type="submit"]').click();
  await page.waitForURL((url) => !url.pathname.startsWith("/auth/login"), { timeout: 60_000 });
  // Captures run in UTC while the host lives in Europe/London: without this cookie every signed-in
  // page opens "Want to update your timezone?" (Cal.com's own dismissal, set as its Don't update
  // button does).
  await page
    .context()
    .addCookies([
      {
        name: "calcom-timezone-dialog",
        value: "1",
        url: origin,
        expires: Date.now() / 1000 + 86_400 * 90,
      },
    ]);
  // The booker keeps its own timezone choice in localStorage; without it a UTC browser shows
  // "Select..." (UTC is not in Cal.com's list). The host's own zone.
  await page.evaluate(() => localStorage.setItem("timeOption.preferredTimeZone", "Europe/London"));
}
