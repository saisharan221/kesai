import { describe, expect, test } from "bun:test";
import {
  FRAME_ANCESTORS,
  handlePreviewRequest,
  objectKey,
  PREVIEW_HTML_CSP,
  type PreviewBucket,
  type PreviewCacheStore,
  type PreviewObject,
} from "./index.ts";

function bucket(object: PreviewObject | null): PreviewBucket {
  return { get: async () => object };
}

function stored(contentType: string, extra?: Partial<PreviewObject>): PreviewObject {
  return {
    body: new ReadableStream(),
    httpEtag: '"abc"',
    writeHttpMetadata(headers) {
      headers.set("content-type", contentType);
      headers.set("cache-control", "public, max-age=300");
    },
    ...extra,
  };
}

describe("preview edge", () => {
  test("rejects path traversal", () => {
    expect(objectKey("/shadcn/p/button.html")).toBe("shadcn/p/button.html");
    expect(objectKey("/../secret")).toBeNull();
    expect(objectKey("/%2e%2e/secret")).toBeNull();
    expect(objectKey("/")).toBeNull();
  });

  test("HTML gets nosniff, frame-ancestors and form-action 'none', and keeps the object's cache header", async () => {
    const response = await handlePreviewRequest(
      new Request("https://previews.kesai.dev/shadcn/p/button.html"),
      bucket(stored("text/html; charset=utf-8")),
    );
    expect(response.status).toBe(200);
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    expect(response.headers.get("content-security-policy")).toBe(PREVIEW_HTML_CSP);
    expect(PREVIEW_HTML_CSP).toContain(FRAME_ANCESTORS);
    expect(PREVIEW_HTML_CSP).toContain("form-action 'none'");
    expect(PREVIEW_HTML_CSP).toContain("object-src 'none'");
    expect(PREVIEW_HTML_CSP).toContain("base-uri 'none'");
    expect(PREVIEW_HTML_CSP).toContain("connect-src 'self'");
    expect(response.headers.get("cache-control")).toBe("public, max-age=300");
    expect(response.headers.get("x-frame-options")).toBeNull();
  });

  test("non-HTML is nosniff and is not given a framing policy", async () => {
    const response = await handlePreviewRequest(
      new Request("https://previews.kesai.dev/logos/128/shadcn.png"),
      bucket(stored("image/png")),
    );
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
    expect(response.headers.get("content-security-policy")).toBeNull();
  });

  test("non-ranged GET is 200 even when R2 populates object.range", async () => {
    const response = await handlePreviewRequest(
      new Request("https://previews.kesai.dev/mui/p/date-picker.html"),
      bucket(stored("text/html; charset=utf-8", { range: { offset: 0, length: 500 } })),
    );
    expect(response.status).toBe(200);
  });

  test("a ranged object is 206", async () => {
    const response = await handlePreviewRequest(
      new Request("https://previews.kesai.dev/demo.mp4", { headers: { range: "bytes=0-10" } }),
      bucket(stored("video/mp4", { range: { offset: 0, length: 11 } })),
    );
    expect(response.status).toBe(206);
  });

  test("CORS allows kesai.dev origins and omits others", async () => {
    const allowed = await handlePreviewRequest(
      new Request("https://previews.kesai.dev/shadcn/src/button.json", {
        headers: { origin: "https://kesai.dev" },
      }),
      bucket(stored("application/json")),
    );
    expect(allowed.status).toBe(200);
    expect(allowed.headers.get("access-control-allow-origin")).toBe("https://kesai.dev");
    expect(allowed.headers.get("vary")).toBe("Origin");

    const preflight = await handlePreviewRequest(
      new Request("https://previews.kesai.dev/shadcn/src/button.json", {
        method: "OPTIONS",
        headers: { origin: "https://kesai.dev" },
      }),
      bucket(null),
    );
    expect(preflight.status).toBe(204);
    expect(preflight.headers.get("access-control-allow-origin")).toBe("https://kesai.dev");

    const other = await handlePreviewRequest(
      new Request("https://previews.kesai.dev/shadcn/src/button.json", {
        headers: { origin: "https://evil.example" },
      }),
      bucket(stored("application/json")),
    );
    expect(other.headers.get("access-control-allow-origin")).toBeNull();
  });

  test("missing objects 404 with nosniff", async () => {
    const response = await handlePreviewRequest(
      new Request("https://previews.kesai.dev/missing.html"),
      bucket(null),
    );
    expect(response.status).toBe(404);
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
  });

  test("edge caches 200 GET objects via waitUntil, serves HEAD hits, and keeps CORS origin-safe", async () => {
    const entries = new Map<string, Response>();
    const cache: PreviewCacheStore = {
      async match(req) {
        const url = typeof req === "string" ? req : req.url;
        return entries.get(url)?.clone();
      },
      async put(req, res) {
        const url = typeof req === "string" ? req : req.url;
        entries.set(url, res.clone());
      },
    };
    let r2Calls = 0;
    const countingBucket: PreviewBucket = {
      get: async () => {
        r2Calls++;
        return stored("application/json", {
          body: new Response('{"ok":true}').body,
        });
      },
    };
    const pending: Promise<unknown>[] = [];

    const first = await handlePreviewRequest(
      new Request("https://previews.kesai.dev/shadcn/src/button.json?v=1", {
        headers: { origin: "https://kesai.dev" },
      }),
      countingBucket,
      { cache, waitUntil: (p) => pending.push(p) },
    );
    expect(first.status).toBe(200);
    expect(first.headers.get("x-edge-cache")).toBe("MISS");
    expect(first.headers.get("access-control-allow-origin")).toBe("https://kesai.dev");
    expect(await first.text()).toBe('{"ok":true}');
    expect(pending).toHaveLength(1);
    await Promise.all(pending);

    // Repeat GET from a disallowed origin hits cache (0 R2 reads) and must NOT leak kesai.dev ACAO.
    const evilHit = await handlePreviewRequest(
      new Request("https://previews.kesai.dev/shadcn/src/button.json?v=1", {
        headers: { origin: "https://evil.example" },
      }),
      countingBucket,
      { cache },
    );
    expect(evilHit.status).toBe(200);
    expect(evilHit.headers.get("x-edge-cache")).toBe("HIT");
    expect(evilHit.headers.get("access-control-allow-origin")).toBeNull();
    expect(await evilHit.text()).toBe('{"ok":true}');
    expect(r2Calls).toBe(1);

    // Allowed alternate origin gets its own ACAO on the same cached entry.
    const wwwHit = await handlePreviewRequest(
      new Request("https://previews.kesai.dev/shadcn/src/button.json?v=1", {
        method: "HEAD",
        headers: { origin: "https://www.kesai.dev" },
      }),
      countingBucket,
      { cache },
    );
    expect(wwwHit.status).toBe(200);
    expect(wwwHit.headers.get("x-edge-cache")).toBe("HIT");
    expect(wwwHit.headers.get("access-control-allow-origin")).toBe("https://www.kesai.dev");
    expect(wwwHit.headers.get("vary")).toBe("Origin");
    expect(await wwwHit.text()).toBe("");
    expect(r2Calls).toBe(1);

    // Ranged requests bypass edge cache.
    const ranged = await handlePreviewRequest(
      new Request("https://previews.kesai.dev/shadcn/src/button.json?v=1", {
        headers: { range: "bytes=0-4" },
      }),
      countingBucket,
      { cache },
    );
    expect(ranged.status).toBe(200);
    expect(r2Calls).toBe(2);
  });
});
