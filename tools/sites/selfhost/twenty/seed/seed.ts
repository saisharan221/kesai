/**
 * Seed the local Twenty instance with fictional data (idempotent: safe to run again).
 *
 *   bun run selfhost/twenty/seed/seed.ts          (from tools/sites; up.sh runs it)
 *
 * 1. The capture account: a fictional user (example.com, RFC 2606) with a random password kept in
 *    selfhost/twenty/.state/account.json (gitignored). Signs up on first run, signs in after.
 * 2. Workspace activation and onboarding, the way the app does it, through its GraphQL API.
 * 3. An API key for the REST API, then companies, people, opportunities, notes, tasks and two
 *    custom views, each looked up by name before it is created.
 */
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { type APIRequestContext, request } from "playwright";
import { assertLoopback } from "../../../src/selfhost.ts";
import { COMPANIES, NOTES, OPPORTUNITIES, PEOPLE, TASKS } from "./data.ts";

const HERE = path.resolve(import.meta.dir, "..");
const STATE_DIR = path.join(HERE, ".state");
const ACCOUNT_FILE = path.join(STATE_DIR, "account.json");

function envPort(): string {
  const env = path.join(HERE, ".env");
  const line = fs.existsSync(env)
    ? fs
        .readFileSync(env, "utf8")
        .split("\n")
        .find((l) => l.startsWith("TWENTY_PORT="))
    : undefined;
  return process.env.TWENTY_PORT ?? line?.split("=")[1] ?? "3020";
}

export const ORIGIN = `http://localhost:${envPort()}`;

export interface Account {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  workspace: string;
  apiKey?: string;
}

export function account(): Account {
  if (fs.existsSync(ACCOUNT_FILE)) return JSON.parse(fs.readFileSync(ACCOUNT_FILE, "utf8"));
  const fresh: Account = {
    email: "avery.quinn@example.com",
    password: `Kesai-${crypto.randomBytes(12).toString("base64url")}`,
    firstName: "Avery",
    lastName: "Quinn",
    workspace: "Northstar Demo",
  };
  saveAccount(fresh);
  return fresh;
}

function saveAccount(a: Account): void {
  fs.mkdirSync(STATE_DIR, { recursive: true });
  fs.writeFileSync(ACCOUNT_FILE, `${JSON.stringify(a, null, 2)}\n`, { mode: 0o600 });
}

// ---------------------------------------------------------------------------------------------

/** The workspace access token once signed in; used by every later call. */
const session: { token?: string } = {};

async function gql<T>(
  api: APIRequestContext,
  endpoint: "/metadata" | "/graphql",
  query: string,
  variables: Record<string, unknown> = {},
  token?: string,
): Promise<T> {
  const bearer = token ?? session.token;
  const res = await api.post(endpoint, {
    data: { query, variables },
    headers: bearer ? { authorization: `Bearer ${bearer}` } : {},
  });
  const body = (await res.json()) as { data?: T; errors?: { message: string }[] };
  if (body.errors?.length) {
    throw new Error(`${endpoint}: ${body.errors.map((e) => e.message).join("; ")}`);
  }
  return body.data as T;
}

const WS_FRAGMENT = `availableWorkspacesForSignIn { id displayName loginToken } availableWorkspacesForSignUp { id displayName loginToken }`;

interface AvailableWorkspaces {
  availableWorkspacesForSignIn: { id: string; loginToken: string | null }[];
  availableWorkspacesForSignUp: { id: string; loginToken: string | null }[];
}

const TOKENS = `tokens { accessOrWorkspaceAgnosticToken { token } }`;

/** Sign in (or up) and return a workspace access token for the seeded account. */
async function authenticate(api: APIRequestContext, a: Account): Promise<string> {
  type Res = {
    availableWorkspaces: AvailableWorkspaces;
    tokens: { accessOrWorkspaceAgnosticToken: { token: string } };
  };
  let r: Res;
  try {
    r = (
      await gql<{ signIn: Res }>(
        api,
        "/metadata",
        `mutation($email: String!, $password: String!) { signIn(email: $email, password: $password) { availableWorkspaces { ${WS_FRAGMENT} } ${TOKENS} } }`,
        { email: a.email, password: a.password },
      )
    ).signIn;
  } catch (error) {
    console.log(`[seed] sign-in failed (${(error as Error).message}); signing up ${a.email}`);
    r = (
      await gql<{ signUp: Res }>(
        api,
        "/metadata",
        `mutation($email: String!, $password: String!) { signUp(email: $email, password: $password) { availableWorkspaces { ${WS_FRAGMENT} } ${TOKENS} } }`,
        { email: a.email, password: a.password },
      )
    ).signUp;
  }
  let loginToken = r.availableWorkspaces.availableWorkspacesForSignIn[0]?.loginToken;
  if (!loginToken) {
    console.log("[seed] no workspace yet; creating one");
    const created = await gql<{ signUpInNewWorkspace: { loginToken: { token: string } } }>(
      api,
      "/metadata",
      `mutation($input: SignUpInNewWorkspaceInput) { signUpInNewWorkspace(input: $input) { loginToken { token } workspace { id } } }`,
      { input: { displayName: a.workspace } },
      r.tokens.accessOrWorkspaceAgnosticToken.token,
    );
    loginToken = created.signUpInNewWorkspace.loginToken.token;
  }
  const t = await gql<{
    getAuthTokensFromLoginToken: { tokens: { accessOrWorkspaceAgnosticToken: { token: string } } };
  }>(
    api,
    "/metadata",
    `mutation($loginToken: String!, $origin: String!) { getAuthTokensFromLoginToken(loginToken: $loginToken, origin: $origin) { ${TOKENS} } }`,
    { loginToken, origin: ORIGIN },
  );
  return t.getAuthTokensFromLoginToken.tokens.accessOrWorkspaceAgnosticToken.token;
}

interface CurrentUser {
  currentUser: {
    onboardingStatus: string;
    currentWorkspace: { id: string; activationStatus: string; displayName: string | null };
    workspaceMember: { id: string } | null;
  };
}

async function onboard(api: APIRequestContext, a: Account): Promise<void> {
  const me = () =>
    gql<CurrentUser>(
      api,
      "/metadata",
      `{ currentUser { onboardingStatus currentWorkspace { id activationStatus displayName } workspaceMember { id } } }`,
    );
  for (let i = 0; i < 6; i++) {
    const { currentUser: u } = await me();
    console.log(
      `[seed] onboarding: ${u.onboardingStatus} (workspace ${u.currentWorkspace.activationStatus})`,
    );
    switch (u.onboardingStatus) {
      case "COMPLETED":
        return;
      case "WORKSPACE_ACTIVATION":
        await gql(
          api,
          "/metadata",
          `mutation($input: ActivateWorkspaceInput!) { activateWorkspace(data: $input) { id } }`,
          {
            input: { displayName: a.workspace },
          },
        );
        break;
      case "PROFILE_CREATION": {
        const id = u.workspaceMember?.id;
        if (!id) throw new Error("no workspace member to name");
        // What the app's Create Profile page sends (pages/onboarding/CreateProfile.tsx).
        await gql(
          api,
          "/metadata",
          `mutation($input: UpdateWorkspaceMemberSettingsInput!) { updateWorkspaceMemberSettings(input: $input) }`,
          {
            input: {
              workspaceMemberId: id,
              update: {
                name: { firstName: a.firstName, lastName: a.lastName },
                jobTitle: "Account Executive",
                colorScheme: "System",
              },
            },
          },
        );
        break;
      }
      case "SYNC_EMAIL":
        await gql(
          api,
          "/metadata",
          `mutation { skipSyncEmailOnboardingStep(isAutoSkipped: false) { success } }`,
        );
        break;
      case "INVITE_TEAM":
        // The app's "Skip" sends an empty invitation list (useInviteTeam → handleSkip).
        await gql(api, "/metadata", `mutation { sendInvitations(emails: []) { success } }`);
        break;
      default:
        throw new Error(`unexpected onboarding status ${u.onboardingStatus}`);
    }
  }
  throw new Error("onboarding did not complete");
}

async function apiKey(api: APIRequestContext, a: Account): Promise<string> {
  if (a.apiKey) {
    const ok = await api.get("/rest/companies?limit=1", {
      headers: { authorization: `Bearer ${a.apiKey}` },
    });
    if (ok.ok()) return a.apiKey;
  }
  const { getRoles } = await gql<{ getRoles: { id: string; label: string }[] }>(
    api,
    "/metadata",
    `{ getRoles { id label } }`,
  );
  const admin = getRoles.find((r) => /admin/i.test(r.label)) ?? getRoles[0];
  if (!admin) throw new Error("no role for the API key");
  const expiresAt = new Date(Date.now() + 365 * 864e5).toISOString();
  const { createApiKey } = await gql<{ createApiKey: { id: string } }>(
    api,
    "/metadata",
    `mutation($input: CreateApiKeyInput!) { createApiKey(input: $input) { id } }`,
    { input: { name: "Kesai seed", expiresAt, roleId: admin.id } },
  );
  const { generateApiKeyToken } = await gql<{ generateApiKeyToken: { token: string } }>(
    api,
    "/metadata",
    `mutation($apiKeyId: UUID!, $expiresAt: String!) { generateApiKeyToken(apiKeyId: $apiKeyId, expiresAt: $expiresAt) { token } }`,
    { apiKeyId: createApiKey.id, expiresAt },
  );
  a.apiKey = generateApiKeyToken.token;
  saveAccount(a);
  return a.apiKey;
}

// ---------------------------------------------------------------------------------------------
// REST upserts, keyed by a unique-enough field.

class Rest {
  constructor(
    private api: APIRequestContext,
    private token: string,
  ) {}

  /** The REST API allows 100 requests a minute per key; wait it out instead of failing. */
  private async send(method: "get" | "post" | "delete", url: string, data?: unknown) {
    for (let attempt = 0; ; attempt++) {
      const res = await this.api[method](url, {
        headers: this.headers(),
        ...(data ? { data } : {}),
      });
      if (res.status() !== 429 || attempt > 30) return res;
      const body = (await res.json().catch(() => ({}))) as { retryAfterSeconds?: number };
      await new Promise((r) =>
        setTimeout(r, Math.max(1, body.retryAfterSeconds ?? 2) * 1000 + 250),
      );
    }
  }

  private headers() {
    return { authorization: `Bearer ${this.token}`, "content-type": "application/json" };
  }

  async find(plural: string, filter: string): Promise<{ id: string } | undefined> {
    const res = await this.send(
      "get",
      `/rest/${plural}?filter=${encodeURIComponent(filter)}&limit=1`,
    );
    if (!res.ok()) throw new Error(`GET ${plural}: ${res.status()} ${await res.text()}`);
    const body = (await res.json()) as { data: Record<string, { id: string }[]> };
    return body.data[plural]?.[0];
  }

  async create(plural: string, data: Record<string, unknown>): Promise<string> {
    const res = await this.send("post", `/rest/${plural}`, data);
    if (!res.ok()) throw new Error(`POST ${plural}: ${res.status()} ${await res.text()}`);
    const body = (await res.json()) as { data: Record<string, { id: string }> };
    const created = Object.values(body.data)[0];
    if (!created) throw new Error(`POST ${plural}: no id`);
    return created.id;
  }

  /** Ids of records Twenty created itself (createdBy.source SYSTEM): its sample data. */
  async systemRecords(plural: string): Promise<{ id: string; label: string }[]> {
    const res = await this.send("get", `/rest/${plural}?limit=200`);
    if (!res.ok()) throw new Error(`GET ${plural}: ${res.status()} ${await res.text()}`);
    const body = (await res.json()) as { data: Record<string, Record<string, unknown>[]> };
    return (body.data[plural] ?? [])
      .filter((r) => (r.createdBy as { source?: string } | undefined)?.source === "SYSTEM")
      .map((r) => ({ id: String(r.id), label: JSON.stringify(r.name ?? r.title ?? r.id) }));
  }

  async destroy(plural: string, id: string): Promise<void> {
    const res = await this.send("delete", `/rest/${plural}/${id}`);
    if (!res.ok()) throw new Error(`DELETE ${plural}/${id}: ${res.status()} ${await res.text()}`);
  }

  async upsert(
    plural: string,
    filter: string,
    data: Record<string, unknown>,
  ): Promise<{ id: string; created: boolean }> {
    const found = await this.find(plural, filter);
    if (found) return { id: found.id, created: false };
    return { id: await this.create(plural, data), created: true };
  }
}

const q = (s: string) => `"${s.replace(/[\\"]/g, "\\$&")}"`;
const day = (offset: number) => new Date(Date.UTC(2026, 11, 7) + offset * 864e5).toISOString();

/** Attach a note or task to its records, skipping links that already exist. */
async function linkTargets(
  rest: Rest,
  plural: "noteTargets" | "taskTargets",
  key: "noteId" | "taskId",
  id: string,
  targets: Record<string, string | undefined>[],
): Promise<void> {
  for (const t of targets) {
    const [field, value] = Object.entries(t)[0] ?? [];
    if (!field || !value) continue;
    await rest.upsert(plural, `and(${key}[eq]:${q(id)},${field}[eq]:${q(value)})`, {
      [key]: id,
      [field]: value,
    });
  }
}

/**
 * New workspaces come with Twenty's sample records, which name real companies and real people.
 * Nothing real belongs in a capture, so they are removed (opportunities first: they point at the
 * companies and people).
 */
async function purgeSampleData(rest: Rest): Promise<void> {
  let removed = 0;
  for (const plural of ["opportunities", "people", "companies", "notes", "tasks"]) {
    for (const r of await rest.systemRecords(plural)) {
      await rest.destroy(plural, r.id);
      removed++;
    }
  }
  console.log(`[seed] sample data: ${removed} Twenty sample records removed`);
}

async function seedRecords(rest: Rest): Promise<void> {
  const companyIds = new Map<string, string>();
  const personIds = new Map<string, string>();
  const oppIds = new Map<string, string>();
  let created = 0;
  const count = <T extends { created: boolean }>(r: T): T => {
    if (r.created) created++;
    return r;
  };

  for (const c of COMPANIES) {
    const r = count(
      await rest.upsert("companies", `name[eq]:${q(c.name)}`, {
        name: c.name,
        domainName: { primaryLinkUrl: `https://${c.domain}` },
        address: { addressCity: c.city },
        annualRevenue: { amountMicros: c.annualRevenue * 1_000_000, currencyCode: "EUR" },
      }),
    );
    companyIds.set(c.key, r.id);
  }
  for (const p of PEOPLE) {
    const company = COMPANIES.find((c) => c.key === p.company);
    const email = `${p.first.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase()}.${p.last.toLowerCase().replace(/[^a-z]/g, "")}@${company?.domain}`;
    const r = count(
      await rest.upsert("people", `emails.primaryEmail[eq]:${q(email)}`, {
        name: { firstName: p.first, lastName: p.last },
        emails: { primaryEmail: email },
        jobTitle: p.jobTitle,
        companyId: companyIds.get(p.company),
      }),
    );
    personIds.set(p.key, r.id);
  }
  for (const o of OPPORTUNITIES) {
    const r = count(
      await rest.upsert("opportunities", `name[eq]:${q(o.name)}`, {
        name: o.name,
        amount: { amountMicros: o.amount * 1_000_000, currencyCode: "EUR" },
        stage: o.stage,
        closeDate: day(o.closeInDays),
        companyId: companyIds.get(o.company),
        pointOfContactId: personIds.get(o.contact),
      }),
    );
    oppIds.set(o.key, r.id);
  }
  const targets = (on: { companies?: string[]; people?: string[]; opportunities?: string[] }) => [
    ...(on.companies ?? []).map((k) => ({ targetCompanyId: companyIds.get(k) })),
    ...(on.people ?? []).map((k) => ({ targetPersonId: personIds.get(k) })),
    ...(on.opportunities ?? []).map((k) => ({ targetOpportunityId: oppIds.get(k) })),
  ];
  for (const n of NOTES) {
    const r = count(
      await rest.upsert("notes", `title[eq]:${q(n.title)}`, {
        title: n.title,
        bodyV2: { markdown: n.body },
      }),
    );
    await linkTargets(rest, "noteTargets", "noteId", r.id, targets(n.on));
  }
  for (const t of TASKS) {
    const r = count(
      await rest.upsert("tasks", `title[eq]:${q(t.title)}`, {
        title: t.title,
        bodyV2: { markdown: t.body },
        status: t.status,
        dueAt: day(t.dueInDays),
      }),
    );
    await linkTargets(rest, "taskTargets", "taskId", r.id, targets(t.on));
  }
  console.log(`[seed] records: ${created} created, the rest already there`);
}

async function main(): Promise<void> {
  assertLoopback(ORIGIN);
  const a = account();
  const api = await request.newContext({ baseURL: ORIGIN, extraHTTPHeaders: { origin: ORIGIN } });
  try {
    session.token = await authenticate(api, a);
    await onboard(api, a);
    const rest = new Rest(api, await apiKey(api, a));
    await purgeSampleData(rest);
    await seedRecords(rest);
    const { seedViews } = await import("./views.ts");
    await seedViews(api, a);
    console.log(
      `[seed] done: ${ORIGIN} as ${a.email} (password in ${path.relative(process.cwd(), ACCOUNT_FILE)})`,
    );
  } finally {
    await api.dispose();
  }
}

if (import.meta.main) {
  await main();
}

export { gql };
