import { describe, expect, it } from "bun:test";
import { TtlCache } from "./ttl-cache.ts";

describe("TtlCache", () => {
  it("serves resolved cached values until TTL expires without sharing in-flight promises across requests", async () => {
    let calls = 0;
    const cache = new TtlCache<string>({ ttlMs: 1000 });
    const load = async () => {
      calls++;
      const current = calls;
      await new Promise((r) => setTimeout(r, 10));
      return `v${current}`;
    };

    // Concurrent cold requests must NOT share one in-flight Promise (Cloudflare Workers I/O context trap).
    const [a, b] = await Promise.all([
      cache.getOrLoad("k", load, 100),
      cache.getOrLoad("k", load, 100),
    ]);
    expect(a).toBe("v1");
    expect(b).toBe("v2");
    expect(calls).toBe(2);

    // Subsequent reads hit the resolved value until TTL expires.
    expect(await cache.getOrLoad("k", load, 500)).toBe("v2");
    expect(calls).toBe(2);

    expect(await cache.getOrLoad("k", load, 1200)).toBe("v3");
    expect(calls).toBe(3);
  });

  it("isolates a failing cold request from a concurrent healthy request", async () => {
    const cache = new TtlCache<string>({ ttlMs: 10_000 });
    const failing = cache.getOrLoad(
      "k",
      async () => {
        await new Promise((r) => setTimeout(r, 5));
        throw new Error("request cancelled");
      },
      100,
    );
    const healthy = cache.getOrLoad(
      "k",
      async () => {
        await new Promise((r) => setTimeout(r, 15));
        return "ok";
      },
      100,
    );

    const [r1, r2] = await Promise.allSettled([failing, healthy]);
    expect(r1.status).toBe("rejected");
    expect(r2).toEqual({ status: "fulfilled", value: "ok" });
    expect(await cache.getOrLoad("k", async () => "stale", 200)).toBe("ok");
  });

  it("evicts entries rejected by shouldCache or failed promises", async () => {
    let n = 0;
    const cache = new TtlCache<number>({ ttlMs: 10_000, shouldCache: (v) => v > 0 });
    expect(await cache.getOrLoad("k", async () => 0, 100)).toBe(0);
    expect(await cache.getOrLoad("k", async () => ++n, 200)).toBe(1);
    expect(await cache.getOrLoad("k", async () => ++n, 300)).toBe(1);

    const errCache = new TtlCache<string>({ ttlMs: 10_000 });
    await expect(
      errCache.getOrLoad(
        "boom",
        async () => {
          throw new Error("db down");
        },
        100,
      ),
    ).rejects.toThrow("db down");
    expect(await errCache.getOrLoad("boom", async () => "recovered", 200)).toBe("recovered");
  });

  it("evicts the oldest key when maxEntries is reached", async () => {
    let calls = 0;
    const cache = new TtlCache<number>({ ttlMs: 10_000, maxEntries: 2 });
    await cache.getOrLoad("a", async () => ++calls, 100);
    await cache.getOrLoad("b", async () => ++calls, 100);
    await cache.getOrLoad("c", async () => ++calls, 100);
    expect(await cache.getOrLoad("b", async () => ++calls, 100)).toBe(2);
    expect(await cache.getOrLoad("a", async () => ++calls, 100)).toBe(4);
  });

  it("never lets an older in-flight load overwrite fresh data after clear() or a newer load", async () => {
    const cache = new TtlCache<string>({ ttlMs: 10_000 });
    let resolveStale: ((v: string) => void) | undefined;
    const staleLoad = cache.getOrLoad(
      "report",
      () =>
        new Promise<string>((resolve) => {
          resolveStale = resolve;
        }),
      100,
    );

    // Admin hits Refresh (`clear()`) and loads fresher data before the older request resolves.
    cache.clear();
    expect(await cache.getOrLoad("report", async () => "fresh", 110)).toBe("fresh");

    resolveStale?.("stale");
    expect(await staleLoad).toBe("stale");
    // Cache must keep "fresh", never overwritten by the older in-flight load.
    expect(await cache.getOrLoad("report", async () => "third", 120)).toBe("fresh");

    // Also verify clear() alone prevents a pre-clear load from repopulating an empty cache.
    let resolveBeforeClear: ((v: string) => void) | undefined;
    const beforeClear = cache.getOrLoad(
      "audience",
      () =>
        new Promise<string>((resolve) => {
          resolveBeforeClear = resolve;
        }),
      200,
    );
    cache.clear();
    resolveBeforeClear?.("old-audience");
    await beforeClear;
    expect(await cache.getOrLoad("audience", async () => "new-audience", 210)).toBe("new-audience");
  });
});
