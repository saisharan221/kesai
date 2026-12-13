import { describe, expect, it } from "bun:test";
import { grantAdmin, parseAdminAllowlist, pickAdminEmail } from "./admin.server.ts";
import { collapseRuns, delta, fillSeries, mergeClients, normalizeClient } from "./ops.ts";

describe("admin allowlist", () => {
  it("denies everyone when ADMIN_EMAILS is unset or blank", () => {
    expect(parseAdminAllowlist(undefined).size).toBe(0);
    expect(parseAdminAllowlist("  ,  ").size).toBe(0);
    expect(pickAdminEmail({ verifiedEmails: ["a@kesai.dev"] }, parseAdminAllowlist(""))).toBeNull();
  });

  it("matches verified emails case-insensitively across separators", () => {
    const allow = parseAdminAllowlist("Sai@Kesai.dev; ops@kesai.dev\nnot-an-email");
    expect([...allow]).toEqual(["sai@kesai.dev", "ops@kesai.dev"]);
    expect(pickAdminEmail({ verifiedEmails: ["other@x.dev", "SAI@kesai.dev"] }, allow)).toBe(
      "sai@kesai.dev",
    );
    expect(pickAdminEmail({ verifiedEmails: [] }, allow)).toBeNull();
  });

  it("accepts a Clerk publicMetadata admin role, but only with a verified email", () => {
    const none = parseAdminAllowlist(undefined);
    expect(pickAdminEmail({ verifiedEmails: ["a@x.dev"], role: "admin" }, none)).toBe("a@x.dev");
    expect(pickAdminEmail({ verifiedEmails: [], role: "admin" }, none)).toBeNull();
    expect(pickAdminEmail({ verifiedEmails: ["a@x.dev"], role: "Admin" }, none)).toBeNull();
  });

  it("needs two-step login, or a password-free Google account, on top of the allowlist", () => {
    const allow = parseAdminAllowlist("sai@kesai.dev");
    const listed = { verifiedEmails: ["sai@kesai.dev"] };
    const google = { provider: "oauth_google", email: "Sai@kesai.dev", verified: true };
    const factors = { twoFactorEnabled: false, passwordEnabled: false, externalAccounts: [google] };

    expect(grantAdmin(listed, factors, allow)).toEqual({ email: "sai@kesai.dev" });
    expect(
      grantAdmin(listed, { ...factors, twoFactorEnabled: true, passwordEnabled: true }, allow),
    ).toEqual({ email: "sai@kesai.dev" });
    expect(grantAdmin(listed, { ...factors, passwordEnabled: true }, allow).email).toBeNull();
    expect(grantAdmin(listed, { ...factors, externalAccounts: [] }, allow).email).toBeNull();
    expect(
      grantAdmin(listed, { ...factors, externalAccounts: [{ ...google, verified: false }] }, allow)
        .email,
    ).toBeNull();
    expect(
      grantAdmin(
        listed,
        { ...factors, externalAccounts: [{ ...google, email: "x@gmail.com" }] },
        allow,
      ).email,
    ).toBeNull();
    const github = { provider: "oauth_github", email: "sai@kesai.dev", verified: true };
    expect(
      grantAdmin(listed, { ...factors, externalAccounts: [google, github] }, allow).email,
    ).toBeNull();
    expect(grantAdmin({ verifiedEmails: ["x@y.dev"] }, factors, allow)).toEqual({
      email: null,
      reason: null,
    });
  });
});

describe("ops report helpers", () => {
  it("folds raw MCP client names into one label each", () => {
    expect(normalizeClient("claude-code")).toBe("Claude Code");
    expect(normalizeClient("claude-code/2.1.331 (claude-vscode, agent-sdk/0.3.331)")).toBe(
      "Claude Code",
    );
    expect(normalizeClient("antigravity-client (via mcp-remote 0.18.1)")).toBe("Antigravity");
    expect(normalizeClient("Anthropic/ClaudeAI")).toBe("Claude.ai");
    expect(normalizeClient("kiro")).toBe("Kiro");
    expect(normalizeClient("opencode")).toBe("OpenCode");
    expect(normalizeClient("codex-mcp-client")).toBe("Codex");
    expect(normalizeClient("kesai-devbox-bridge/1.0 (devbox)")).toBe("Kesai internal");
    expect(normalizeClient(null)).toBe("Unknown");
  });

  it("merges rows that normalize to the same client", () => {
    const rows = mergeClients([
      { raw: "antigravity", calls: 5, users: 1, errors: 0 },
      { raw: "claude-code", calls: 3, users: 2, errors: 1 },
      { raw: "antigravity-client (via mcp-remote 0.18.1)", calls: 29, users: 4, errors: 2 },
    ]);
    expect(rows).toEqual([
      { client: "Antigravity", calls: 34, users: 5, errors: 2 },
      { client: "Claude Code", calls: 3, users: 2, errors: 1 },
    ]);
  });

  it("fills quiet buckets with zeros so the chart keeps its time axis", () => {
    const hour = 3_600_000;
    const end = 10 * hour + 1234;
    const series = fillSeries([{ t: 9 * hour, calls: 4, errors: 1 }], hour, end, 3);
    expect(series).toEqual([
      { t: 8 * hour, calls: 0, errors: 0 },
      { t: 9 * hour, calls: 4, errors: 1 },
      { t: 10 * hour, calls: 0, errors: 0 },
    ]);
  });

  it("reports change only when a previous period exists", () => {
    expect(delta(10, 0)).toBeNull();
    expect(delta(15, 10)).toBe(50);
  });

  it("collapses repeated identical errors into one row with a count", () => {
    const base = {
      event: "mcp_auth_failed",
      tool: null,
      client: "Antigravity",
      kind: "invalid_token",
      message: "upload_token invalid_or_expired",
    };
    const rows = collapseRuns([
      { ...base, at: "2026-12-11T12:03:00Z" },
      { ...base, at: "2026-12-11T12:02:00Z" },
      { ...base, at: "2026-12-11T12:01:00Z", kind: "validation", tool: "check_design" },
      { ...base, at: "2026-12-11T12:00:00Z" },
    ]);
    expect(rows.map((r) => [r.at, r.repeats])).toEqual([
      ["2026-12-11T12:03:00Z", 3],
      ["2026-12-11T12:01:00Z", 1],
    ]);
  });
});
