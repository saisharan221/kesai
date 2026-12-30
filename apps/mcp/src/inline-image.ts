// Origin-pinned, byte-capped, magic-byte-verified image fetcher for inline MCP `image` content
// blocks. Pure Web Standards so it runs identically on Cloudflare Workers and Bun/Node.

export type InlineImageMime = "image/webp" | "image/png" | "image/jpeg";

export interface InlineImageBlock {
  type: "image";
  data: string;
  mimeType: InlineImageMime;
}

export interface InlineImageOptions {
  fetch?: typeof fetch;
  /** Maximum decoded bytes allowed per image (default 160 KB). */
  maxBytes?: number;
  /** Per-request timeout in ms (default 2500 ms). */
  timeoutMs?: number;
}

export const DEFAULT_INLINE_IMAGE_MAX_BYTES = 160 * 1024;
export const DEFAULT_INLINE_IMAGE_TIMEOUT_MS = 2500;
export const MAX_INLINE_IMAGES = 4;

/** Resolve `urlOrPath` only if it stays strictly on `allowedOrigin` (http/https). */
export function pinnedImageUrl(allowedOrigin: string, urlOrPath: string): string | null {
  try {
    const base = new URL(allowedOrigin);
    if (base.protocol !== "https:" && base.protocol !== "http:") return null;
    const resolved = new URL(urlOrPath, base);
    if (resolved.origin !== base.origin) return null;
    if (resolved.protocol !== base.protocol) return null;
    return resolved.toString();
  } catch {
    return null;
  }
}

/** Detect image type from magic bytes so HTML error pages are never returned as images. */
export function detectImageMime(bytes: Uint8Array): InlineImageMime | null {
  if (bytes.length < 12) return null;
  // WebP: "RIFF" <4 bytes> "WEBP"
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return "image/webp";
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "image/png";
  }
  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return "image/jpeg";
  }
  return null;
}

/** Chunked Web-Standards base64 encoding (safe on Workers without stack overflow). */
export function encodeBase64(bytes: Uint8Array): string {
  const CHUNK = 0x8000;
  let binary = "";
  for (let i = 0; i < bytes.length; i += CHUNK) {
    const slice = bytes.subarray(i, Math.min(i + CHUNK, bytes.length));
    let part = "";
    for (let j = 0; j < slice.length; j++) {
      part += String.fromCharCode(slice[j] ?? 0);
    }
    binary += part;
  }
  return btoa(binary);
}

async function readBytesCapped(res: Response, maxBytes: number): Promise<Uint8Array | null> {
  const declared = Number(res.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > maxBytes) {
    await res.body?.cancel();
    return null;
  }
  if (!res.body) {
    const buf = new Uint8Array(await res.arrayBuffer());
    return buf.byteLength <= maxBytes ? buf : null;
  }
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value) continue;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return out;
}

/**
 * Fetch one image strictly from `allowedOrigin` and return an MCP `image` content block.
 * Returns `null` on any validation, network, timeout, redirect, size or magic-byte failure.
 */
export async function fetchInlineImage(
  allowedOrigin: string,
  urlOrPath: string,
  options: InlineImageOptions = {},
): Promise<InlineImageBlock | null> {
  const url = pinnedImageUrl(allowedOrigin, urlOrPath);
  if (!url) return null;
  if (!options.fetch) {
    const host = new URL(url).hostname;
    if (host.endsWith(".test") || host.endsWith(".example") || host.endsWith(".invalid")) {
      return null;
    }
  }
  const doFetch = options.fetch ?? globalThis.fetch;
  if (!doFetch) return null;
  const maxBytes = options.maxBytes ?? DEFAULT_INLINE_IMAGE_MAX_BYTES;
  const timeoutMs = options.timeoutMs ?? DEFAULT_INLINE_IMAGE_TIMEOUT_MS;
  try {
    const res = await doFetch(url, {
      redirect: "manual",
      headers: { accept: "image/webp,image/png,image/jpeg;q=0.8" },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (res.status !== 200) {
      await res.body?.cancel();
      return null;
    }
    const bytes = await readBytesCapped(res, maxBytes);
    if (!bytes) return null;
    const mimeType = detectImageMime(bytes);
    if (!mimeType) return null;
    return {
      type: "image",
      data: encodeBase64(bytes),
      mimeType,
    };
  } catch {
    return null;
  }
}

export interface InlineImageTarget {
  /** Human-readable identifier attached as a caption before the image block. */
  label?: string;
  allowedOrigin: string;
  paths: readonly string[];
}

export interface LabeledInlineImage {
  label?: string;
  block: InlineImageBlock;
}

/**
 * Fetch up to `maxCount` inline images in parallel, trying fallback paths per target if the first
 * exceeds `maxBytes` or fails. Preserves each target's label so failed fetches never shift images
 * onto the wrong result.
 */
export async function fetchInlineImages(
  targets: readonly InlineImageTarget[],
  options: InlineImageOptions & { maxCount?: number } = {},
): Promise<LabeledInlineImage[]> {
  const limit = Math.min(options.maxCount ?? MAX_INLINE_IMAGES, MAX_INLINE_IMAGES);
  const picked = targets.slice(0, limit);
  const results = await Promise.all(
    picked.map(async ({ label, allowedOrigin, paths }): Promise<LabeledInlineImage | null> => {
      for (const path of paths) {
        const block = await fetchInlineImage(allowedOrigin, path, options);
        if (block) return label ? { label, block } : { block };
      }
      return null;
    }),
  );
  return results.filter((entry): entry is LabeledInlineImage => entry !== null);
}

/**
 * Convert labeled inline images into MCP content blocks, prefixing each image with a short text
 * caption when a label is present so image-to-result identity survives partial fetch failures.
 */
export function inlineImageContent(
  images: readonly LabeledInlineImage[],
): Array<{ type: "text"; text: string } | InlineImageBlock> {
  return images.flatMap(({ label, block }) =>
    label ? [{ type: "text" as const, text: `Preview: ${label}` }, block] : [block],
  );
}
