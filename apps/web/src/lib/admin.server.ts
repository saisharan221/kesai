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

/** How an account can sign in, from the Clerk user. */
export interface SignInFactors {
  twoFactorEnabled: boolean;
  passwordEnabled: boolean;
  externalAccounts: readonly { provider: string; email: string; verified: boolean }[];
}

export type AdminGrant = { email: string } | { email: null; reason: string | null };

const isGoogle = (provider: string) => provider === "oauth_google" || provider === "google";

/**
 * The admin gate: a listed or role-admin account whose sign-in a stolen password can't open.
 * Either Clerk two-step login is on, or the account has no password and its admin email is a
 * linked Google account, so every way in (Google, or an email code to that inbox) sits behind
 * Google's own two-step login. `reason` explains a denied admin; it is null for non-admins.
 */
export function grantAdmin(
  candidate: AdminCandidate,
  factors: SignInFactors,
  allowlist: Set<string>,
): AdminGrant {
  const email = pickAdminEmail(candidate, allowlist);
  if (!email) return { email: null, reason: null };
  if (factors.twoFactorEnabled) return { email };
  if (factors.passwordEnabled) {
    return { email: null, reason: "account has a password and two-step login off" };
  }
  if (factors.externalAccounts.some((a) => !isGoogle(a.provider))) {
    return { email: null, reason: "account has a non-Google sign-in linked" };
  }
  const google = factors.externalAccounts.some(
    (a) => isGoogle(a.provider) && a.verified && a.email.toLowerCase() === email,
  );
  return google ? { email } : { email: null, reason: "admin email is not a linked Google account" };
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
    const grant = grantAdmin(
      { verifiedEmails: verified, role: user.publicMetadata?.role },
      {
        twoFactorEnabled: user.twoFactorEnabled,
        passwordEnabled: user.passwordEnabled,
        externalAccounts: user.externalAccounts.map((a) => ({
          provider: a.provider,
          email: a.emailAddress,
          verified: a.verification?.status === "verified",
        })),
      },
      allowlist,
    );
    if (grant.email === null) {
      if (grant.reason) console.warn(`[admin] denied: ${grant.reason}`, { userId });
      return null;
    }
    return { userId, email: grant.email, name: user.fullName ?? null };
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
