import { createFileRoute } from "@tanstack/react-router";
import { buildAgentGuide } from "../lib/agent-guide.ts";
import { PUBLIC_CACHE_CONTROL } from "../lib/http-policy.ts";
import { site } from "../lib/site.ts";
import { OPEN_PARTS } from "../parts.gen.ts";

export const Route = createFileRoute("/llms.txt")({
  server: {
    handlers: {
      GET: () =>
        new Response(
          buildAgentGuide({
            siteName: site.SITE_NAME,
            siteTagline: site.SITE_TAGLINE,
            siteUrl: site.SITE_URL,
            mcpUrl: site.MCP_URL,
            githubRepo: site.GITHUB_REPO,
            parts: OPEN_PARTS,
          }),
          {
            headers: {
              "content-type": "text/plain; charset=utf-8",
              "cache-control": PUBLIC_CACHE_CONTROL,
            },
          },
        ),
    },
  },
});
