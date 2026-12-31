import { describe, expect, it, mock } from "bun:test";

// broadcast.server.ts reaches Postgres through db.server.ts, which imports the Workers runtime.
mock.module("cloudflare:workers", () => ({ env: {}, waitUntil: () => {} }));

const { dryRunProvider, inSegment, resendProvider, unsubscribeToken, verifyUnsubscribe } =
  await import("./broadcast.server.ts");
const { digestDraft, draftFromChangelog, renderEmail } = await import("./email.ts");
const { CHANGELOG } = await import("../content/changelog.ts");

const DAY = 86_400_000;
const now = Date.UTC(2026, 11, 11);
const person = (over: Partial<Parameters<typeof inSegment>[0]> = {}) => ({
  userId: "user_1",
  email: "a@x.dev",
  createdAt: now - 90 * DAY,
  lastActiveAt: now - 2 * DAY,
  optedOut: false,
  admin: false,
  ...over,
});

describe("audience segments", () => {
  it("filters by join date, activity and admin flag", () => {
    expect(inSegment(person(), "all", now)).toBe(true);
    expect(inSegment(person(), "active", now)).toBe(true);
    expect(inSegment(person({ lastActiveAt: now - 45 * DAY }), "active", now)).toBe(false);
    expect(inSegment(person({ lastActiveAt: null }), "active", now)).toBe(false);
    expect(inSegment(person(), "new", now)).toBe(false);
    expect(inSegment(person({ createdAt: now - 5 * DAY }), "new", now)).toBe(true);
    expect(inSegment(person(), "admins", now)).toBe(false);
    expect(inSegment(person({ admin: true }), "admins", now)).toBe(true);
  });
});

describe("unsubscribe tokens", () => {
  it("are per-user HMACs that only verify for the same user and secret", async () => {
    process.env.EMAIL_UNSUBSCRIBE_SECRET = "test-secret-one";
    const token = await unsubscribeToken("user_1");
    expect(token).toMatch(/^[A-Za-z0-9_-]{32}$/);
    expect(await verifyUnsubscribe("user_1", token ?? "")).toBe(true);
    expect(await verifyUnsubscribe("user_2", token ?? "")).toBe(false);
    expect(await verifyUnsubscribe("user_1", `${token?.slice(0, 31)}x`)).toBe(false);
    process.env.EMAIL_UNSUBSCRIBE_SECRET = "test-secret-two";
    expect(await verifyUnsubscribe("user_1", token ?? "")).toBe(false);
    delete process.env.EMAIL_UNSUBSCRIBE_SECRET;
  });

  it("are unavailable without a secret, so live sends refuse to start", async () => {
    delete process.env.EMAIL_UNSUBSCRIBE_SECRET;
    delete process.env.CLERK_SECRET_KEY;
    expect(await unsubscribeToken("user_1")).toBeNull();
    expect(await verifyUnsubscribe("user_1", "anything")).toBe(false);
  });
});

describe("providers", () => {
  const message = { to: "a@x.dev", subject: "Hi", html: "<p>Hi</p>", text: "Hi", headers: {} };

  it("sends one Resend batch with an idempotency key", async () => {
    const calls: { url: string; init: RequestInit }[] = [];
    const fake = (async (url: string, init: RequestInit) => {
      calls.push({ url, init });
      return new Response(JSON.stringify({ data: [{ id: "1" }] }), { status: 200 });
    }) as unknown as typeof fetch;
    const result = await resendProvider("re_test", "Kesai <hi@kesai.dev>", fake).send(
      [message],
      "k-1",
    );
    expect(result).toEqual({ delivered: 1 });
    expect(calls[0]?.url).toBe("https://api.resend.com/emails/batch");
    const headers = calls[0]?.init.headers as Record<string, string>;
    expect(headers["idempotency-key"]).toBe("k-1");
    expect(JSON.parse(String(calls[0]?.init.body))[0]).toMatchObject({
      from: "Kesai <hi@kesai.dev>",
      to: ["a@x.dev"],
    });
  });

  it("reports Resend errors instead of throwing", async () => {
    const fake = (async () =>
      new Response(JSON.stringify({ message: "Invalid from" }), {
        status: 422,
      })) as unknown as typeof fetch;
    const result = await resendProvider("re_test", "bad", fake).send([message], "k-2");
    expect(result).toEqual({ delivered: 0, error: "Resend 422: Invalid from" });
  });

  it("dry runs never deliver", () => {
    expect(dryRunProvider.live).toBe(false);
  });
});

describe("email rendering", () => {
  it("escapes the subject, includes the unsubscribe link and a plain-text part", () => {
    const { html, text } = renderEmail(
      { subject: "A <b> & c", preheader: "Line", markdown: "Hello [docs](/docs)" },
      {
        siteUrl: "https://kesai.dev",
        unsubscribeUrl: "https://kesai.dev/email/unsubscribe?u=1&t=x",
      },
    );
    expect(html).toContain("A &lt;b&gt; &amp; c");
    expect(html).toContain('href="https://kesai.dev/docs"');
    expect(html).toContain("https://kesai.dev/email/unsubscribe?u=1&amp;t=x");
    expect(text).toContain("Hello docs (https://kesai.dev/docs)");
    expect(text).toContain(
      "Unsubscribe from Kesai product updates: https://kesai.dev/email/unsubscribe?u=1&t=x",
    );
  });

  it("drafts an email from a changelog entry and a digest of the latest three", () => {
    const entry = CHANGELOG[0];
    if (!entry) throw new Error("changelog is empty");
    const draft = draftFromChangelog(entry, "https://kesai.dev");
    expect(draft.subject).toBe(entry.title);
    expect(draft.markdown).toContain(`https://kesai.dev/changelog#${entry.id}`);
    const digest = digestDraft("https://kesai.dev");
    expect(digest.markdown.match(/^## /gm)).toHaveLength(3);
  });
});
