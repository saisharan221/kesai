import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema.ts";

export interface CreateDbOptions {
  /**
   * Maximum connections for this client. Defaults to 1. Workers open a client per request and
   * Hyperdrive already pools, so a higher `max` multiplies origin sessions.
   */
  max?: number;
  /**
   * Send a query together with its values. Without this the driver asks the database for the types
   * of the values first and waits for the answer, which makes two trips of every query. A query sent
   * this way is also one that Hyperdrive keeps (for a minute, and a few more while it refreshes), so
   * this is for the catalogue and never for what somebody has just saved.
   */
  oneTrip?: boolean;
  /** Queries under way at once on one connection. The driver's own default is 100. */
  maxPipeline?: number;
  /** Lets the connection close after the answer has gone out: a Worker's `waitUntil`. */
  waitUntil?: (closing: Promise<unknown>) => void;
}

/** What Postgres calls a value whose type the query decides. */
const UNKNOWN_TYPE = 705;

/** Drizzle gives the driver values without their types; saying that they are unknown is enough. */
function withoutAsking(sql: postgres.Sql): postgres.Sql {
  const send = sql.unsafe.bind(sql) as (...args: unknown[]) => unknown;
  sql.unsafe = ((query: string, values: unknown[] = [], options?: unknown) =>
    send(
      query,
      // Lists, dates and nulls keep the slower way, which knows how to write each of them.
      values.map((v) => (typeof v === "object" ? v : sql.typed(v, UNKNOWN_TYPE))),
      options,
    )) as typeof sql.unsafe;
  return sql;
}

/**
 * Open a scoped Drizzle client with an explicit `close()` handle.
 *
 * `prepare: false` is required for the Supabase Supavisor transaction pooler
 * (port 6543) and Cloudflare Hyperdrive, which don't support prepared statements
 * across pooled connections.
 */
export function openDb(connectionString: string, options: CreateDbOptions = {}) {
  const sql = postgres(connectionString, {
    prepare: false,
    max: options.max ?? 1,
    fetch_types: false,
    // Fail a stuck handshake instead of holding a Worker invocation open. No query retry:
    // callers surface the error, and a retry on a non-idempotent insert would duplicate a row.
    connect_timeout: 10,
    idle_timeout: 20,
    ...(options.maxPipeline && { max_pipeline: options.maxPipeline }),
  });
  const db = drizzle(options.oneTrip ? withoutAsking(sql) : sql, { schema });
  return {
    db,
    close: () => sql.end({ timeout: 5 }),
  };
}

/**
 * Run a database unit of work with a request-scoped client and guarantee socket cleanup.
 * Preferred in Cloudflare Workers so connections never outlive a request invocation.
 *
 * Closing waits for the other side, for up to five seconds. With `waitUntil` nobody waits with it.
 */
export async function withDbClient<T>(
  connectionString: string,
  fn: (db: Database) => Promise<T>,
  options?: CreateDbOptions,
): Promise<T> {
  const { db, close } = openDb(connectionString, options);
  try {
    return await fn(db);
  } finally {
    const closing = close();
    if (options?.waitUntil) options.waitUntil(closing);
    else await closing;
  }
}

export type Database = ReturnType<typeof openDb>["db"];
