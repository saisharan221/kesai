import { clerkClient } from "@clerk/tanstack-react-start/server";
import { currentUserId } from "./auth.server.ts";
import { isClerkConfigured, serverEnv } from "./env.server.ts";

export interface AdminIdentity {
  userId: string;
  email: string;
  name: string | null;
}

/** `ADMIN_EMAILS="a@x.dev, b@y.dev"` → a lower-cased set. Unset or blank → empty (nobody). */
export function parseAdminAllowlist(raw: string | undefined): Set<string> {
  return new Set(
    (raw ?? "")
      .split(/[\s,;]+/)
      .map((email) => email.trim().toLowerCase())
      .filter((email) => email.includes("@")),
  );
}

export interface AdminCandidate {
  verifiedEmails: readonly string[];
  /** `publicMetadata.role`; only the Clerk backend can set it, never the user. */
  role?: unknown;
}

/**
 * Admin when a verified email is on `ADMIN_EMAILS`, or when someone set `publicMetadata.role` to
 * `"admin"` in the Clerk dashboard. Everyone else, including users with no verified email, is denied.
 */
export function pickAdminEmail(candidate: AdminCandidate, allowlist: Set<string>): string | null {
  const emails = candidate.verifiedEmails.map((e) => e.toLowerCase());
  const listed = emails.find((email) => allowlist.has(email));
  if (listed) return listed;
  if (candidate.role === "admin" && emails[0]) return emails[0];
  return null;
}

/**
 * The admin gate: a listed or role-admin account that also has two-step login on. A hijacked
 * password alone must never reach the email sender, so an admin without it is denied like anyone.
 */
export function grantAdmin(
  candidate: AdminCandidate & { twoFactorEnabled: boolean },
  allowlist: Set<string>,
): string | null {
  return candidate.twoFactorEnabled ? pickAdminEmail(candidate, allowlist) : null;
}

/**
 * Local `vite dev` only: `ADMIN_DEV_BYPASS=1` with Clerk unconfigured opens `/admin` so the
 * dashboard can be built without a Clerk instance. `import.meta.env.DEV` is compiled to `false`
 * in production builds, so this branch does not exist in the deployed Worker.
 */
function devBypass(): AdminIdentity | null {
  if (!import.meta.env.DEV) return null;
  if (process.env.ADMIN_DEV_BYPASS !== "1" || isClerkConfigured()) return null;
  return { userId: "dev", email: "dev@localhost", name: "Local dev" };
}

/** The signed-in admin, or null for everyone else (signed out, not listed, Clerk off). */
export async function getAdmin(): Promise<AdminIdentity | null> {
  const bypass = devBypass();
  if (bypass) return bypass;
  const userId = await currentUserId();
  if (!userId) return null;
  const allowlist = parseAdminAllowlist(serverEnv().ADMIN_EMAILS);
  try {
    const user = await (await clerkClient()).users.getUser(userId);
    const primaryId = user.primaryEmailAddressId;
    const verified = user.emailAddresses
      .filter((e) => e.verification?.status === "verified")
      .sort((a, b) => (a.id === primaryId ? -1 : b.id === primaryId ? 1 : 0))
      .map((e) => e.emailAddress);
    const candidate = { verifiedEmails: verified, role: user.publicMetadata?.role };
    const email = grantAdmin({ ...candidate, twoFactorEnabled: user.twoFactorEnabled }, allowlist);
    if (!email) {
      if (pickAdminEmail(candidate, allowlist)) {
        console.warn("[admin] denied: admin account has two-step login off", { userId });
      }
      return null;
    }
    return { userId, email, name: user.fullName ?? null };
  } catch (error) {
    console.error("[admin] could not load Clerk user", error);
    return null;
  }
}

export class AdminDeniedError extends Error {
  constructor() {
    super("Not found");
    this.name = "AdminDeniedError";
  }
}

/** Every admin server function starts here: anything but a listed admin gets a 404-shaped error. */
export async function requireAdmin(): Promise<AdminIdentity> {
  const admin = await getAdmin();
  if (!admin) throw new AdminDeniedError();
  return admin;
}
