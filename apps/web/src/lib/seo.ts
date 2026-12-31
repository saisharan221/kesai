import { splitAuthorNames } from "./blog.ts";
import { OG_IMAGES } from "./og-images.ts";

type JsonLd = Record<string, unknown>;

/** About as much of a title as a search engine shows. */
export const TITLE_MAX = 60;
/** And of a description. */
export const DESCRIPTION_MAX = 160;

export function encodePathSegment(segment: string): string {
  return encodeURIComponent(segment);
}

export function encodeSplatPath(splat: string): string {
  return splat
    .split("/")
    .filter((segment) => segment.length > 0)
    .map(encodeURIComponent)
    .join("/");
}

export function canonicalUrl(siteUrl: string, path = "/"): string {
  const base = siteUrl.replace(/\/+$/, "");
  const clean = `/${path.replace(/^\/+/, "")}`.replace(/\/+$/, "") || "/";
  return clean === "/" ? `${base}/` : `${base}${clean}`;
}

export interface SeoInput {
  siteUrl: string;
  siteName: string;
  title: string;
  description?: string;
  path?: string;
  /** Absolute share image. Defaults to `/og.png` on the site origin (1200×630). */
  image?: string;
  /** Pixel size of a custom `image`, when known (the default image is always 1200×630). */
  imageWidth?: number | null;
  imageHeight?: number | null;
  /** `og:type`; defaults to `website`. */
  type?: "website" | "article";
  /** Article metadata (`article:*`), used with `type: "article"`. */
  article?: {
    publishedTime?: string;
    modifiedTime?: string;
    author?: string | readonly string[] | null;
    section?: string | null;
    tags?: string[];
  };
  /** Keep the page out of search results. Its links still count, and so does the page for people. */
  noindex?: boolean;
}

interface MetaTag {
  title?: string;
  name?: string;
  property?: string;
  content?: string;
}

/** Route `head()` helper: title, description, OpenGraph, Twitter card and canonical link. */
export function seo({
  siteUrl,
  siteName,
  title,
  description,
  path = "/",
  image,
  imageWidth,
  imageHeight,
  type = "website",
  article,
  noindex = false,
}: SeoInput) {
  const url = canonicalUrl(siteUrl, path);
  // The name goes at the end, unless the title begins with it or needs the room.
  const named = `${title} | ${siteName}`;
  const fullTitle = title.startsWith(siteName) || named.length > TITLE_MAX ? title : named;
  const imageUrl = image ?? `${siteUrl.replace(/\/+$/, "")}${OG_IMAGES.main}`;
  const width = image ? imageWidth : 1200;
  const height = image ? imageHeight : 630;
  const meta: MetaTag[] = [
    { title: fullTitle },
    { property: "og:title", content: fullTitle },
    { property: "og:url", content: url },
    { property: "og:site_name", content: siteName },
    { property: "og:type", content: type },
    { property: "og:image", content: imageUrl },
    ...(width && height
      ? [
          { property: "og:image:width", content: String(width) },
          { property: "og:image:height", content: String(height) },
        ]
      : []),
    { name: "twitter:card", content: "summary_large_image" },
    { name: "twitter:image", content: imageUrl },
  ];
  if (description) {
    meta.push(
      { name: "description", content: description },
      { property: "og:description", content: description },
    );
  }
  if (type === "article" && article) {
    if (article.publishedTime) {
      meta.push({ property: "article:published_time", content: article.publishedTime });
    }
    if (article.modifiedTime) {
      meta.push({ property: "article:modified_time", content: article.modifiedTime });
    }
    const authors = splitAuthorNames(article.author);
    if (authors.length > 0) {
      // TanStack Router deduplicates <meta> tags by `property`, so join co-authors into one tag.
      meta.push({
        property: "article:author",
        content: typeof article.author === "string" ? article.author.trim() : authors.join(", "),
      });
    }
    if (article.section) meta.push({ property: "article:section", content: article.section });
    for (const tag of article.tags ?? []) meta.push({ property: "article:tag", content: tag });
  }
  if (noindex) meta.push({ name: "robots", content: "noindex, follow" });
  return { meta, links: [{ rel: "canonical", href: url }] };
}

/** Serialise JSON-LD for a `<script type="application/ld+json">` tag (escapes `</script>`). */
export function jsonLdScript(data: JsonLd | JsonLd[]) {
  return {
    type: "application/ld+json",
    children: JSON.stringify(data).replace(/</g, "\\u003c"),
  };
}

export interface IdentityInput {
  siteUrl: string;
  siteName: string;
  /** The promise, for the website. */
  description: string;
  /** What the product is, in full sentences. */
  about: string;
  /** `owner/name` on GitHub. */
  githubRepo: string;
}

/**
 * Who is behind the site, the site, and the product: three linked entities, so search engines and
 * assistants can tell Kesai from the libraries and products it shows.
 */
export function identityJsonLd(input: IdentityInput): JsonLd[] {
  const url = canonicalUrl(input.siteUrl);
  const repo = `https://github.com/${input.githubRepo}`;
  const context = "https://schema.org";
  return [
    {
      "@context": context,
      "@type": "Organization",
      "@id": `${url}#organization`,
      name: input.siteName,
      url,
      logo: { "@type": "ImageObject", url: `${url}apple-touch-icon.png`, width: 180, height: 180 },
      sameAs: [repo],
    },
    {
      "@context": context,
      "@type": "WebSite",
      "@id": `${url}#website`,
      name: input.siteName,
      url,
      description: input.description,
      publisher: { "@id": `${url}#organization` },
      about: { "@id": `${url}#software` },
    },
    {
      "@context": context,
      "@type": "SoftwareApplication",
      "@id": `${url}#software`,
      name: input.siteName,
      url,
      description: input.about,
      applicationCategory: "DeveloperApplication",
      operatingSystem: "Any",
      isAccessibleForFree: true,
      offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
      license: "https://opensource.org/license/mit",
      installUrl: `${url}#mcp`,
      sameAs: [repo],
      publisher: { "@id": `${url}#organization` },
    },
  ];
}

export interface WebPageInput {
  type: "AboutPage" | "Blog" | "CollectionPage" | "ContactPage" | "TechArticle" | "WebPage";
  name: string;
  path: string;
  description?: string;
  /** Absolute address of the picture the page is about. */
  image?: string;
  /** What it is about, when that isn't Kesai itself. */
  about?: JsonLd;
}

/** What a page is, tied to the site and product that `identityJsonLd` describes on the home page. */
export function webPageJsonLd(
  siteUrl: string,
  { type, name, path, description, image, about }: WebPageInput,
): JsonLd {
  const root = canonicalUrl(siteUrl);
  const ours = type === "AboutPage" || type === "TechArticle";
  return {
    "@context": "https://schema.org",
    "@type": type,
    ...(type === "TechArticle" ? { headline: name } : { name }),
    url: canonicalUrl(siteUrl, path),
    ...(description ? { description } : {}),
    isPartOf: { "@id": `${root}#website` },
    publisher: { "@id": `${root}#organization` },
    ...(image ? { image } : {}),
    ...(about || ours ? { about: about ?? { "@id": `${root}#software` } } : {}),
  };
}

export function breadcrumbJsonLd(
  siteUrl: string,
  crumbs: Array<{ name: string; path: string }>,
): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      item: canonicalUrl(siteUrl, crumb.path),
    })),
  };
}

export function itemListJsonLd(
  siteUrl: string,
  name: string,
  items: Array<{ name: string; path: string }>,
): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name,
    numberOfItems: items.length,
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      url: canonicalUrl(siteUrl, item.path),
    })),
  };
}

export function faqPageJsonLd(items: ReadonlyArray<{ q: string; a: string }>): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };
}

export interface SourceCodeInput {
  name: string;
  path: string;
  description?: string;
  codeRepository?: string;
  license?: string;
  programmingLanguage?: string;
  author?: string;
}

export function softwareSourceCodeJsonLd(siteUrl: string, input: SourceCodeInput): JsonLd {
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareSourceCode",
    name: input.name,
    url: canonicalUrl(siteUrl, input.path),
    programmingLanguage: input.programmingLanguage ?? "TypeScript",
    ...(input.description ? { description: input.description } : {}),
    ...(input.codeRepository ? { codeRepository: input.codeRepository } : {}),
    ...(input.license ? { license: input.license } : {}),
    ...(input.author ? { author: { "@type": "Person", name: input.author } } : {}),
  };
}

export interface BlogPostingAuthorInput {
  name: string;
  role?: string;
  url?: string;
}

export interface BlogPostingInput {
  title: string;
  path: string;
  description?: string;
  image?: string | null;
  publishedAt: string;
  updatedAt: string;
  authorName?: string | readonly string[] | null;
  authors?: readonly BlogPostingAuthorInput[];
  section?: string | null;
  keywords?: string[];
  siteName: string;
}

/** schema.org `BlogPosting` for a `/blog/<slug>` article. */
export function blogPostingJsonLd(siteUrl: string, input: BlogPostingInput): JsonLd {
  const url = canonicalUrl(siteUrl, input.path);
  const structuredAuthors: BlogPostingAuthorInput[] =
    input.authors && input.authors.length > 0
      ? [...input.authors]
      : splitAuthorNames(input.authorName).map((name) => ({ name }));
  const toPerson = (author: BlogPostingAuthorInput) => ({
    "@type": "Person",
    name: author.name,
    ...(author.role ? { jobTitle: author.role } : {}),
    ...(author.url ? { url: author.url } : {}),
  });
  const authorLd =
    structuredAuthors.length > 1
      ? structuredAuthors.map(toPerson)
      : structuredAuthors.length === 1 && structuredAuthors[0]
        ? toPerson(structuredAuthors[0])
        : undefined;
  return {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: input.title.slice(0, 110),
    url,
    mainEntityOfPage: { "@type": "WebPage", "@id": url },
    datePublished: input.publishedAt,
    dateModified: input.updatedAt,
    ...(input.description ? { description: input.description } : {}),
    ...(input.image ? { image: [input.image] } : {}),
    ...(authorLd ? { author: authorLd } : {}),
    ...(input.section ? { articleSection: input.section } : {}),
    ...(input.keywords?.length ? { keywords: input.keywords.join(", ") } : {}),
    publisher: {
      "@type": "Organization",
      name: input.siteName,
      url: canonicalUrl(siteUrl),
      logo: { "@type": "ImageObject", url: `${siteUrl.replace(/\/+$/, "")}/apple-touch-icon.png` },
    },
    isPartOf: {
      "@type": "Blog",
      name: `${input.siteName} Blog`,
      url: canonicalUrl(siteUrl, "/blog"),
    },
  };
}
