// Capture session for the local Docmost: signs in through the real login form as the seeded
// owner (seed/seed.ts; loopback only, never a real account). The theme follows
// prefers-color-scheme (Mantine's "auto" default). Loaded by src/selfhost.ts.
import type { Page } from "playwright";

export const OWNER = {
  name: "Mara Quillon",
  email: "mara@harbourline.example",
  password: "kesai-local-only",
} as const;

export const origin = `http://localhost:${process.env.DOCMOST_PORT ?? 3140}`;

export async function login(page: Page): Promise<void> {
  await page.goto(`${origin}/login`, { waitUntil: "load" });
  await page.locator('input[type="email"]').fill(OWNER.email);
  await page.locator('input[type="password"]').fill(OWNER.password);
  await page.locator('button[type="submit"]').click();
  await page.waitForURL((url) => !url.pathname.startsWith("/login"), { timeout: 30_000 });
  // Docmost starts light; "auto" makes the capture's colour scheme apply.
  await page.evaluate(() => localStorage.setItem("mantine-color-scheme-value", "auto"));
}
