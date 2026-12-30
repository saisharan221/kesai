import { describe, expect, test } from "bun:test";
import {
  detectImageMime,
  encodeBase64,
  fetchInlineImage,
  fetchInlineImages,
  inlineImageContent,
  pinnedImageUrl,
} from "./inline-image.ts";

// Minimal valid 12-byte WebP header ("RIFF" + 4 bytes + "WEBP")
const FAKE_WEBP = new Uint8Array([
  0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50, 0x56, 0x50, 0x38, 0x20,
]);
const FAKE_PNG = new Uint8Array([
  0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
]);

describe("pinnedImageUrl", () => {
  test("allows relative paths and same-origin URLs", () => {
    expect(pinnedImageUrl("https://kesai.dev", "/sections/ghostty.card.webp")).toBe(
      "https://kesai.dev/sections/ghostty.card.webp",
    );
    expect(
      pinnedImageUrl("https://kesai.dev", "https://kesai.dev/sections/ghostty.card.webp"),
    ).toBe("https://kesai.dev/sections/ghostty.card.webp");
  });

  test("rejects cross-origin and non-http URLs", () => {
    expect(pinnedImageUrl("https://kesai.dev", "https://evil.example/x.webp")).toBeNull();
    expect(pinnedImageUrl("https://kesai.dev", "//evil.example/x.webp")).toBeNull();
    expect(pinnedImageUrl("https://kesai.dev", "http://kesai.dev/x.webp")).toBeNull();
    expect(pinnedImageUrl("javascript:alert(1)", "/x.webp")).toBeNull();
  });
});

describe("detectImageMime", () => {
  test("sniffs WebP and PNG and rejects HTML", () => {
    expect(detectImageMime(FAKE_WEBP)).toBe("image/webp");
    expect(detectImageMime(FAKE_PNG)).toBe("image/png");
    expect(detectImageMime(new TextEncoder().encode("<!doctype html><html>"))).toBeNull();
  });
});

describe("fetchInlineImage", () => {
  test("returns base64 WebP block on valid response", async () => {
    const mockFetch = (async () =>
      new Response(FAKE_WEBP, {
        status: 200,
        headers: { "content-type": "image/webp" },
      })) as unknown as typeof fetch;

    const block = await fetchInlineImage("https://kesai.dev", "/sections/test.card.webp", {
      fetch: mockFetch,
    });
    expect(block).toEqual({
      type: "image",
      mimeType: "image/webp",
      data: encodeBase64(FAKE_WEBP),
    });
  });

  test("rejects redirects, non-200, oversized bodies, and non-image HTML", async () => {
    const redirectFetch = (async () =>
      new Response(null, {
        status: 302,
        headers: { location: "https://evil.example/a.webp" },
      })) as unknown as typeof fetch;
    expect(
      await fetchInlineImage("https://kesai.dev", "/sections/a.webp", { fetch: redirectFetch }),
    ).toBeNull();

    const htmlFetch = (async () =>
      new Response("<!doctype html><h1>Not found</h1>", {
        status: 200,
      })) as unknown as typeof fetch;
    expect(
      await fetchInlineImage("https://kesai.dev", "/sections/a.webp", { fetch: htmlFetch }),
    ).toBeNull();

    const bigFetch = (async () =>
      new Response(FAKE_WEBP, {
        status: 200,
        headers: { "content-length": "999999" },
      })) as unknown as typeof fetch;
    expect(
      await fetchInlineImage("https://kesai.dev", "/sections/a.webp", {
        fetch: bigFetch,
        maxBytes: 100,
      }),
    ).toBeNull();
  });

  test("fetchInlineImages falls back to card thumbnail and preserves label captions on partial failures", async () => {
    const mockFetch = (async (input: string | URL | Request) => {
      const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
      if (url.endsWith("missing.webp")) {
        return new Response("Not found", { status: 404 });
      }
      if (url.endsWith(".card.webp")) {
        return new Response(FAKE_WEBP, { status: 200 });
      }
      return new Response(new Uint8Array(200), { status: 200 });
    }) as unknown as typeof fetch;

    const blocks = await fetchInlineImages(
      [
        {
          label: "Missing First",
          allowedOrigin: "https://kesai.dev",
          paths: ["/sections/missing.webp"],
        },
        {
          label: "Ghostty Hero",
          allowedOrigin: "https://kesai.dev",
          paths: ["/sections/full.webp", "/sections/full.card.webp"],
        },
      ],
      { fetch: mockFetch, maxBytes: 100 },
    );
    expect(blocks).toHaveLength(1);
    expect(blocks[0]?.label).toBe("Ghostty Hero");
    expect(blocks[0]?.block.mimeType).toBe("image/webp");

    const content = inlineImageContent(blocks);
    expect(content).toHaveLength(2);
    expect(content[0]).toEqual({ type: "text", text: "Preview: Ghostty Hero" });
    expect(content[1]?.type).toBe("image");
  });
});
