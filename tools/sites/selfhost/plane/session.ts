// Capture session for the local Plane: signs in through the real sign-in form as the seeded
// workspace admin (password set by seed/seed.py; loopback only, never a real account).
// Loaded by src/selfhost.ts.
import type { Page } from "playwright";

export const ADMIN = { email: "mara@fernhill.example.com", password: "kesai-plane-local-only" };
/** The seeded workspace and the project every part is captured in. */
export const WORKSPACE = "fernhill";
export const PROJECT_IDENTIFIER = "ORB";

export const origin = `http://localhost:${process.env.PLANE_PORT ?? 3080}`;

export async function login(page: Page): Promise<void> {
  await page.goto(`${origin}/`, { waitUntil: "load" });
  await page.locator('input#email, input[name="email"]').first().fill(ADMIN.email);
  await page.getByRole("button", { name: /continue/i }).click();
  await page.locator('input[name="password"]').fill(ADMIN.password);
  await page.getByRole("button", { name: /go to workspace|sign in|continue/i }).click();
  await page.waitForURL((url) => url.pathname.startsWith(`/${WORKSPACE}`), { timeout: 30_000 });
}
