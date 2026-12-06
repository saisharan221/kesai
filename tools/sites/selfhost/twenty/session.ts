// Capture session for the local Twenty instance: signs in through the real sign-in screen with
// the seeded fictional account (see seed/seed.ts). Loaded by src/selfhost.ts.
import type { Page } from "playwright";
import { account, ORIGIN } from "./seed/seed.ts";

export const origin = ORIGIN;

export async function login(page: Page): Promise<void> {
  const a = account();
  await page.goto(`${ORIGIN}/welcome`, { waitUntil: "networkidle" });
  const continueWithEmail = page.getByRole("button", { name: /continue with email/i });
  if (await continueWithEmail.isVisible().catch(() => false)) await continueWithEmail.click();
  await page.getByPlaceholder(/email/i).fill(a.email);
  await page.getByRole("button", { name: /^continue$/i }).click();
  await page.getByPlaceholder(/password/i).fill(a.password);
  await page.getByRole("button", { name: /sign in/i }).click();
  await page.waitForURL((url) => url.pathname.startsWith("/objects/"), { timeout: 30_000 });
}
