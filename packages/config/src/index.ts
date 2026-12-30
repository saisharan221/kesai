import { z } from "zod";

const emptyToUndefined = (value: unknown) =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

const optionalUrl = z.preprocess(emptyToUndefined, z.string().url().optional());
const optionalString = z.preprocess(emptyToUndefined, z.string().min(1).optional());
const optionalGtmId = z.preprocess(
  emptyToUndefined,
  z
    .string()
    .regex(/^GTM-[A-Z0-9]+$/i, "GTM_ID must match GTM-XXXXXXX")
    .optional(),
);

export const publicConfigSchema = z.object({
  SITE_NAME: z.preprocess(emptyToUndefined, z.string().min(1).default("Kesai")),
  SITE_TAGLINE: z.preprocess(
    emptyToUndefined,
    z.string().min(1).default("Real product UI for your coding agent."),
  ),
  SITE_URL: z.preprocess(emptyToUndefined, z.string().url().default("http://localhost:3000")),
  PREVIEW_ORIGIN: z.preprocess(emptyToUndefined, z.string().url().default("http://localhost:4401")),
  /** Remote MCP endpoint (Streamable HTTP) served by apps/mcp. */
  MCP_URL: z.preprocess(emptyToUndefined, z.string().url().default("https://mcp.kesai.dev/mcp")),
  /** Optional Google Tag Manager container ID (e.g. `GTM-NWZZDJWQ`). */
  GTM_ID: optionalGtmId,
  CMS_ORIGIN: optionalUrl,
  GITHUB_REPO: z.preprocess(emptyToUndefined, z.string().min(1).default("saisharan221/kesai")),
});

export const serverEnvSchema = publicConfigSchema.extend({
  DATABASE_URL: optionalString,
  DIRECT_DATABASE_URL: optionalString,
  CLERK_SECRET_KEY: optionalString,
  VITE_CLERK_PUBLISHABLE_KEY: optionalString,
  WEBFLOW_API_TOKEN: optionalString,
  WEBFLOW_COLLECTION_ID: optionalString,
  R2_ACCOUNT_ID: optionalString,
  R2_ACCESS_KEY_ID: optionalString,
  R2_SECRET_ACCESS_KEY: optionalString,
  R2_BUCKET_NAME: z.preprocess(emptyToUndefined, z.string().min(1).default("compare-previews")),
  /** Comma-separated emails allowed into `/admin`. Unset means nobody (deny by default). */
  ADMIN_EMAILS: optionalString,
  /** PostHog personal API key with `query:read`, used server-side by `/admin` only. */
  POSTHOG_PERSONAL_API_KEY: optionalString,
  POSTHOG_API_HOST: z.preprocess(
    emptyToUndefined,
    z.string().url().default("https://eu.posthog.com"),
  ),
  POSTHOG_PROJECT_ID: z.preprocess(emptyToUndefined, z.string().regex(/^\d+$/).default("387102")),
  /** Resend API key for broadcasts. Unset keeps `/admin/emails` in dry-run mode. */
  RESEND_API_KEY: optionalString,
  EMAIL_FROM: z.preprocess(emptyToUndefined, z.string().min(3).default("Kesai <hello@kesai.dev>")),
  /** HMAC secret for unsubscribe links. Falls back to a key derived from CLERK_SECRET_KEY. */
  EMAIL_UNSUBSCRIBE_SECRET: optionalString,
});

export type PublicConfig = z.infer<typeof publicConfigSchema>;
export type ServerEnv = z.infer<typeof serverEnvSchema>;

function readRuntimeEnv(source?: Record<string, string | undefined>): Record<string, unknown> {
  if (source) return source;
  if (typeof process !== "undefined" && process.env) return process.env;
  return {};
}

export function getPublicConfig(source?: Record<string, string | undefined>): PublicConfig {
  return publicConfigSchema.parse(readRuntimeEnv(source));
}

export function getServerEnv(source?: Record<string, string | undefined>): ServerEnv {
  return serverEnvSchema.parse(readRuntimeEnv(source));
}

export function buildPreviewUrl(
  previewOrigin: string,
  relativePath: string,
  params?: Record<string, string>,
): string {
  const base = new URL(previewOrigin);
  if (!base.pathname.endsWith("/")) base.pathname += "/";
  const normalized = relativePath.replace(/^\/+/, "");
  const url = new URL(normalized, base);
  if (url.origin !== base.origin) {
    throw new Error(`Preview path must resolve within ${base.origin}`);
  }
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      url.searchParams.set(key, value);
    }
  }
  return url.toString();
}
