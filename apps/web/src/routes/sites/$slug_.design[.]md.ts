// A product's DESIGN.md, generated from its own source (tokens, type, components), as plain
// markdown for people and agents. Linked quietly from the site header.
import { createFileRoute } from "@tanstack/react-router";
import { PUBLIC_CACHE_CONTROL } from "../../lib/http-policy.ts";
import { getSiteDesignMd } from "../../lib/sites.server.ts";

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const Route = createFileRoute("/sites/$slug_/design.md")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const md = SLUG.test(params.slug) ? await getSiteDesignMd(params.slug) : null;
        if (!md) return new Response("Not found", { status: 404 });
        return new Response(md, {
          headers: {
            "Content-Type": "text/markdown; charset=utf-8",
            "Cache-Control": PUBLIC_CACHE_CONTROL,
          },
        });
      },
    },
  },
});
