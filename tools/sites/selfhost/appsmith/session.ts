// Capture session for the local Appsmith: signs in as the local admin made by seed/seed.ts
// (loopback only, never a real account). Loaded by src/selfhost.ts.
import type { Page } from "playwright";
import { ADMIN } from "./seed/seed.ts";

export const origin = "http://localhost:3120";

export async function login(page: Page): Promise<void> {
  await page.goto(`${origin}/api/v1/health`);
  await page.context().request.post(`${origin}/api/v1/login`, {
    form: { username: ADMIN.email, password: ADMIN.password },
    headers: { "X-Requested-By": "Appsmith", Origin: origin },
    maxRedirects: 0,
  });
}
