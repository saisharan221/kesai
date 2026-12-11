// Client-importable server functions for /admin/emails. Every one re-checks the admin allowlist.
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireAdmin } from "./admin.server.ts";
import {
  audienceSummary,
  emailProvider,
  listBroadcasts,
  sendBroadcast,
  sendTest,
  unsubscribeToken,
} from "./broadcast.server.ts";
import { SEGMENT_KEYS } from "./email.ts";
import { serverEnv } from "./env.server.ts";

const draft = z.object({
  subject: z.string().trim().min(1).max(200),
  preheader: z.string().trim().max(200).optional(),
  markdown: z.string().trim().min(1).max(20_000),
});

export const fetchEmailAdmin = createServerFn({ method: "GET" })
  .validator(z.object({ fresh: z.boolean().optional() }))
  .handler(async ({ data }) => {
    const admin = await requireAdmin();
    const provider = emailProvider();
    const [audience, log, unsubscribeReady] = await Promise.all([
      audienceSummary(admin, data.fresh),
      listBroadcasts(),
      unsubscribeToken("probe").then(Boolean),
    ]);
    return {
      provider: provider.name,
      live: provider.live,
      from: serverEnv().EMAIL_FROM,
      unsubscribeReady,
      admin: { email: admin.email },
      audience,
      log,
    };
  });

export const sendTestEmail = createServerFn({ method: "POST" })
  .validator(z.object({ draft }))
  .handler(async ({ data }) => sendTest(data.draft, await requireAdmin()));

export const sendBroadcastEmail = createServerFn({ method: "POST" })
  .validator(
    z.object({
      draft,
      segment: z.enum(SEGMENT_KEYS as [string, ...string[]]),
      expectedCount: z.number().int().min(1),
    }),
  )
  .handler(async ({ data }) => {
    const admin = await requireAdmin();
    return sendBroadcast(
      data.draft,
      data.segment as (typeof SEGMENT_KEYS)[number],
      data.expectedCount,
      admin,
    );
  });
