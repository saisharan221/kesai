// A part by its own slug (/sites/twenty/command-menu): redirects to the product page with that
// part selected, so a part can be linked without knowing which screen it sits on.
import { createFileRoute } from "@tanstack/react-router";
import { getSitePage } from "../../lib/sites.server.ts";
import { sitePath } from "../../lib/sites.ts";

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export const Route = createFileRoute("/sites/$slug_/$part")({
  server: {
    handlers: {
      GET: async ({ params, request }) => {
        const ok = SLUG.test(params.slug) && SLUG.test(params.part);
        const page = ok ? await getSitePage(params.slug) : null;
        const part = page?.parts.find((p) => p.key.split("/").pop() === params.part);
        if (!page || !part) return new Response("Not found", { status: 404 });
        const to = new URL(sitePath(params.slug), request.url);
        to.searchParams.set("part", part.key);
        // Not Response.redirect: its headers are immutable and the app adds its own.
        return new Response(null, {
          status: 301,
          headers: { Location: `${to.pathname}${to.search}` },
        });
      },
    },
  },
});
