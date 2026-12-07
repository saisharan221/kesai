import { canonicalUrl } from "./seo.ts";

/** Identify the catalog platform, not the independent libraries it indexes. */
export function productIdentityJsonLd(siteUrl: string, siteName: string) {
  const url = canonicalUrl(siteUrl);
  return {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "@id": `${url}#software`,
    name: siteName,
    url,
    description:
      `${siteName} is a platform for discovering and comparing UI components across component libraries, with live previews for supported components and a hosted MCP server for AI coding agents.`,
    applicationCategory: "DeveloperApplication",
    operatingSystem: "Web",
    isRelatedTo: { "@id": `${url}#website` },
  };
}
