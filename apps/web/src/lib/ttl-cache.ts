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
}

export class TtlCache<V> {
  private readonly entries = new Map<string, CacheEntry<V>>();
  private readonly ttlMs: number;
  private readonly maxEntries: number;
  private readonly shouldCache: ((value: V) => boolean) | undefined;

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

    const value = await load();
    if (this.shouldCache && !this.shouldCache(value)) {
      return value;
    }

    if (!this.entries.has(key) && this.entries.size >= this.maxEntries) {
      const oldest = this.entries.keys().next().value;
      if (oldest !== undefined) this.entries.delete(oldest);
    }
    this.entries.set(key, { value, expiresAt: now + this.ttlMs });
    return value;
  }

  clear(): void {
    this.entries.clear();
  }
}
