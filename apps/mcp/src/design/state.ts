/**
 * Ephemeral server-side state for the Kesai design workflow:
 * - Uploaded DOM audit JSON snapshots (`aud_<24hex>`) stored in `app.mcp_design_audits`
 * - Multi-round `check_design` session state (`ds_<24hex>`) stored in `app.mcp_design_sessions`
 *
 * Every Postgres read filters with `expires_at > now()` (volatile `now()` prevents Cloudflare
 * Hyperdrive from caching mutable `SELECT` responses) and enforces principal isolation so one
 * authenticated principal can never read or overwrite another principal's audits or sessions.
 */

import type { Aggressiveness, Mode, Pattern } from "@cc/core/design-playbook";
import {
  and,
  eq,
  gt,
  inArray,
  isNull,
  lt,
  mcpDesignAudits,
  mcpDesignSessions,
  or,
  sql,
  withDbClient,
} from "@cc/db";
import { connectionString, type Env } from "../env.ts";
import type { Dials, Specs } from "./checks.ts";

export const DESIGN_STATE_TTL_MS = 24 * 60 * 60 * 1000;
export const UPLOAD_TOKEN_TTL_MS = 2 * 60 * 60 * 1000;
export const MIN_AUDIT_LENGTH = 2;
export const MAX_AUDIT_LENGTH = 40_000;
export const MAX_AUDITS_PER_UPLOAD = 6;
export const MAX_EXCEPTIONS = 12;
export const MAX_URL_LENGTH = 300;

export const AUDIT_ID_RE = /^aud_[0-9a-f]{24}$/;
export const SESSION_ID_RE = /^ds_[0-9a-f]{24}$/;
export const UPLOAD_TOKEN_RE = /^kdu_[0-9a-f]{32}$/;
const EXCEPTION_ID_RE = /^\s*([a-z0-9-]+)\s*:/i;

export function isUploadToken(token: string): boolean {
  return UPLOAD_TOKEN_RE.test(token);
}

export type DesignStateErrorCode =
  | "INVALID_AUDIT"
  | "TOO_MANY_AUDITS"
  | "UNCONFIGURED"
  | "NOT_FOUND";

export class DesignStateError extends Error {
  readonly code: DesignStateErrorCode;

  constructor(code: DesignStateErrorCode, message: string) {
    super(message);
    this.name = "DesignStateError";
    this.code = code;
  }
}

export interface DesignSessionState {
  pattern?: Pattern;
  mode?: Mode;
  aggressiveness?: Aggressiveness;
  dials?: Dials;
  specs?: Specs;
  primaryAction?: string | string[];
  references?: string[];
  states?: string[];
  screens?: string[];
  /** Sanitized `url title` descriptors seen across audited rounds in this session. */
  auditedScreens?: string[];
  decisions?: string[];
  exceptions?: string[];
  approvedBy?: "user" | "none";
  landingStyle?: "bold" | "quiet";
}

export interface StoredAuditMeta {
  id: string;
  viewport: string | null;
  theme: string | null;
  url: string | null;
}

export interface PutAuditsResult {
  auditIds: string[];
  audits: StoredAuditMeta[];
  expiresAt: string;
}

export interface GetAuditsResult {
  audits: Map<string, string>;
  missing: string[];
}

export interface UpsertSessionResult {
  sessionId: string;
  state: DesignSessionState;
  expiresAt: string;
  /** True when a caller supplied a `sessionId` that was unknown, expired, or owned by another principal. */
  sessionReset?: boolean;
}

export interface MintUploadTokenResult {
  token: string;
  expiresAt: string;
}

export interface VerifiedUploadToken {
  principalId: string | null;
  expiresAt: string;
}

export interface DesignStateProvider {
  readonly configured: boolean;
  putAudits(rawAudits: readonly string[], principalId?: string): Promise<PutAuditsResult>;
  getAudits(ids: readonly string[], principalId?: string): Promise<GetAuditsResult>;
  getSession(id: string, principalId?: string): Promise<DesignSessionState | null>;
  upsertSession(
    id: string | undefined,
    patch: Partial<DesignSessionState>,
    principalId?: string,
  ): Promise<UpsertSessionResult>;
  mintUploadToken(principalId?: string): Promise<MintUploadTokenResult>;
  verifyUploadToken(token: string): Promise<VerifiedUploadToken | null>;
}

export type ValidateRawAuditResult =
  | {
      ok: true;
      sanitizedRaw: string;
      viewport: string | null;
      theme: string | null;
      url: string | null;
    }
  | { ok: false; error: string };

/**
 * Extract only a non-sensitive error tag (Postgres SQLSTATE code or Error name) for Worker logs.
 * Never returns `err.message`, `err.query`, or bound parameter arrays (which Drizzle attaches to
 * Postgres errors and could otherwise leak audit payloads, URLs, or session decisions).
 */
export function safeErrorTag(err: unknown): string {
  if (!err || typeof err !== "object") return "unknown_error";
  const rec = err as { code?: unknown; name?: unknown; cause?: unknown };
  if (typeof rec.code === "string" && /^[A-Z0-9_]{2,20}$/i.test(rec.code)) {
    return `pg:${rec.code}`;
  }
  if (rec.cause && typeof rec.cause === "object") {
    const cause = rec.cause as { code?: unknown; name?: unknown };
    if (typeof cause.code === "string" && /^[A-Z0-9_]{2,20}$/i.test(cause.code)) {
      return `pg:${cause.code}`;
    }
  }
  if (typeof rec.name === "string" && /^[A-Za-z0-9_]{1,40}$/.test(rec.name)) {
    return rec.name;
  }
  return "Error";
}

/** Strip query string and fragment from a URL so tokens/PII in query params never persist. */
export function stripUrlQueryAndFragment(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  try {
    const parsed = new URL(trimmed);
    const origin = parsed.origin && parsed.origin !== "null" ? parsed.origin : "";
    return `${origin}${parsed.pathname}`.slice(0, MAX_URL_LENGTH);
  } catch {
    return trimmed.replace(/[?#][\s\S]*$/, "").slice(0, MAX_URL_LENGTH);
  }
}

/** Validate a raw JSON string produced by `audit.js`, strip URL query/fragment, and extract lightweight index metadata. */
export function validateRawAudit(raw: string): ValidateRawAuditResult {
  if (typeof raw !== "string") {
    return { ok: false, error: "Audit payload must be a JSON string." };
  }
  if (raw.length < MIN_AUDIT_LENGTH) {
    return { ok: false, error: `Audit payload is too short (minimum ${MIN_AUDIT_LENGTH} chars).` };
  }
  if (raw.length > MAX_AUDIT_LENGTH) {
    return {
      ok: false,
      error: `Audit payload exceeds maximum size (${raw.length} > ${MAX_AUDIT_LENGTH} chars).`,
    };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, error: "Audit payload is not valid JSON." };
  }

  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    return { ok: false, error: "Audit payload must be a JSON object." };
  }

  const record = parsed as Record<string, unknown>;
  if (typeof record.v !== "string" || !record.v.startsWith("kesai-audit/")) {
    return {
      ok: false,
      error: 'Audit payload must include a `v` string starting with `"kesai-audit/"`.',
    };
  }

  let viewport: string | null = null;
  if (record.vp && typeof record.vp === "object" && !Array.isArray(record.vp)) {
    const vp = record.vp as Record<string, unknown>;
    if (
      typeof vp.w === "number" &&
      Number.isFinite(vp.w) &&
      vp.w > 0 &&
      typeof vp.h === "number" &&
      Number.isFinite(vp.h) &&
      vp.h > 0
    ) {
      viewport = `${Math.round(vp.w)}x${Math.round(vp.h)}`;
    }
  }

  const theme = record.theme === "light" || record.theme === "dark" ? record.theme : null;

  let url: string | null = null;
  let sanitizedRaw = raw;
  if (typeof record.url === "string") {
    const cleaned = stripUrlQueryAndFragment(record.url);
    if (cleaned.length > 0) {
      url = cleaned;
    }
    if (cleaned !== record.url) {
      sanitizedRaw = JSON.stringify({ ...record, url: cleaned });
    }
  }

  return { ok: true, sanitizedRaw, viewport, theme, url };
}

function mergeDefinedObject<T extends object>(
  base: T | undefined,
  patch: T | undefined,
): T | undefined {
  if (!base && !patch) return undefined;
  const merged: Record<string, unknown> = {};
  if (base) {
    for (const [k, v] of Object.entries(base)) {
      if (v !== undefined) merged[k] = structuredClone(v);
    }
  }
  if (patch) {
    for (const [k, v] of Object.entries(patch)) {
      if (v !== undefined) merged[k] = structuredClone(v);
    }
  }
  return Object.keys(merged).length > 0 ? (merged as T) : undefined;
}

function mergeExceptions(
  base: readonly string[] | undefined,
  patch: readonly string[] | undefined,
): string[] | undefined {
  if (base === undefined && patch === undefined) return undefined;

  const entries: { key: string; value: string }[] = [];
  const indexByKey = new Map<string, number>();

  const applyList = (list: readonly string[] | undefined) => {
    if (!list) return;
    for (const raw of list) {
      const value = raw.trim();
      if (!value) continue;
      const checkId = EXCEPTION_ID_RE.exec(value)?.[1];
      const key = checkId ? `id:${checkId.toLowerCase()}` : `raw:${value.toLowerCase()}`;
      const existingIndex = indexByKey.get(key);
      if (existingIndex !== undefined) {
        entries[existingIndex] = { key, value };
      } else {
        indexByKey.set(key, entries.length);
        entries.push({ key, value });
      }
    }
  };

  applyList(base);
  applyList(patch);

  if (entries.length === 0) return undefined;
  const bounded = entries.length > MAX_EXCEPTIONS ? entries.slice(-MAX_EXCEPTIONS) : entries;
  return bounded.map((e) => e.value);
}

/**
 * Pure merge of a `check_design` session patch onto an existing session state.
 * - Scalar and list fields (`pattern`, `mode`, `aggressiveness`, `primaryAction`, `references`,
 *   `states`, `screens`, `decisions`) replace when defined in `patch`, else preserve `base`.
 * - `dials` and `specs` shallow-merge defined keys (nested objects like `specs.shape` or
 *   `specs.character` replace wholesale when present in `patch.specs`).
 * - `exceptions` merge by normalized check-id prefix (`/^\s*([a-z0-9-]+)\s*:/i`), capped at 12.
 */
export function mergeSessionState(
  base: DesignSessionState | null,
  patch: Partial<DesignSessionState>,
): DesignSessionState {
  const out: DesignSessionState = {};

  const pattern = patch.pattern !== undefined ? patch.pattern : base?.pattern;
  if (pattern !== undefined) out.pattern = pattern;

  const mode = patch.mode !== undefined ? patch.mode : base?.mode;
  if (mode !== undefined) out.mode = mode;

  const aggressiveness =
    patch.aggressiveness !== undefined ? patch.aggressiveness : base?.aggressiveness;
  if (aggressiveness !== undefined) out.aggressiveness = aggressiveness;

  const dials = mergeDefinedObject(base?.dials, patch.dials);
  if (dials !== undefined) out.dials = dials;

  const specs = mergeDefinedObject(base?.specs, patch.specs);
  if (specs !== undefined) out.specs = specs;

  const primaryAction =
    patch.primaryAction !== undefined ? patch.primaryAction : base?.primaryAction;
  if (primaryAction !== undefined) {
    out.primaryAction = Array.isArray(primaryAction) ? [...primaryAction] : primaryAction;
  }

  const references = patch.references !== undefined ? patch.references : base?.references;
  if (references !== undefined) out.references = [...references];

  const states = patch.states !== undefined ? patch.states : base?.states;
  if (states !== undefined) out.states = [...states];

  const screens = patch.screens !== undefined ? patch.screens : base?.screens;
  if (screens !== undefined) out.screens = [...screens];

  if (base?.auditedScreens?.length || patch.auditedScreens?.length) {
    const mergedScreens = [
      ...new Set([...(base?.auditedScreens ?? []), ...(patch.auditedScreens ?? [])]),
    ].slice(-24);
    if (mergedScreens.length) out.auditedScreens = mergedScreens;
  }

  const decisions = patch.decisions !== undefined ? patch.decisions : base?.decisions;
  if (decisions !== undefined) out.decisions = [...decisions];

  const exceptions = mergeExceptions(base?.exceptions, patch.exceptions);
  if (exceptions !== undefined) out.exceptions = exceptions;

  const approvedBy = patch.approvedBy !== undefined ? patch.approvedBy : base?.approvedBy;
  if (approvedBy !== undefined) out.approvedBy = approvedBy;

  const landingStyle = patch.landingStyle !== undefined ? patch.landingStyle : base?.landingStyle;
  if (landingStyle !== undefined) out.landingStyle = landingStyle;

  return out;
}

function mintId(prefix: "aud" | "ds"): string {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  let hex = "";
  for (const byte of bytes) {
    hex += byte.toString(16).padStart(2, "0");
  }
  return `${prefix}_${hex}`;
}

function mintUploadTokenRaw(): string {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  let hex = "";
  for (const byte of bytes) {
    hex += byte.toString(16).padStart(2, "0");
  }
  return `kdu_${hex}`;
}

async function hashUploadTokenId(token: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token));
  let hex = "";
  for (const byte of new Uint8Array(digest)) {
    hex += byte.toString(16).padStart(2, "0");
  }
  return `utok_${hex.slice(0, 32)}`;
}

function isUploadTokenRowState(raw: unknown): boolean {
  return Boolean(
    raw &&
      typeof raw === "object" &&
      !Array.isArray(raw) &&
      (raw as Record<string, unknown>)._kind === "upload_token",
  );
}

function normalizePrincipal(principalId: string | undefined): string | null {
  const trimmed = principalId?.trim();
  return trimmed ? trimmed : null;
}

function canAccessRow(rowPrincipalId: string | null, callerPrincipalId: string | null): boolean {
  if (rowPrincipalId === null) return true;
  return callerPrincipalId !== null && rowPrincipalId === callerPrincipalId;
}

function deduplicateIds(ids: readonly string[]): string[] {
  const unique: string[] = [];
  const seen = new Set<string>();
  for (const id of ids) {
    if (!seen.has(id)) {
      seen.add(id);
      unique.push(id);
    }
  }
  return unique;
}

function validateAuditBatch(rawAudits: readonly string[]): {
  raw: string;
  viewport: string | null;
  theme: string | null;
  url: string | null;
}[] {
  if (rawAudits.length === 0) {
    throw new DesignStateError("INVALID_AUDIT", "At least one audit JSON string is required.");
  }
  if (rawAudits.length > MAX_AUDITS_PER_UPLOAD) {
    throw new DesignStateError(
      "TOO_MANY_AUDITS",
      `At most ${MAX_AUDITS_PER_UPLOAD} audits may be uploaded per call (received ${rawAudits.length}).`,
    );
  }
  return rawAudits.map((raw, i) => {
    const res = validateRawAudit(raw);
    if (!res.ok) {
      throw new DesignStateError("INVALID_AUDIT", `Audit #${i + 1}: ${res.error}`);
    }
    return { raw: res.sanitizedRaw, viewport: res.viewport, theme: res.theme, url: res.url };
  });
}

function hydrateSessionState(raw: unknown): DesignSessionState {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  return structuredClone(raw) as DesignSessionState;
}

/** Disabled/unconfigured provider used when no database connection is available. */
export function emptyDesignState(): DesignStateProvider {
  return {
    configured: false,
    async putAudits(): Promise<PutAuditsResult> {
      throw new DesignStateError("UNCONFIGURED", "Design state storage is not configured.");
    },
    async getAudits(ids: readonly string[]): Promise<GetAuditsResult> {
      return { audits: new Map(), missing: deduplicateIds(ids) };
    },
    async getSession(): Promise<DesignSessionState | null> {
      return null;
    },
    async upsertSession(): Promise<UpsertSessionResult> {
      throw new DesignStateError("UNCONFIGURED", "Design state storage is not configured.");
    },
    async mintUploadToken(): Promise<MintUploadTokenResult> {
      throw new DesignStateError("UNCONFIGURED", "Design state storage is not configured.");
    },
    async verifyUploadToken(): Promise<VerifiedUploadToken | null> {
      return null;
    },
  };
}

interface MemoryAuditEntry {
  payload: string;
  principalId: string | null;
  viewport: string | null;
  theme: string | null;
  url: string | null;
  expiresAtMs: number;
}

interface MemorySessionEntry {
  state: Record<string, unknown>;
  principalId: string | null;
  expiresAtMs: number;
}

/** In-memory design state store with TTL and principal isolation (for tests and local dev). */
export function createMemoryDesignState(
  opts: { ttlMs?: number; uploadTokenTtlMs?: number; now?: () => number } = {},
): DesignStateProvider {
  const ttlMs = opts.ttlMs ?? DESIGN_STATE_TTL_MS;
  const uploadTokenTtlMs = opts.uploadTokenTtlMs ?? UPLOAD_TOKEN_TTL_MS;
  const now = opts.now ?? Date.now;
  const auditsStore = new Map<string, MemoryAuditEntry>();
  const sessionsStore = new Map<string, MemorySessionEntry>();

  const sweepExpired = (nowMs: number) => {
    for (const [id, entry] of auditsStore) {
      if (entry.expiresAtMs <= nowMs) auditsStore.delete(id);
    }
    for (const [id, entry] of sessionsStore) {
      if (entry.expiresAtMs <= nowMs) sessionsStore.delete(id);
    }
  };

  return {
    configured: true,

    async putAudits(rawAudits: readonly string[], principalId?: string): Promise<PutAuditsResult> {
      const validated = validateAuditBatch(rawAudits);
      const owner = normalizePrincipal(principalId);
      const nowMs = now();
      sweepExpired(nowMs);
      const expiresAtMs = nowMs + ttlMs;
      const audits: StoredAuditMeta[] = [];

      for (const item of validated) {
        const id = mintId("aud");
        auditsStore.set(id, {
          payload: item.raw,
          principalId: owner,
          viewport: item.viewport,
          theme: item.theme,
          url: item.url,
          expiresAtMs,
        });
        audits.push({ id, viewport: item.viewport, theme: item.theme, url: item.url });
      }

      return {
        auditIds: audits.map((a) => a.id),
        audits,
        expiresAt: new Date(expiresAtMs).toISOString(),
      };
    },

    async getAudits(ids: readonly string[], principalId?: string): Promise<GetAuditsResult> {
      const uniqueIds = deduplicateIds(ids);
      if (uniqueIds.length === 0) return { audits: new Map(), missing: [] };

      const owner = normalizePrincipal(principalId);
      const nowMs = now();
      const audits = new Map<string, string>();
      const missing: string[] = [];

      for (const id of uniqueIds) {
        if (!AUDIT_ID_RE.test(id)) {
          missing.push(id);
          continue;
        }
        const entry = auditsStore.get(id);
        if (!entry) {
          missing.push(id);
          continue;
        }
        if (entry.expiresAtMs <= nowMs) {
          auditsStore.delete(id);
          missing.push(id);
          continue;
        }
        if (!canAccessRow(entry.principalId, owner)) {
          missing.push(id);
          continue;
        }
        audits.set(id, entry.payload);
      }

      return { audits, missing };
    },

    async getSession(id: string, principalId?: string): Promise<DesignSessionState | null> {
      if (!SESSION_ID_RE.test(id)) return null;
      const owner = normalizePrincipal(principalId);
      const nowMs = now();
      const entry = sessionsStore.get(id);
      if (!entry) return null;
      if (entry.expiresAtMs <= nowMs) {
        sessionsStore.delete(id);
        return null;
      }
      if (!canAccessRow(entry.principalId, owner)) return null;
      return hydrateSessionState(entry.state);
    },

    async upsertSession(
      id: string | undefined,
      patch: Partial<DesignSessionState>,
      principalId?: string,
    ): Promise<UpsertSessionResult> {
      const owner = normalizePrincipal(principalId);
      const nowMs = now();
      sweepExpired(nowMs);
      const expiresAtMs = nowMs + ttlMs;
      const expiresAt = new Date(expiresAtMs).toISOString();
      const requestedId = id?.trim() || undefined;

      if (requestedId) {
        const existing = SESSION_ID_RE.test(requestedId)
          ? sessionsStore.get(requestedId)
          : undefined;
        if (existing && existing.expiresAtMs > nowMs && canAccessRow(existing.principalId, owner)) {
          const state = mergeSessionState(hydrateSessionState(existing.state), patch);
          sessionsStore.set(requestedId, {
            state: structuredClone(state) as Record<string, unknown>,
            principalId: existing.principalId ?? owner,
            expiresAtMs,
          });
          return { sessionId: requestedId, state, expiresAt };
        }
        // Unknown, expired, or owned by another principal: mint a fresh session without touching existing rows.
        const freshId = mintId("ds");
        const state = mergeSessionState(null, patch);
        sessionsStore.set(freshId, {
          state: structuredClone(state) as Record<string, unknown>,
          principalId: owner,
          expiresAtMs,
        });
        return { sessionId: freshId, state, expiresAt, sessionReset: true };
      }

      const freshId = mintId("ds");
      const state = mergeSessionState(null, patch);
      sessionsStore.set(freshId, {
        state: structuredClone(state) as Record<string, unknown>,
        principalId: owner,
        expiresAtMs,
      });
      return { sessionId: freshId, state, expiresAt };
    },

    async mintUploadToken(principalId?: string): Promise<MintUploadTokenResult> {
      const owner = normalizePrincipal(principalId);
      const nowMs = now();
      sweepExpired(nowMs);
      const token = mintUploadTokenRaw();
      const id = await hashUploadTokenId(token);
      const expiresAtMs = nowMs + uploadTokenTtlMs;
      sessionsStore.set(id, {
        state: { _kind: "upload_token" },
        principalId: owner,
        expiresAtMs,
      });
      return { token, expiresAt: new Date(expiresAtMs).toISOString() };
    },

    async verifyUploadToken(token: string): Promise<VerifiedUploadToken | null> {
      if (!isUploadToken(token)) return null;
      const id = await hashUploadTokenId(token);
      const nowMs = now();
      const entry = sessionsStore.get(id);
      if (!entry) return null;
      if (entry.expiresAtMs <= nowMs) {
        sessionsStore.delete(id);
        return null;
      }
      if (!isUploadTokenRowState(entry.state)) return null;
      return {
        principalId: entry.principalId,
        expiresAt: new Date(entry.expiresAtMs).toISOString(),
      };
    },
  };
}

function ownerCondition(
  column: typeof mcpDesignAudits.principalId | typeof mcpDesignSessions.principalId,
  owner: string | null,
) {
  return owner !== null ? or(isNull(column), eq(column, owner)) : isNull(column);
}

/** Postgres-backed design state provider via Drizzle + Hyperdrive-safe `expires_at > now()` reads. */
export function createDbDesignState(
  env: Env,
  opts: {
    ttlMs?: number;
    uploadTokenTtlMs?: number;
    now?: () => number;
    cleanupChance?: number;
  } = {},
): DesignStateProvider {
  const conn = connectionString(env);
  if (!conn) return emptyDesignState();

  const ttlMs = opts.ttlMs ?? DESIGN_STATE_TTL_MS;
  const uploadTokenTtlMs = opts.uploadTokenTtlMs ?? UPLOAD_TOKEN_TTL_MS;
  const now = opts.now ?? Date.now;
  const cleanupChance = opts.cleanupChance ?? 0.05;

  return {
    configured: true,

    async putAudits(rawAudits: readonly string[], principalId?: string): Promise<PutAuditsResult> {
      const validated = validateAuditBatch(rawAudits);
      const owner = normalizePrincipal(principalId);
      const expiresAt = new Date(now() + ttlMs);
      const audits: StoredAuditMeta[] = [];

      const rows = validated.map((item) => {
        const id = mintId("aud");
        audits.push({ id, viewport: item.viewport, theme: item.theme, url: item.url });
        return {
          id,
          principalId: owner,
          payload: item.raw,
          viewport: item.viewport,
          theme: item.theme,
          url: item.url,
          expiresAt,
        };
      });

      await withDbClient(
        conn,
        async (db) => {
          await db.insert(mcpDesignAudits).values(rows);
          if (Math.random() < cleanupChance) {
            try {
              await db.delete(mcpDesignAudits).where(lt(mcpDesignAudits.expiresAt, sql`now()`));
            } catch {
              // Best-effort TTL cleanup must never fail an upload.
            }
          }
        },
        { max: 1 },
      );

      return {
        auditIds: audits.map((a) => a.id),
        audits,
        expiresAt: expiresAt.toISOString(),
      };
    },

    async getAudits(ids: readonly string[], principalId?: string): Promise<GetAuditsResult> {
      const uniqueIds = deduplicateIds(ids);
      if (uniqueIds.length === 0) return { audits: new Map(), missing: [] };

      const validIds = uniqueIds.filter((id) => AUDIT_ID_RE.test(id));
      if (validIds.length === 0) {
        return { audits: new Map(), missing: uniqueIds };
      }

      const owner = normalizePrincipal(principalId);
      const rows = await withDbClient(
        conn,
        async (db) =>
          db
            .select({ id: mcpDesignAudits.id, payload: mcpDesignAudits.payload })
            .from(mcpDesignAudits)
            .where(
              and(
                inArray(mcpDesignAudits.id, validIds),
                // Volatile `now()` prevents Cloudflare Hyperdrive from caching this SELECT.
                gt(mcpDesignAudits.expiresAt, sql`now()`),
                ownerCondition(mcpDesignAudits.principalId, owner),
              ),
            ),
        { max: 1 },
      );

      const byId = new Map(rows.map((r) => [r.id, r.payload]));
      const audits = new Map<string, string>();
      const missing: string[] = [];
      for (const id of uniqueIds) {
        const payload = byId.get(id);
        if (payload !== undefined) {
          audits.set(id, payload);
        } else {
          missing.push(id);
        }
      }
      return { audits, missing };
    },

    async getSession(id: string, principalId?: string): Promise<DesignSessionState | null> {
      if (!SESSION_ID_RE.test(id)) return null;
      const owner = normalizePrincipal(principalId);
      const rows = await withDbClient(
        conn,
        async (db) =>
          db
            .select({ state: mcpDesignSessions.state })
            .from(mcpDesignSessions)
            .where(
              and(
                eq(mcpDesignSessions.id, id),
                // Volatile `now()` prevents Cloudflare Hyperdrive from caching this SELECT.
                gt(mcpDesignSessions.expiresAt, sql`now()`),
                ownerCondition(mcpDesignSessions.principalId, owner),
              ),
            )
            .limit(1),
        { max: 1 },
      );
      const row = rows[0];
      return row ? hydrateSessionState(row.state) : null;
    },

    async upsertSession(
      id: string | undefined,
      patch: Partial<DesignSessionState>,
      principalId?: string,
    ): Promise<UpsertSessionResult> {
      const owner = normalizePrincipal(principalId);
      const nowDate = new Date(now());
      const expiresAt = new Date(nowDate.getTime() + ttlMs);
      const requestedId = id?.trim() || undefined;

      return withDbClient(
        conn,
        async (db) => {
          const result: UpsertSessionResult = await db.transaction(async (tx) => {
            if (requestedId && SESSION_ID_RE.test(requestedId)) {
              const existingRows = await tx
                .select({
                  principalId: mcpDesignSessions.principalId,
                  state: mcpDesignSessions.state,
                })
                .from(mcpDesignSessions)
                .where(
                  and(
                    eq(mcpDesignSessions.id, requestedId),
                    // Volatile `now()` prevents Cloudflare Hyperdrive from caching this SELECT.
                    gt(mcpDesignSessions.expiresAt, sql`now()`),
                    ownerCondition(mcpDesignSessions.principalId, owner),
                  ),
                )
                .for("update")
                .limit(1);

              const existing = existingRows[0];
              if (existing) {
                const merged = mergeSessionState(hydrateSessionState(existing.state), patch);
                await tx
                  .update(mcpDesignSessions)
                  .set({
                    state: merged as Record<string, unknown>,
                    principalId: existing.principalId ?? owner,
                    updatedAt: nowDate,
                    expiresAt,
                  })
                  .where(eq(mcpDesignSessions.id, requestedId));

                return {
                  sessionId: requestedId,
                  state: merged,
                  expiresAt: expiresAt.toISOString(),
                };
              }

              // Unknown, expired, or owned by another principal: mint a fresh session without touching existing rows.
              const freshId = mintId("ds");
              const freshState = mergeSessionState(null, patch);
              await tx.insert(mcpDesignSessions).values({
                id: freshId,
                principalId: owner,
                state: freshState as Record<string, unknown>,
                createdAt: nowDate,
                updatedAt: nowDate,
                expiresAt,
              });
              return {
                sessionId: freshId,
                state: freshState,
                expiresAt: expiresAt.toISOString(),
                sessionReset: true,
              };
            }

            const freshId = mintId("ds");
            const freshState = mergeSessionState(null, patch);
            await tx.insert(mcpDesignSessions).values({
              id: freshId,
              principalId: owner,
              state: freshState as Record<string, unknown>,
              createdAt: nowDate,
              updatedAt: nowDate,
              expiresAt,
            });
            return {
              sessionId: freshId,
              state: freshState,
              expiresAt: expiresAt.toISOString(),
              ...(requestedId ? { sessionReset: true } : {}),
            };
          });

          if (Math.random() < cleanupChance) {
            try {
              await db.delete(mcpDesignSessions).where(lt(mcpDesignSessions.expiresAt, sql`now()`));
            } catch {
              // Best-effort TTL cleanup must never fail a session upsert.
            }
          }

          return result;
        },
        { max: 1 },
      );
    },

    async mintUploadToken(principalId?: string): Promise<MintUploadTokenResult> {
      const owner = normalizePrincipal(principalId);
      const nowDate = new Date(now());
      const expiresAt = new Date(nowDate.getTime() + uploadTokenTtlMs);
      const token = mintUploadTokenRaw();
      const id = await hashUploadTokenId(token);

      await withDbClient(
        conn,
        async (db) => {
          await db.insert(mcpDesignSessions).values({
            id,
            principalId: owner,
            state: { _kind: "upload_token" },
            createdAt: nowDate,
            updatedAt: nowDate,
            expiresAt,
          });
          if (Math.random() < cleanupChance) {
            try {
              await db.delete(mcpDesignSessions).where(lt(mcpDesignSessions.expiresAt, sql`now()`));
            } catch {
              // Best-effort TTL cleanup must never fail token minting.
            }
          }
        },
        { max: 1 },
      );

      return { token, expiresAt: expiresAt.toISOString() };
    },

    async verifyUploadToken(token: string): Promise<VerifiedUploadToken | null> {
      if (!isUploadToken(token)) return null;
      const id = await hashUploadTokenId(token);
      const rows = await withDbClient(
        conn,
        async (db) =>
          db
            .select({
              principalId: mcpDesignSessions.principalId,
              state: mcpDesignSessions.state,
              expiresAt: mcpDesignSessions.expiresAt,
            })
            .from(mcpDesignSessions)
            .where(
              and(
                eq(mcpDesignSessions.id, id),
                // Volatile `now()` prevents Cloudflare Hyperdrive from caching this SELECT.
                gt(mcpDesignSessions.expiresAt, sql`now()`),
              ),
            )
            .limit(1),
        { max: 1 },
      );
      const row = rows[0];
      if (!row || !isUploadTokenRowState(row.state)) return null;
      return {
        principalId: row.principalId,
        expiresAt: row.expiresAt.toISOString(),
      };
    },
  };
}
