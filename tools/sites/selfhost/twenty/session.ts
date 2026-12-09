// Capture session for the local Twenty instance: signs in through the real sign-in screen with
// the seeded fictional account (see seed/seed.ts). Loaded by src/selfhost.ts.
import type { Page } from "playwright";
import { account, ORIGIN } from "./seed/seed.ts";

export const origin = ORIGIN;

export async function login(page: Page): Promise<void> {
  const a = account();
  // The app keeps a live connection open, so `networkidle` may never arrive: wait for the form.
  await page.goto(`${ORIGIN}/welcome`, { waitUntil: "load" });
  const continueWithEmail = page.getByRole("button", { name: /continue with email/i });
  const email = page.getByPlaceholder(/email/i);
  await continueWithEmail.or(email).first().waitFor({ timeout: 30_000 });
  if (await continueWithEmail.isVisible().catch(() => false)) await continueWithEmail.click();
  await email.fill(a.email);
  await page.getByRole("button", { name: /^continue$/i }).click();
  await page.getByPlaceholder(/password/i).fill(a.password);
  await page.getByRole("button", { name: /sign in/i }).click();
  await page.waitForURL((url) => url.pathname.startsWith("/objects/"), { timeout: 30_000 });
}
