// Fictional seed for the local Infisical, over its own HTTP API (see ../up.sh). Everything is made
// up: the organisation "Brightfern Labs", its three projects, their folders, people on
// example.com, and secret values that say they are fake. No real brands, people or keys.
//
// Idempotent: it does nothing once the instance has been bootstrapped.
import { execFileSync } from "node:child_process";
import { chromium } from "playwright";
import { login } from "../session.ts";

export const ADMIN = { email: "admin@kesai.example", password: "Kesai-local-admin-1!" };
export const ORG = "Brightfern Labs";

const API = `http://127.0.0.1:${process.env.INFISICAL_API_PORT ?? 13100}/api`;

async function call(token: string | null, method: string, url: string, body?: unknown) {
  const res = await fetch(API + url, {
    method,
    headers: {
      "content-type": "application/json",
      "user-agent": "kesai-seed",
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`${method} ${url} → ${res.status} ${text.slice(0, 300)}`);
  return JSON.parse(text);
}

const PROJECTS = [
  { name: "Lantern API", description: "Booking service behind the Lantern apps" },
  { name: "Lantern Web", description: "Customer site and operator console" },
  { name: "Tidepool Jobs", description: "Nightly imports and report runs" },
];
const FOLDERS = ["billing", "database", "mailer"];
/** [key, comment, environments it exists in] */
const SECRETS: [string, string, string[]][] = [
  ["API_BASE_URL", "Public origin of the booking API", ["dev", "staging", "prod"]],
  ["DATABASE_URL", "Primary Postgres connection", ["dev", "staging", "prod"]],
  ["REDIS_URL", "Queue and rate-limit store", ["dev", "staging", "prod"]],
  ["JWT_SIGNING_KEY", "Rotate every quarter", ["dev", "staging", "prod"]],
  ["MAILER_API_KEY", "", ["dev", "staging"]],
  ["PAYMENTS_WEBHOOK_SECRET", "Checks incoming webhook signatures", ["dev", "prod"]],
  ["LOG_LEVEL", "", ["dev", "staging", "prod"]],
  ["FEATURE_WAITLIST", "Temporary launch flag", ["dev"]],
  ["SESSION_COOKIE_DOMAIN", "", ["staging", "prod"]],
  ["UPLOAD_BUCKET", "Object storage bucket name", ["dev", "staging", "prod"]],
];
const value = (key: string, env: string) => {
  if (key === "API_BASE_URL") return `https://api.${env}.lantern.example`;
  if (key === "DATABASE_URL")
    return `postgres://lantern:fake-password@db.${env}.example:5432/lantern`;
  if (key === "REDIS_URL") return `redis://cache.${env}.example:6379`;
  if (key === "LOG_LEVEL") return env === "prod" ? "warn" : "debug";
  if (key === "FEATURE_WAITLIST") return "true";
  if (key === "SESSION_COOKIE_DOMAIN") return `.${env}.lantern.example`;
  if (key === "UPLOAD_BUCKET") return `lantern-uploads-${env}`;
  return `fake-${key.toLowerCase().replaceAll("_", "-")}-${env}-0000`;
};
const PEOPLE = ["mira.holt", "tobias.renn", "ada.quill", "juno.park", "ravi.sol"];

/** Invitations need a person's session, not a machine identity: sign in through the real form. No
 *  mail is configured, so nothing is sent and the invitees stay listed as invited. */
async function invite(organizationId: string) {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage();
    await login(page);
    const { token } = await page.evaluate(async () =>
      (await fetch("/api/v1/auth/token", { method: "POST" })).json(),
    );
    await call(token, "POST", "/v1/invite-org/signup", {
      inviteeEmails: PEOPLE.map((p) => `${p}@example.com`),
      organizationId,
      organizationRoleSlug: "member",
    });
  } finally {
    await browser.close();
  }
}

async function main() {
  let boot: { identity: { credentials: { token: string } }; organization: { id: string } };
  try {
    boot = await call(null, "POST", "/v1/admin/bootstrap", { ...ADMIN, organization: ORG });
  } catch (e) {
    if (/already|been set up/i.test(String(e))) return console.log("seed: already there");
    throw e;
  }
  const token = boot.identity.credentials.token;
  // The first-run wizard is skipped: this instance is configured by the seed.
  await call(token, "PATCH", "/v1/admin/config", { onboardingCompleted: true }).catch(() =>
    execFileSync("docker", [
      "exec",
      "kesai-pg",
      "psql",
      "-U",
      "postgres",
      "-d",
      "infisical",
      "-c",
      'update super_admin set "onboardingCompleted" = true',
    ]),
  );
  for (const [i, p] of PROJECTS.entries()) {
    const { project } = await call(token, "POST", "/v1/projects", {
      projectName: p.name,
      projectDescription: p.description,
      type: "secret-manager",
    });
    await call(token, "POST", `/v1/projects/${project.id}/memberships`, {
      emails: [ADMIN.email],
      roleSlugs: ["admin"],
    });
    for (const env of ["dev", "staging", "prod"]) {
      for (const name of FOLDERS)
        await call(token, "POST", "/v2/folders", { projectId: project.id, environment: env, name });
      for (const [key, comment, envs] of SECRETS.slice(0, i === 0 ? 10 : 5)) {
        if (!envs.includes(env)) continue;
        await call(token, "POST", `/v4/secrets/${key}`, {
          projectId: project.id,
          environment: env,
          secretValue: value(key, env),
          secretComment: comment,
        });
      }
    }
    // A short history on one secret, so version history has entries.
    for (const level of ["info", "debug"])
      await call(token, "PATCH", "/v4/secrets/LOG_LEVEL", {
        projectId: project.id,
        environment: "dev",
        secretValue: level,
      }).catch(() => {});
  }
  await invite(boot.organization.id);
  console.log("seed: done");
}

if (import.meta.main) await main();
