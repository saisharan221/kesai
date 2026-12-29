/**
 * Bounded per-isolate TTL cache storing resolved values only.
 *
 * Designed for Cloudflare Workers isolates serving read-mostly catalog data:
 * - Stores resolved values (never in-flight `Promise`s) so concurrent requests in
 *   the same isolate never share an I/O context across requests (Cloudflare Workers
 *   cancels or hangs cross-request Promises when the initiating request ends).
 * - Rejections or values rejected by `shouldCache` are never retained so
 *   transient outages or empty fallbacks are never pinned in memory.
 * - Evicts the oldest entry when `maxEntries` is exceeded to keep Worker RAM flat.
 */
export interface TtlCacheOptions<V> {
  ttlMs: number;
  maxEntries?: number;
  /** Optional predicate; when it returns false, the resolved value is not retained after completion. */
  shouldCache?: (value: V) => boolean;
}

interface CacheEntry<V> {
  value: V;
  expiresAt: number;
  seq: number;
}

export class TtlCache<V> {
  private readonly entries = new Map<string, CacheEntry<V>>();
  private readonly ttlMs: number;
  private readonly maxEntries: number;
  private readonly shouldCache: ((value: V) => boolean) | undefined;
  private generation = 0;
  private seq = 0;

  constructor(options: TtlCacheOptions<V>) {
    this.ttlMs = options.ttlMs;
    this.maxEntries = Math.max(1, options.maxEntries ?? 64);
    this.shouldCache = options.shouldCache;
  }

  async getOrLoad(key: string, load: () => Promise<V>, now = Date.now()): Promise<V> {
    const existing = this.entries.get(key);
    if (existing && now < existing.expiresAt) {
      return existing.value;
    }
    if (existing) this.entries.delete(key);

    const gen = this.generation;
    const seq = ++this.seq;
    const value = await load();
    if (this.shouldCache && !this.shouldCache(value)) {
      return value;
    }
    // Never let an older in-flight load repopulate after `clear()` or overwrite a newer load.
    if (this.generation !== gen) {
      return value;
    }
    const current = this.entries.get(key);
    if (current && current.seq > seq) {
      return value;
    }

    if (!current && this.entries.size >= this.maxEntries) {
      const oldest = this.entries.keys().next().value;
      if (oldest !== undefined) this.entries.delete(oldest);
    }
    this.entries.set(key, { value, expiresAt: now + this.ttlMs, seq });
    return value;
  }

  clear(): void {
    this.generation += 1;
    this.entries.clear();
  }
}
