/**
 * The "self-hosted" capture method: open-source products we build from source and run on this
 * machine (see `selfhost/<slug>/`), captured logged in with a seeded, fictional account.
 *
 * What makes this safe to allow, and what this module enforces:
 * - Loopback only. Every navigation is checked: a self-hosted site can never be used to log in to
 *   anything on the internet, so the public rules (no logins, robots.txt, politeness) are not
 *   weakened for any real host.
 * - The only credentials are the ones `selfhost/<slug>/` seeded into its own local instance.
 * - Nothing leaves the machine: requests to any non-loopback host are aborted (`loopbackOnly`).
 * - The session is created once per run and handed to fresh contexts as storage state; nothing is
 *   written to disk here.
 */
import fs from "node:fs";
import path from "node:path";
import type { Browser, BrowserContext, Page } from "playwright";
import { SELFHOST_DIR } from "./paths.ts";

export const SELF_HOSTED = "self-hosted";

/** Until `@cc/core/sites` lists "self-hosted" in CAPTURE_METHODS, compare as a string. */
export function isSelfHosted(site: { captureMethod?: string }): boolean {
  return site.captureMethod === SELF_HOSTED;
}

const LOOPBACK = new Set(["localhost", "127.0.0.1", "[::1]", "::1"]);

export class SelfHostRefused extends Error {}

export function assertLoopback(url: string): URL {
  const parsed = new URL(url);
  if (!LOOPBACK.has(parsed.hostname) || !/^https?:$/.test(parsed.protocol)) {
    throw new SelfHostRefused(`self-hosted captures load loopback URLs only, not ${parsed.origin}`);
  }
  return parsed;
}

export async function selfHostedGoto(page: Page, url: string): Promise<void> {
  assertLoopback(url);
  const response = await page.goto(url, { waitUntil: "load", timeout: 60_000 });
  const status = response?.status() ?? 0;
  if (status >= 400) throw new SelfHostRefused(`${url} returned HTTP ${status}`);
  await page.waitForLoadState("networkidle", { timeout: 15_000 }).catch(() => {});
  // A redirect must not leave the box either.
  assertLoopback(page.url());
}

/** Hosts a self-hosted context refused, per context (for the evidence log). */
export const refusedHosts = new WeakMap<BrowserContext, Set<string>>();

/**
 * Keep a self-hosted context on this machine: every request that is not to loopback (fonts,
 * analytics, hosted backends the product would call) is aborted before it leaves. A capture of a
 * self-hosted product can then never contact a real service, whatever the build was told.
 */
export async function loopbackOnly(context: BrowserContext): Promise<BrowserContext> {
  const refused = new Set<string>();
  refusedHosts.set(context, refused);
  await context.route("**/*", (route) => {
    const url = new URL(route.request().url());
    if (url.protocol === "data:" || url.protocol === "blob:" || LOOPBACK.has(url.hostname)) {
      return route.continue();
    }
    refused.add(url.host);
    return route.abort("blockedbyclient");
  });
  return context;
}

/** What `selfhost/<slug>/session.ts` exports. */
export interface SelfHostSession {
  /** e.g. http://localhost:3020 */
  origin: string;
  /** Log in with the seeded fictional account; leave the page on a signed-in screen. */
  login(page: Page): Promise<void>;
  /** The product rotates its refresh token on use, so every context needs its own sign-in. */
  freshLogin?: boolean;
}

type StorageState = Awaited<ReturnType<BrowserContext["storageState"]>>;
const sessions = new Map<string, Promise<StorageState>>();

export async function loadSession(slug: string): Promise<SelfHostSession> {
  const file = path.join(SELFHOST_DIR, slug, "session.ts");
  if (!fs.existsSync(file)) {
    throw new SelfHostRefused(`${slug} is self-hosted but ${path.relative(".", file)} is missing`);
  }
  const mod = (await import(file)) as SelfHostSession;
  assertLoopback(mod.origin);
  return mod;
}

/** Log in once per run; every capture context starts from this storage state. */
export async function selfHostedSession(browser: Browser, slug: string): Promise<StorageState> {
  if ((await loadSession(slug)).freshLogin) sessions.delete(slug);
  let state = sessions.get(slug);
  if (!state) {
    state = (async () => {
      const session = await loadSession(slug);
      const context = await loopbackOnly(await browser.newContext({ serviceWorkers: "block" }));
      try {
        const page = await context.newPage();
        await session.login(page);
        assertLoopback(page.url());
        return await context.storageState();
      } finally {
        await context.close();
      }
    })();
    sessions.set(slug, state);
    state.catch(() => sessions.delete(slug));
  }
  return state;
}
