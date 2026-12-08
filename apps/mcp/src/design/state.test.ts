import { describe, expect, it } from "bun:test";
import {
  AUDIT_ID_RE,
  createDbDesignState,
  createMemoryDesignState,
  DESIGN_STATE_TTL_MS,
  type DesignSessionState,
  DesignStateError,
  emptyDesignState,
  isUploadToken,
  MAX_AUDIT_LENGTH,
  MAX_AUDITS_PER_UPLOAD,
  MAX_EXCEPTIONS,
  mergeSessionState,
  SESSION_ID_RE,
  UPLOAD_TOKEN_RE,
  UPLOAD_TOKEN_TTL_MS,
  validateRawAudit,
} from "./state.ts";

function makeAudit(overrides: Record<string, unknown> = {}): string {
  return JSON.stringify({
    v: "kesai-audit/7",
    url: "https://example.com/dashboard",
    vp: { w: 1440, h: 900 },
    theme: "light",
    ...overrides,
  });
}

describe("validateRawAudit", () => {
  it("accepts a valid kesai-audit JSON payload and extracts metadata", () => {
    const raw = makeAudit({
      url: "https://app.example.com/billing?tab=invoices",
      vp: { w: 390, h: 844 },
      theme: "dark",
    });
    const res = validateRawAudit(raw);
    expect(res).toMatchObject({
      ok: true,
      viewport: "390x844",
      theme: "dark",
      url: "https://app.example.com/billing",
    });
    expect(res.ok && res.sanitizedRaw).not.toContain("tab=invoices");
  });

  it("handles missing or malformed optional metadata gracefully", () => {
    const raw = JSON.stringify({
      v: "kesai-audit/3",
      vp: { w: -10, h: "auto" },
      theme: "sepia",
      url: "   ",
    });
    expect(validateRawAudit(raw)).toMatchObject({
      ok: true,
      viewport: null,
      theme: null,
      url: null,
    });
  });

  it("truncates URLs longer than 300 characters", () => {
    const longUrl = `https://example.com/${"a".repeat(350)}`;
    const res = validateRawAudit(makeAudit({ url: longUrl }));
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.url?.length).toBe(300);
      expect(res.url).toBe(longUrl.slice(0, 300));
    }
  });

  it("rejects too-short, oversized, invalid JSON, non-object, and non-kesai payloads", () => {
    expect(validateRawAudit("").ok).toBe(false);
    expect(validateRawAudit("{").ok).toBe(false);
    expect(validateRawAudit("x".repeat(MAX_AUDIT_LENGTH + 1)).ok).toBe(false);
    expect(validateRawAudit("{not-json}").ok).toBe(false);
    expect(validateRawAudit("[]").ok).toBe(false);
    expect(validateRawAudit("null").ok).toBe(false);
    expect(validateRawAudit('"kesai-audit/7"').ok).toBe(false);
    expect(validateRawAudit(JSON.stringify({ v: "other/1" })).ok).toBe(false);
    expect(validateRawAudit(JSON.stringify({ vp: { w: 1440, h: 900 } })).ok).toBe(false);
  });
});

describe("mergeSessionState", () => {
  it("merges scalar/list fields, dials, specs, and exceptions across rounds without mutating inputs", () => {
    const base: DesignSessionState = {
      pattern: "dashboard",
      mode: "platform",
      aggressiveness: "bold",
      dials: { density: "dense", theme: "light" },
      specs: {
        character: { decision: "Single dominant MRR figure leads the top band" },
        shape: { style: "sharp", radii: [2, 0], from: "linear/issues" },
        typeSizes: [13, 15, 24, 36],
        accentCount: 1,
      },
      primaryAction: "New report",
      references: ["linear/issues", "grafana/dashboard"],
      states: ["default", "empty"],
      screens: ["/dashboard"],
      decisions: ["Compact metric strip -> tabular numerals -> faster scanning"],
      exceptions: [
        "card-grid: deliberate comparison layout for live metrics",
        "eyebrows: brand convention for section headers",
      ],
    };
    const snapshot = structuredClone(base);

    const merged = mergeSessionState(base, {
      dials: { theme: "both", expression: "quiet", density: undefined },
      specs: {
        shape: { style: "middle", radii: [8, 4] },
        spacing: [4, 8, 16, 24],
      },
      states: ["default", "empty", "loading", "error"],
      exceptions: [
        "Card-Grid: updated reason for three-column comparison matrix",
        "accent-count: two semantic hues needed for status badges",
      ],
    });

    expect(base).toEqual(snapshot);
    expect(merged).toEqual({
      pattern: "dashboard",
      mode: "platform",
      aggressiveness: "bold",
      dials: { density: "dense", theme: "both", expression: "quiet" },
      specs: {
        character: { decision: "Single dominant MRR figure leads the top band" },
        shape: { style: "middle", radii: [8, 4] },
        typeSizes: [13, 15, 24, 36],
        accentCount: 1,
        spacing: [4, 8, 16, 24],
      },
      primaryAction: "New report",
      references: ["linear/issues", "grafana/dashboard"],
      states: ["default", "empty", "loading", "error"],
      screens: ["/dashboard"],
      decisions: ["Compact metric strip -> tabular numerals -> faster scanning"],
      exceptions: [
        "Card-Grid: updated reason for three-column comparison matrix",
        "eyebrows: brand convention for section headers",
        "accent-count: two semantic hues needed for status badges",
      ],
    });
  });

  it("caps merged exceptions at 12 entries while retaining the newest additions", () => {
    const initial = Array.from(
      { length: MAX_EXCEPTIONS },
      (_, i) => `check-${i + 1}: reason number ${i + 1} for screen`,
    );
    const merged = mergeSessionState(
      { exceptions: initial },
      {
        exceptions: [
          "check-13: brand new exception thirteen kept",
          "check-14: brand new exception fourteen kept",
        ],
      },
    );

    expect(merged.exceptions?.length).toBe(MAX_EXCEPTIONS);
    expect(merged.exceptions?.[0]).toBe("check-3: reason number 3 for screen");
    expect(merged.exceptions?.at(-2)).toBe("check-13: brand new exception thirteen kept");
    expect(merged.exceptions?.at(-1)).toBe("check-14: brand new exception fourteen kept");
  });

  it("initializes cleanly when base is null", () => {
    const state = mergeSessionState(null, {
      pattern: "pricing",
      dials: { shape: "round" },
      exceptions: ["   ", "same-size-cards: three tiers require matched visual weight"],
    });
    expect(state).toEqual({
      pattern: "pricing",
      dials: { shape: "round" },
      exceptions: ["same-size-cards: three tiers require matched visual weight"],
    });
  });

  it("persists and clones multi-language primaryAction arrays without mutating inputs", () => {
    const actions = ["New invoice", "Neue Rechnung"];
    const first = mergeSessionState(null, { primaryAction: actions });
    actions.push("Mutated");
    expect(first.primaryAction).toEqual(["New invoice", "Neue Rechnung"]);

    const second = mergeSessionState(first, { mode: "platform" });
    expect(second.primaryAction).toEqual(["New invoice", "Neue Rechnung"]);
    expect(second.primaryAction).not.toBe(first.primaryAction);

    const replaced = mergeSessionState(second, { primaryAction: "Create report" });
    expect(replaced.primaryAction).toBe("Create report");
  });
});

describe("createMemoryDesignState", () => {
  it("stores and retrieves raw audit payloads preserving exact strings and request order", async () => {
    const clock = 1_700_000_000_000;
    const store = createMemoryDesignState({ now: () => clock });
    expect(store.configured).toBe(true);

    const desktop = makeAudit({ vp: { w: 1440, h: 900 }, theme: "light", url: "/pricing" });
    const phone = makeAudit({ vp: { w: 390, h: 844 }, theme: "dark", url: "/pricing" });

    const put = await store.putAudits([desktop, phone], "user_1");
    expect(put.auditIds).toHaveLength(2);
    for (const id of put.auditIds) {
      expect(id).toMatch(AUDIT_ID_RE);
    }
    const [id1 = "", id2 = ""] = put.auditIds;
    expect(put.audits).toEqual([
      { id: id1, viewport: "1440x900", theme: "light", url: "/pricing" },
      { id: id2, viewport: "390x844", theme: "dark", url: "/pricing" },
    ]);
    expect(put.expiresAt).toBe(new Date(clock + DESIGN_STATE_TTL_MS).toISOString());

    const missingId = "aud_000000000000000000000000";
    const got = await store.getAudits([id2, missingId, id1, missingId, "not-an-id"], "user_1");
    expect(Array.from(got.audits.keys())).toEqual([id2, id1]);
    expect(got.audits.get(id1)).toBe(desktop);
    expect(got.audits.get(id2)).toBe(phone);
    expect(got.missing).toEqual([missingId, "not-an-id"]);

    const emptyGot = await store.getAudits([], "user_1");
    expect(emptyGot.audits.size).toBe(0);
    expect(emptyGot.missing).toEqual([]);
  });

  it("enforces max 6 audits per upload and atomic payload validation", async () => {
    const store = createMemoryDesignState();

    await expect(store.putAudits([])).rejects.toMatchObject({
      name: "DesignStateError",
      code: "INVALID_AUDIT",
    });

    const seven = Array.from({ length: MAX_AUDITS_PER_UPLOAD + 1 }, () => makeAudit());
    await expect(store.putAudits(seven)).rejects.toMatchObject({
      name: "DesignStateError",
      code: "TOO_MANY_AUDITS",
    });

    const oversized = JSON.stringify({ v: "kesai-audit/7", pad: "a".repeat(MAX_AUDIT_LENGTH) });
    await expect(store.putAudits([oversized])).rejects.toMatchObject({
      name: "DesignStateError",
      code: "INVALID_AUDIT",
    });

    await expect(store.putAudits([makeAudit(), "{broken"])).rejects.toBeInstanceOf(
      DesignStateError,
    );
  });

  it("enforces principal isolation for audits and sessions without leaking or overwriting", async () => {
    const store = createMemoryDesignState();

    // Principal A uploads an audit; Principal B and unauth callers cannot read it.
    const uploaded = await store.putAudits([makeAudit()], "principal_a");
    const [auditId = ""] = uploaded.auditIds;

    const readByOwner = await store.getAudits([auditId], "principal_a");
    expect(readByOwner.audits.has(auditId)).toBe(true);
    expect(readByOwner.missing).toEqual([]);

    const readByOther = await store.getAudits([auditId], "principal_b");
    expect(readByOther.audits.size).toBe(0);
    expect(readByOther.missing).toEqual([auditId]);

    const readByUnauth = await store.getAudits([auditId]);
    expect(readByUnauth.audits.size).toBe(0);
    expect(readByUnauth.missing).toEqual([auditId]);

    // Unauthenticated local-dev audit (principalId = null) remains accessible.
    const unauthUpload = await store.putAudits([makeAudit()]);
    const [unauthId = ""] = unauthUpload.auditIds;
    expect((await store.getAudits([unauthId])).audits.has(unauthId)).toBe(true);
    expect((await store.getAudits([unauthId], "principal_a")).audits.has(unauthId)).toBe(true);

    // Principal A creates a session.
    const sessionA = await store.upsertSession(
      undefined,
      { pattern: "dashboard", primaryAction: "Create invoice" },
      "principal_a",
    );
    expect(sessionA.sessionId).toMatch(SESSION_ID_RE);
    expect(sessionA.sessionReset).toBeUndefined();

    // Principal B and unauth cannot read Principal A's session.
    expect(await store.getSession(sessionA.sessionId, "principal_b")).toBeNull();
    expect(await store.getSession(sessionA.sessionId)).toBeNull();

    // Principal B attempting to upsert Principal A's session ID gets a fresh session and never mutates A.
    const attemptB = await store.upsertSession(
      sessionA.sessionId,
      { pattern: "settings", primaryAction: "Save changes" },
      "principal_b",
    );
    expect(attemptB.sessionReset).toBe(true);
    expect(attemptB.sessionId).toMatch(SESSION_ID_RE);
    expect(attemptB.sessionId).not.toBe(sessionA.sessionId);
    expect(attemptB.state).toEqual({ pattern: "settings", primaryAction: "Save changes" });

    // Principal A's session is completely untouched.
    const stillA = await store.getSession(sessionA.sessionId, "principal_a");
    expect(stillA).toEqual({ pattern: "dashboard", primaryAction: "Create invoice" });
  });

  it("merges session state across rounds and resets on unknown or expired session IDs", async () => {
    let clock = 1_700_000_000_000;
    const ttlMs = 60_000;
    const store = createMemoryDesignState({ ttlMs, now: () => clock });

    // Round 1: create session.
    const r1 = await store.upsertSession(
      undefined,
      {
        pattern: "dashboard",
        mode: "platform",
        dials: { density: "dense", theme: "dark" },
        specs: { typeSizes: [13, 15, 28], shape: { style: "sharp", radii: [2] } },
        references: ["linear/issues"],
        exceptions: ["eyebrows: brand convention for section titles"],
      },
      "user_1",
    );
    expect(r1.sessionReset).toBeUndefined();

    // Round 2 (halfway through TTL): merge new exception and dial, refreshing TTL.
    clock += 30_000;
    const r2 = await store.upsertSession(
      r1.sessionId,
      {
        dials: { expression: "quiet" },
        states: ["default", "empty", "loading"],
        exceptions: ["card-grid: deliberate three-metric summary row"],
      },
      "user_1",
    );
    expect(r2.sessionId).toBe(r1.sessionId);
    expect(r2.sessionReset).toBeUndefined();
    expect(r2.expiresAt).toBe(new Date(clock + ttlMs).toISOString());
    expect(r2.state).toEqual({
      pattern: "dashboard",
      mode: "platform",
      dials: { density: "dense", theme: "dark", expression: "quiet" },
      specs: { typeSizes: [13, 15, 28], shape: { style: "sharp", radii: [2] } },
      references: ["linear/issues"],
      states: ["default", "empty", "loading"],
      exceptions: [
        "eyebrows: brand convention for section titles",
        "card-grid: deliberate three-metric summary row",
      ],
    });

    // Advance past original TTL (40s after round 2 -> still alive because round 2 refreshed TTL).
    clock += 40_000;
    expect(await store.getSession(r1.sessionId, "user_1")).toEqual(r2.state);

    // Advance past refreshed TTL -> expired.
    clock += 20_000;
    expect(await store.getSession(r1.sessionId, "user_1")).toBeNull();

    const r3 = await store.upsertSession(r1.sessionId, { pattern: "pricing" }, "user_1");
    expect(r3.sessionReset).toBe(true);
    expect(r3.sessionId).not.toBe(r1.sessionId);
    expect(r3.state).toEqual({ pattern: "pricing" });

    // Unknown/malformed session ID also resets cleanly.
    const r4 = await store.upsertSession("ds_unknown", { mode: "website" }, "user_1");
    expect(r4.sessionReset).toBe(true);
    expect(r4.sessionId).toMatch(SESSION_ID_RE);
    expect(r4.state).toEqual({ mode: "website" });
  });

  it("expires audits after TTL", async () => {
    let clock = 1_700_000_000_000;
    const store = createMemoryDesignState({ ttlMs: 10_000, now: () => clock });

    const { auditIds } = await store.putAudits([makeAudit()], "user_1");
    const [id = ""] = auditIds;

    clock += 9_999;
    expect((await store.getAudits([id], "user_1")).audits.has(id)).toBe(true);

    clock += 1;
    const expired = await store.getAudits([id], "user_1");
    expect(expired.audits.size).toBe(0);
    expect(expired.missing).toEqual([id]);
  });

  it("strips URL query strings and fragments before storing audit metadata and payload", async () => {
    const store = createMemoryDesignState();
    const sensitive = makeAudit({
      url: "https://app.customer.test/settings/billing?token=secret_123&email=a@b.com#section",
    });
    const uploaded = await store.putAudits([sensitive], "user_1");
    expect(uploaded.audits[0]?.url).toBe("https://app.customer.test/settings/billing");
    const loaded = await store.getAudits(uploaded.auditIds, "user_1");
    const storedRaw = loaded.audits.get(uploaded.auditIds[0] ?? "") ?? "";
    expect(storedRaw).toContain("https://app.customer.test/settings/billing");
    expect(storedRaw).not.toContain("secret_123");
    expect(storedRaw).not.toContain("a@b.com");
    expect(storedRaw).not.toContain("#section");
  });

  it("mints, hashes at rest, verifies, and expires scoped upload tokens without exposing them as sessions", async () => {
    let clock = 1_700_000_000_000;
    const store = createMemoryDesignState({ now: () => clock });

    const minted = await store.mintUploadToken("user_alice");
    expect(minted.token).toMatch(UPLOAD_TOKEN_RE);
    expect(isUploadToken(minted.token)).toBe(true);
    expect(isUploadToken("kdu_short")).toBe(false);
    expect(isUploadToken("ksm_0123456789abcdef0123456789abcdef")).toBe(false);
    expect(UPLOAD_TOKEN_TTL_MS).toBe(8 * 60 * 60 * 1000);
    expect(minted.expiresAt).toBe(new Date(clock + UPLOAD_TOKEN_TTL_MS).toISOString());

    const verified = await store.verifyUploadToken(minted.token);
    expect(verified).toEqual({
      principalId: "user_alice",
      expiresAt: minted.expiresAt,
    });

    // Compute the hash-at-rest row ID (`utok_<32hex>`) and confirm neither the raw token nor
    // its hashed row ID can ever be read or overwritten through session APIs.
    const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(minted.token));
    const hashHex = Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join(
      "",
    );
    const hashedRowId = `utok_${hashHex.slice(0, 32)}`;
    expect(hashedRowId).not.toContain(minted.token);

    expect(await store.getSession(minted.token, "user_alice")).toBeNull();
    expect(await store.getSession(hashedRowId, "user_alice")).toBeNull();

    const overwriteAttempt = await store.upsertSession(
      hashedRowId,
      { pattern: "dashboard" },
      "user_alice",
    );
    expect(overwriteAttempt.sessionReset).toBe(true);
    expect(overwriteAttempt.sessionId).toMatch(SESSION_ID_RE);
    expect(overwriteAttempt.sessionId).not.toBe(hashedRowId);
    // Token remains completely untouched after session overwrite attempt.
    expect(await store.verifyUploadToken(minted.token)).toEqual(verified);

    // Unknown or malformed tokens never verify.
    expect(await store.verifyUploadToken("kdu_00000000000000000000000000000000")).toBeNull();
    expect(await store.verifyUploadToken("not-a-token")).toBeNull();

    // Token expires at exact TTL boundary.
    clock += UPLOAD_TOKEN_TTL_MS - 1;
    expect(await store.verifyUploadToken(minted.token)).toEqual(verified);
    clock += 1;
    expect(await store.verifyUploadToken(minted.token)).toBeNull();

    // Unauthenticated mint binds principalId: null.
    const anonMinted = await store.mintUploadToken();
    expect(await store.verifyUploadToken(anonMinted.token)).toEqual({
      principalId: null,
      expiresAt: anonMinted.expiresAt,
    });
  });
});

describe("emptyDesignState & unconfigured createDbDesignState", () => {
  it("falls back to an unconfigured provider when no database connection string is set", async () => {
    const dbStore = createDbDesignState({});
    expect(dbStore.configured).toBe(false);

    const fallback = emptyDesignState();
    expect(fallback.configured).toBe(false);

    expect(await dbStore.getSession("ds_000000000000000000000000")).toBeNull();
    expect(await dbStore.getAudits(["aud_000000000000000000000000"])).toEqual({
      audits: new Map(),
      missing: ["aud_000000000000000000000000"],
    });
    expect(await dbStore.verifyUploadToken("kdu_0123456789abcdef0123456789abcdef")).toBeNull();
    await expect(dbStore.putAudits([makeAudit()])).rejects.toMatchObject({
      name: "DesignStateError",
      code: "UNCONFIGURED",
    });
    await expect(dbStore.upsertSession(undefined, { pattern: "dashboard" })).rejects.toMatchObject({
      name: "DesignStateError",
      code: "UNCONFIGURED",
    });
    await expect(dbStore.mintUploadToken("user_1")).rejects.toMatchObject({
      name: "DesignStateError",
      code: "UNCONFIGURED",
    });
  });
});
