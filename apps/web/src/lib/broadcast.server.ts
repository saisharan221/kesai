// Broadcast email for /admin/emails: audience from the Clerk Users API, opt-outs in Clerk
// `privateMetadata.emailOptOut`, delivery through an EmailProvider (Resend, or a dry run when
// RESEND_API_KEY is unset), and a send log in `app.email_broadcasts`.

import { desc, type EmailBroadcast, emailBroadcasts, eq } from "@cc/db";
import { clerkClient } from "@clerk/tanstack-react-start/server";
import { type AdminIdentity, parseAdminAllowlist, pickAdminEmail } from "./admin.server.ts";
import { withDb } from "./db.server.ts";
import { type EmailDraft, renderEmail, SEGMENT_KEYS, type Segment } from "./email.ts";
import { isClerkConfigured, serverEnv } from "./env.server.ts";
import { site } from "./site.ts";
import { TtlCache } from "./ttl-cache.ts";

// ---------- Unsubscribe links ----------

const encoder = new TextEncoder();

async function unsubscribeKey(): Promise<CryptoKey | null> {
  const env = serverEnv();
  const secret =
    env.EMAIL_UNSUBSCRIBE_SECRET ??
    (env.CLERK_SECRET_KEY ? `kesai-unsubscribe:${env.CLERK_SECRET_KEY}` : null);
  if (!secret) return null;
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
}

function base64url(bytes: ArrayBuffer): string {
  return btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

export async function unsubscribeToken(userId: string): Promise<string | null> {
  const key = await unsubscribeKey();
  if (!key) return null;
  const mac = await crypto.subtle.sign("HMAC", key, encoder.encode(`unsubscribe:${userId}`));
  return base64url(mac).slice(0, 32);
}

export async function verifyUnsubscribe(userId: string, token: string): Promise<boolean> {
  const expected = await unsubscribeToken(userId);
  if (!expected || token.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ token.charCodeAt(i);
  return diff === 0;
}

async function unsubscribeLinks(userId: string) {
  const token = (await unsubscribeToken(userId)) ?? "unconfigured";
  const q = `u=${encodeURIComponent(userId)}&t=${encodeURIComponent(token)}`;
  const base = site.SITE_URL.replace(/\/+$/, "");
  return { page: `${base}/email/unsubscribe?${q}`, oneClick: `${base}/api/email/unsubscribe?${q}` };
}

export async function optOut(userId: string): Promise<void> {
  const client = await clerkClient();
  await client.users.updateUserMetadata(userId, { privateMetadata: { emailOptOut: true } });
}

// ---------- Audience ----------

export interface Recipient {
  userId: string;
  email: string;
  createdAt: number;
  lastActiveAt: number | null;
  optedOut: boolean;
  admin: boolean;
}

const DAY = 86_400_000;
const MAX_USERS = 10_000;

async function loadRecipients(): Promise<Recipient[]> {
  const client = await clerkClient();
  const allowlist = parseAdminAllowlist(serverEnv().ADMIN_EMAILS);
  const out: Recipient[] = [];
  for (let offset = 0; offset < MAX_USERS; offset += 500) {
    const page = await client.users.getUserList({ limit: 500, offset, orderBy: "-created_at" });
    for (const user of page.data) {
      const primary = user.emailAddresses.find((e) => e.id === user.primaryEmailAddressId);
      if (primary?.verification?.status !== "verified") continue;
      out.push({
        userId: user.id,
        email: primary.emailAddress,
        createdAt: user.createdAt,
        lastActiveAt: user.lastActiveAt ?? user.lastSignInAt ?? null,
        optedOut: user.privateMetadata?.emailOptOut === true,
        admin:
          pickAdminEmail(
            { verifiedEmails: [primary.emailAddress], role: user.publicMetadata?.role },
            allowlist,
          ) !== null,
      });
    }
    if (page.data.length < 500) break;
  }
  return out;
}

const audienceCache = new TtlCache<Recipient[]>({ ttlMs: 2 * 60_000, maxEntries: 1 });

export function inSegment(r: Recipient, segment: Segment, now = Date.now()): boolean {
  if (segment === "admins") return r.admin;
  if (segment === "new") return now - r.createdAt <= 30 * DAY;
  if (segment === "active") return r.lastActiveAt !== null && now - r.lastActiveAt <= 30 * DAY;
  return true;
}

export interface AudienceSummary {
  available: boolean;
  reason?: string;
  segments: Record<Segment, { reachable: number; optedOut: number }>;
}

/** Everyone in a segment who can be emailed. Without Clerk (local dev) that's just the admin. */
async function recipientsFor(segment: Segment, admin: AdminIdentity, fresh = false) {
  if (!isClerkConfigured()) {
    const self: Recipient = {
      userId: admin.userId,
      email: admin.email,
      createdAt: Date.now(),
      lastActiveAt: Date.now(),
      optedOut: false,
      admin: true,
    };
    return [self].filter((r) => inSegment(r, segment));
  }
  if (fresh) audienceCache.clear();
  const all = await audienceCache.getOrLoad("all", loadRecipients);
  return all.filter((r) => inSegment(r, segment));
}

export async function audienceSummary(
  admin: AdminIdentity,
  fresh = false,
): Promise<AudienceSummary> {
  const empty = { reachable: 0, optedOut: 0 };
  const segments = Object.fromEntries(
    SEGMENT_KEYS.map((s) => [s, { ...empty }]),
  ) as AudienceSummary["segments"];
  try {
    for (const segment of SEGMENT_KEYS) {
      const members = await recipientsFor(segment, admin, fresh && segment === "all");
      segments[segment] = {
        reachable: members.filter((r) => !r.optedOut).length,
        optedOut: members.filter((r) => r.optedOut).length,
      };
    }
    return isClerkConfigured()
      ? { available: true, segments }
      : {
          available: false,
          reason: "Clerk isn't configured here, so only you are reachable.",
          segments,
        };
  } catch (error) {
    console.error("[broadcast] Clerk user list failed", error);
    return { available: false, reason: "Couldn't load users from Clerk.", segments };
  }
}

// ---------- Providers ----------

export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
  headers: Record<string, string>;
}

export interface EmailProvider {
  name: "resend" | "dry-run";
  /** False when nothing is actually delivered. */
  live: boolean;
  send(
    messages: EmailMessage[],
    idempotencyKey: string,
  ): Promise<{ delivered: number; error?: string }>;
}

export function resendProvider(
  apiKey: string,
  from: string,
  fetchFn: typeof fetch = fetch,
): EmailProvider {
  return {
    name: "resend",
    live: true,
    async send(messages, idempotencyKey) {
      const res = await fetchFn("https://api.resend.com/emails/batch", {
        method: "POST",
        headers: {
          authorization: `Bearer ${apiKey}`,
          "content-type": "application/json",
          "idempotency-key": idempotencyKey,
        },
        body: JSON.stringify(
          messages.map((m) => ({
            from,
            to: [m.to],
            subject: m.subject,
            html: m.html,
            text: m.text,
            headers: m.headers,
          })),
        ),
        signal: AbortSignal.timeout(20_000),
      });
      if (res.ok) return { delivered: messages.length };
      const body = (await res.json().catch(() => null)) as { message?: string } | null;
      return { delivered: 0, error: `Resend ${res.status}: ${body?.message ?? res.statusText}` };
    },
  };
}

export const dryRunProvider: EmailProvider = {
  name: "dry-run",
  live: false,
  send: async (messages) => ({ delivered: messages.length }),
};

export function emailProvider(): EmailProvider {
  const env = serverEnv();
  return env.RESEND_API_KEY ? resendProvider(env.RESEND_API_KEY, env.EMAIL_FROM) : dryRunProvider;
}

// ---------- Sending + log ----------

export type BroadcastRow = Pick<
  EmailBroadcast,
  | "id"
  | "subject"
  | "segment"
  | "status"
  | "provider"
  | "recipients"
  | "delivered"
  | "failed"
  | "error"
  | "createdBy"
> & { createdAt: string };

async function startLog(values: typeof emailBroadcasts.$inferInsert): Promise<string | null> {
  try {
    const rows = await withDb((db) =>
      db.insert(emailBroadcasts).values(values).returning({ id: emailBroadcasts.id }),
    );
    return rows?.[0]?.id ?? null;
  } catch (error) {
    console.error("[broadcast] log insert failed", error);
    return null;
  }
}

async function finishLog(id: string | null, patch: Partial<typeof emailBroadcasts.$inferInsert>) {
  if (!id) return;
  try {
    await withDb((db) =>
      db
        .update(emailBroadcasts)
        .set({ ...patch, finishedAt: new Date() })
        .where(eq(emailBroadcasts.id, id)),
    );
  } catch (error) {
    console.error("[broadcast] log update failed", error);
  }
}

export async function listBroadcasts(): Promise<BroadcastRow[] | null> {
  try {
    const rows = await withDb((db) =>
      db.select().from(emailBroadcasts).orderBy(desc(emailBroadcasts.createdAt)).limit(25),
    );
    return (
      rows?.map(({ markdown: _m, finishedAt: _f, ...r }) => ({
        ...r,
        createdAt: r.createdAt.toISOString(),
      })) ?? null
    );
  } catch (error) {
    console.error("[broadcast] log read failed", error);
    return null;
  }
}

async function messageFor(
  draft: EmailDraft,
  r: Pick<Recipient, "userId" | "email">,
): Promise<EmailMessage> {
  const links = await unsubscribeLinks(r.userId);
  const { html, text } = renderEmail(draft, { siteUrl: site.SITE_URL, unsubscribeUrl: links.page });
  return {
    to: r.email,
    subject: draft.subject,
    html,
    text,
    headers: {
      "List-Unsubscribe": `<${links.oneClick}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    },
  };
}

export interface SendResult {
  status: "test" | "dry_run" | "sent" | "partial" | "failed";
  provider: EmailProvider["name"];
  recipients: number;
  delivered: number;
  failed: number;
  error?: string;
  logged: boolean;
}

async function deliver(
  draft: EmailDraft,
  recipients: Pick<Recipient, "userId" | "email">[],
  opts: { segment: string; admin: AdminIdentity; test: boolean; provider?: EmailProvider },
): Promise<SendResult> {
  const provider = opts.provider ?? emailProvider();
  if (provider.live && !(await unsubscribeKey())) {
    throw new Error(
      "Set EMAIL_UNSUBSCRIBE_SECRET (or Clerk keys) before sending: every email needs a working unsubscribe link.",
    );
  }
  const logId = await startLog({
    subject: draft.subject,
    markdown: draft.markdown,
    segment: opts.segment,
    status: "sending",
    provider: provider.name,
    recipients: recipients.length,
    createdBy: opts.admin.email,
  });
  let delivered = 0;
  const errors: string[] = [];
  for (let i = 0; i < recipients.length; i += 100) {
    const batch = await Promise.all(recipients.slice(i, i + 100).map((r) => messageFor(draft, r)));
    const result = await provider.send(batch, `${logId ?? crypto.randomUUID()}-${i / 100}`);
    delivered += result.delivered;
    if (result.error) errors.push(result.error);
  }
  const failed = recipients.length - delivered;
  const status: SendResult["status"] = opts.test
    ? "test"
    : !provider.live
      ? "dry_run"
      : failed === 0
        ? "sent"
        : delivered === 0
          ? "failed"
          : "partial";
  const error = errors[0];
  await finishLog(logId, { status, delivered, failed, error: error ?? null });
  return {
    status,
    provider: provider.name,
    recipients: recipients.length,
    delivered,
    failed,
    error,
    logged: logId !== null,
  };
}

export function sendTest(draft: EmailDraft, admin: AdminIdentity, provider?: EmailProvider) {
  return deliver(draft, [{ userId: admin.userId, email: admin.email }], {
    segment: "test",
    admin,
    test: true,
    provider,
  });
}

export async function sendBroadcast(
  draft: EmailDraft,
  segment: Segment,
  expectedCount: number,
  admin: AdminIdentity,
): Promise<SendResult> {
  const recipients = (await recipientsFor(segment, admin, true)).filter((r) => !r.optedOut);
  if (recipients.length !== expectedCount) {
    throw new Error(
      `The audience changed (now ${recipients.length}, you confirmed ${expectedCount}). Check the count and confirm again.`,
    );
  }
  return deliver(draft, recipients, { segment, admin, test: false });
}
