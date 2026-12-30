// Where start_build remembers the last looks it handed out, so the next product landing page
// rotates away from them (see assignProductLook in @cc/core/landing-craft).
//
// - Bun / Node (the in-process bench, local stdio): a small JSON file, `$KESAI_RECENT_LOOKS` or
//   `~/.kesai/recent-looks.json`. Each `bun run mcp start_build` is its own process, so memory
//   alone would forget between builds.
// - Cloudflare Workers: no file system, so one in-memory list per isolate. Consecutive requests
//   usually land on the same isolate; a cold isolate starts with an empty history and falls back to
//   the brief hash, which is the old behaviour.
// - Tests (`NODE_ENV=test`): memory, so a test run never touches the home directory. Tests that
//   care inject their own store.
import {
  type LookRecord,
  memoryRecentLooks,
  parseLookRecords,
  type RecentLooksStore,
} from "@cc/core/landing-craft";

/** The env var that points the file store somewhere else. */
export const RECENT_LOOKS_ENV = "KESAI_RECENT_LOOKS";

/** A JSON file store. Missing or unreadable files read as an empty history; writes are atomic. */
export function fileRecentLooks(path: string): RecentLooksStore {
  return {
    async load(): Promise<readonly LookRecord[]> {
      const fs = await import("node:fs/promises");
      try {
        return parseLookRecords(JSON.parse(await fs.readFile(path, "utf8")));
      } catch {
        return [];
      }
    },
    async save(records: readonly LookRecord[]): Promise<void> {
      const fs = await import("node:fs/promises");
      const { dirname } = await import("node:path");
      await fs.mkdir(dirname(path), { recursive: true });
      const tmp = `${path}.${process.pid}.${Date.now()}.tmp`;
      await fs.writeFile(tmp, `${JSON.stringify({ looks: records }, null, 2)}\n`);
      await fs.rename(tmp, path);
    },
  };
}

function isWorkers(): boolean {
  return (
    (globalThis as { navigator?: { userAgent?: string } }).navigator?.userAgent ===
    "Cloudflare-Workers"
  );
}

function env(name: string): string | undefined {
  return typeof process !== "undefined" ? process.env?.[name] : undefined;
}

// One per isolate or process, shared by every request it serves.
let shared: RecentLooksStore | undefined;

/** The store for this runtime (see the header). */
export function defaultRecentLooks(): RecentLooksStore {
  if (shared) return shared;
  const override = env(RECENT_LOOKS_ENV)?.trim();
  if (override) shared = fileRecentLooks(override);
  else if (isWorkers() || env("NODE_ENV") === "test") shared = memoryRecentLooks();
  else {
    const home = env("HOME") ?? env("USERPROFILE");
    shared = home ? fileRecentLooks(`${home}/.kesai/recent-looks.json`) : memoryRecentLooks();
  }
  return shared;
}
