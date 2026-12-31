import { env as cfEnv, waitUntil } from "cloudflare:workers";
import { type CreateDbOptions, type Database, withDbClient } from "@cc/db";
import { getRequestHeader, setResponseHeader } from "@tanstack/react-start/server";
import { serverEnv } from "./env.server.ts";

function resolveConnectionString(): string | null {
  return cfEnv?.HYPERDRIVE?.connectionString ?? serverEnv().DATABASE_URL ?? null;
}

export function isDbConfigured(): boolean {
  return resolveConnectionString() !== null;
}

/**
 * Run a database query with a request-scoped Drizzle client (preferring Cloudflare Hyperdrive
 * when bound, falling back to `DATABASE_URL`). Connections always close with the request that opened
 * them, so sockets never leak across isolate invocations; the answer doesn't wait for it.
 *
 * Returns `null` when no database connection is configured.
 */
export async function withDb<T>(
  fn: (db: Database) => Promise<T>,
  options?: CreateDbOptions,
): Promise<T | null> {
  const connectionString = resolveConnectionString();
  if (!connectionString) return null;
  // One socket per request. Hyperdrive (and Supavisor) already pool; a per-request pool of 5
  // multiplies into EMAXCONNSESSION against the session pooler's 15 slots.
  return withDbClient(connectionString, fn, { max: 1, waitUntil, ...options });
}

/**
 * Read for a page. `none` is the answer where there is no database (local dev, CI, previews). A
 * failed read throws, so an outage is an error page: search engines and the edge would keep one that
 * says something is missing or empty.
 */
export async function readDb<T>(
  label: string,
  none: T,
  read: (db: Database) => Promise<T>,
  options?: CreateDbOptions,
): Promise<T> {
  try {
    return (await withDb(read, options)) ?? none;
  } catch (error) {
    // Logged here in full: what is thrown reaches the browser, and the original holds the SQL.
    console.error(`[db] ${label} failed`, error);
    throw new Error(`${label} failed`);
  }
}

/**
 * A faster way to read, on trial. It can only be tried on production, where Hyperdrive stands
 * between the site and its database, so for now a request has to ask for it: `1` sends each query in
 * one trip instead of two, `2` also sends queries that don't depend on each other together.
 */
function trial(): CreateDbOptions | undefined {
  let asked: string | undefined;
  try {
    asked = getRequestHeader("x-db-trial");
  } catch {
    // Read outside of a request, as the tests do.
  }
  if (asked === "1") return { oneTrip: true, maxPipeline: 1 };
  if (asked === "2") return { oneTrip: true };
  return undefined;
}

/** Read from the catalogue: the same for everyone, and refreshed once a week. */
export function readCatalogue<T>(
  label: string,
  none: T,
  read: (db: Database) => Promise<T>,
): Promise<T> {
  return readDb(label, none, read, trial());
}

/** For what a page can do without: it answers with less, and neither browser nor edge keeps that. */
export async function orWithout<T>(read: Promise<T>, less: T): Promise<T> {
  try {
    return await read;
  } catch {
    setResponseHeader("cache-control", "no-store");
    return less;
  }
}
