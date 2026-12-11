import { createFileRoute } from "@tanstack/react-router";
import { optOut, verifyUnsubscribe } from "../../../lib/broadcast.server.ts";

const text = (body: string, status = 200) =>
  new Response(`${body}\n`, {
    status,
    headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
  });

/**
 * POST /api/email/unsubscribe: RFC 8058 one-click (mail clients POST `List-Unsubscribe=One-Click`
 * to the `List-Unsubscribe` URL) and the confirm button on /email/unsubscribe. Both carry `u`
 * (Clerk user id) and `t` (HMAC of it), in the query or the form body.
 */
export const Route = createFileRoute("/api/email/unsubscribe")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const url = new URL(request.url);
        const form = await request.formData().catch(() => null);
        const userId = String(form?.get("u") ?? url.searchParams.get("u") ?? "");
        const token = String(form?.get("t") ?? url.searchParams.get("t") ?? "");
        if (!userId || !token || !(await verifyUnsubscribe(userId, token))) {
          return text("This unsubscribe link isn't valid.", 400);
        }
        try {
          await optOut(userId);
        } catch (error) {
          console.error("[unsubscribe] Clerk update failed", error);
          return text("Couldn't unsubscribe right now. Try again in a minute.", 503);
        }
        if (form?.get("u")) {
          return new Response(null, {
            status: 303,
            headers: { location: "/email/unsubscribe?done=true" },
          });
        }
        return text("Unsubscribed.");
      },
    },
  },
});
