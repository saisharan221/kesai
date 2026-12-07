// Capture session for the local Langfuse: signs in through the real login form as the local admin
// (created from LANGFUSE_INIT_*; loopback only, never a real account). Loaded by src/selfhost.ts.
import type { Page } from "playwright";
import { ADMIN } from "./seed/seed.ts";

export const origin = `http://localhost:${process.env.LANGFUSE_PORT ?? 3160}`;

export async function login(page: Page): Promise<void> {
  await page.goto(`${origin}/auth/sign-in`, { waitUntil: "load" });
  await page.locator('input[name="email"]').fill(ADMIN.email);
  const password = page.locator('input[type="password"]');
  if (!(await password.isVisible())) await page.keyboard.press("Enter");
  await password.fill(ADMIN.password);
  await page.keyboard.press("Enter");
  await page.waitForURL((url) => !url.pathname.startsWith("/auth"), { timeout: 60_000 });
  // The theme then follows prefers-color-scheme, so light and dark are both captured.
  await page.evaluate(() => {
    localStorage.setItem("theme", "system");
    // Release notes and the GitHub-star card in the sidebar, dismissed.
    const ids = ["lw5-1", "lw5-2", "lw5-3", "lw5-4", "lw5-5", "github-star"];
    localStorage.setItem("dismissed-sidebar-notifications", JSON.stringify(ids));
  });
}
