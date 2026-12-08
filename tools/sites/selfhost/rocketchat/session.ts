// Capture session for the local Rocket.Chat: signs in through the real login form as the seeded
// admin (loopback only, never a real account). Theme follows prefers-color-scheme ("auto").
import type { Page } from "playwright";
import { ADMIN } from "./seed/seed.ts";

export const origin = `http://localhost:${process.env.ROCKETCHAT_PORT ?? 3130}`;

export async function login(page: Page): Promise<void> {
  await page.goto(`${origin}/home`, { waitUntil: "load" });
  await page.locator('input[name="usernameOrEmail"]').fill(ADMIN.username);
  await page.locator('input[name="password"]').fill(ADMIN.password);
  await page.locator('button[type="submit"]').click();
  await page.locator('input[name="password"]').waitFor({ state: "detached", timeout: 30_000 });
  await page.waitForTimeout(1500);
}
