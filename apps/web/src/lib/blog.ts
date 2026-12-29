// Client-safe helpers for the `/blog` pages (bylines, formatting, and WordPress.com image sizing).

export interface BlogAuthorProfile {
  id: string;
  name: string;
  role?: string;
  bio?: string;
  url?: string;
  avatarUrl: string | null;
}

/** Separate reusable author profiles for Kesai's co-founders, selectable per post in Webflow CMS. */
export const BLOG_AUTHORS = {
  keenan: {
    id: "keenan",
    name: "Keenan Arsianto",
    role: "Design & Product, Kesai",
    bio: "Designs component benchmarks, UI quality audits, and design system research at Kesai.",
    avatarUrl: null,
  },
  saisharan: {
    id: "saisharan",
    name: "Saisharan Raja",
    role: "Engineering & Founder, Kesai",
    bio: "Builds the Kesai catalog, live preview runtime, and MCP developer tooling at Videntic.",
    avatarUrl: null,
  },
} as const satisfies Record<string, BlogAuthorProfile>;

/** Default Kesai co-authors used when a CMS post leaves its author field blank. */
export const DEFAULT_BLOG_AUTHORS: readonly BlogAuthorProfile[] = [
  BLOG_AUTHORS.keenan,
  BLOG_AUTHORS.saisharan,
];

export const DEFAULT_BLOG_BYLINE = "Keenan Arsianto and Saisharan Raja";

/** What the blog is about, on its page, in its feed and in its Markdown. */
export const BLOG_DESCRIPTION =
  "Guides to building good UI with coding agents, and to choosing the components to build it from.";

const KEENAN_ALIAS_RE = /^keenan(\s+arsianto|-arsianto)?$/i;
const SAISHARAN_ALIAS_RE =
  /^(sai(\s*sharan(\s+raja)?)?|saisharan(\s+raja)?|sai-sharan|saisharan-raja)$/i;
const GENERIC_TEAM_RE = /^kesai(\s+team)?$/i;

/** Format one or more author profiles into a natural byline string. */
export function formatAuthorByline(authors: readonly Pick<BlogAuthorProfile, "name">[]): string {
  const names = authors.map((a) => a.name.trim()).filter(Boolean);
  if (names.length === 0) return "";
  if (names.length === 1) return names[0] ?? "";
  if (names.length === 2) return `${names[0]} and ${names[1]}`;
  return `${names.slice(0, -1).join(", ")}, and ${names[names.length - 1]}`;
}

/** Split a display byline (e.g. `Keenan Arsianto and Saisharan Raja`) into individual names. */
export function splitAuthorNames(byline: string | readonly string[] | null | undefined): string[] {
  if (!byline) return [];
  if (typeof byline !== "string") {
    return byline.flatMap((entry) => splitAuthorNames(entry));
  }
  const trimmed = byline.trim();
  if (!trimmed) return [];
  return trimmed
    .split(/\s*(?:,\s*and\s+|\s+and\s+|\s*&\s*|,)\s*/i)
    .map((part) => part.trim())
    .filter(Boolean);
}

/**
 * Resolve a CMS author field into separate structured author profiles.
 * - Tagging `"Keenan"` or `"Keenan Arsianto"` returns only Keenan Arsianto.
 * - Tagging `"Sai"`, `"Sai Sharan"`, or `"Saisharan Raja"` returns only Saisharan Raja.
 * - Tagging both or leaving the field blank returns both separate Kesai profiles.
 * - Explicit external guest authors pass through unchanged.
 */
export function resolveBlogAuthors(raw: string | null | undefined): BlogAuthorProfile[] {
  const trimmed = raw?.trim() ?? "";
  if (!trimmed || GENERIC_TEAM_RE.test(trimmed)) {
    return [...DEFAULT_BLOG_AUTHORS];
  }
  const parts = splitAuthorNames(trimmed);
  if (parts.length === 0) return [...DEFAULT_BLOG_AUTHORS];

  const resolved: BlogAuthorProfile[] = [];
  const seen = new Set<string>();
  const add = (profile: BlogAuthorProfile) => {
    if (seen.has(profile.id)) return;
    seen.add(profile.id);
    resolved.push(profile);
  };

  for (const part of parts) {
    if (KEENAN_ALIAS_RE.test(part)) {
      add(BLOG_AUTHORS.keenan);
    } else if (SAISHARAN_ALIAS_RE.test(part)) {
      add(BLOG_AUTHORS.saisharan);
    } else if (GENERIC_TEAM_RE.test(part)) {
      for (const author of DEFAULT_BLOG_AUTHORS) add(author);
    } else {
      const id =
        part
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-+|-+$/g, "") || part.toLowerCase();
      add({ id, name: part, avatarUrl: null });
    }
  }
  return resolved.length > 0 ? resolved : [...DEFAULT_BLOG_AUTHORS];
}

/** Normalize a CMS author field into a display byline string. */
export function normalizeBlogAuthorName(raw: string | null | undefined): string {
  return formatAuthorByline(resolveBlogAuthors(raw));
}

/** `3 Dec 2026` in UTC, or null for a missing or unparseable timestamp. */
export function formatBlogDate(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** True when an article was modified more than a day after it was published. */
export function wasUpdated(publishedAt: string, updatedAt: string): boolean {
  const published = Date.parse(publishedAt);
  const updated = Date.parse(updatedAt);
  if (!Number.isFinite(published) || !Number.isFinite(updated)) return false;
  return updated - published > 24 * 60 * 60 * 1000;
}

function resizable(url: URL): boolean {
  const host = url.hostname;
  return (
    host.endsWith(".files.wordpress.com") ||
    host.endsWith(".wp.com") ||
    (host.endsWith(".wordpress.com") && url.pathname.startsWith("/wp-content/"))
  );
}

/**
 * A WordPress.com image at `width` CSS pixels. WordPress.com's image CDN resizes on `?w=`, so cards
 * never download a 2000px original. Other hosts are returned unchanged.
 */
export function blogImageUrl(src: string, width: number): string {
  try {
    const url = new URL(src);
    if (!resizable(url)) return src;
    url.searchParams.set("w", String(Math.round(width)));
    return url.toString();
  } catch {
    return src;
  }
}

/** `srcset` for a WordPress.com image (1x and 2x of `width`), or undefined for other hosts. */
export function blogImageSrcSet(src: string, width: number): string | undefined {
  try {
    if (!resizable(new URL(src))) return undefined;
  } catch {
    return undefined;
  }
  return `${blogImageUrl(src, width)} 1x, ${blogImageUrl(src, width * 2)} 2x`;
}
