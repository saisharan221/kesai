import type { LogAttributes, PostHog, PostHogConfig, Properties } from "posthog-js";

export interface PostHogConsentClient {
  has_opted_in_capturing: () => boolean;
  is_capturing?: () => boolean;
  opt_in_capturing: () => void;
  opt_out_capturing: () => void;
  reset: () => void;
}

const rawPostHogToken = import.meta.env.VITE_PUBLIC_POSTHOG_PROJECT_TOKEN;
export const POSTHOG_TOKEN =
  typeof rawPostHogToken === "string" && rawPostHogToken.trim()
    ? rawPostHogToken.trim()
    : undefined;

const rawPostHogHost = import.meta.env.VITE_PUBLIC_POSTHOG_HOST;
export const POSTHOG_HOST =
  typeof rawPostHogHost === "string" && rawPostHogHost.trim() ? rawPostHogHost.trim() : undefined;

export const POSTHOG_ENABLED = Boolean(POSTHOG_TOKEN);

/**
 * Optional consent-respecting cookieless counting (`VITE_PUBLIC_POSTHOG_COOKIELESS=on_reject`).
 * Off unless explicitly set. When on, visitors who have not accepted analytics are still counted
 * with PostHog's server-side privacy-preserving hash: no cookies or local/session storage, no
 * identify, no session replay. Accepting analytics still opts in to full capture exactly as before.
 * Requires "Enable cookieless tracking" in the PostHog project's Web analytics settings.
 */
export function parseCookielessMode(raw: unknown): "on_reject" | undefined {
  return typeof raw === "string" && raw.trim() === "on_reject" ? "on_reject" : undefined;
}
export const POSTHOG_COOKIELESS_MODE = parseCookielessMode(
  import.meta.env.VITE_PUBLIC_POSTHOG_COOKIELESS,
);

/**
 * Extra query params recorded like UTM params (event props + initial person props), so share links
 * such as `kesai.dev/?ref=x` are attributable. PostHog already captures `utm_*`, `gclid`, etc.
 */
export const POSTHOG_CAMPAIGN_PARAMS = ["ref", "via", "source"];

/**
 * Sync PostHog capturing/persistence with Kesai's stored consent (`kesai-consent-v1`).
 * Never opts in until the visitor has explicitly accepted analytics.
 */
export function syncPostHogConsent(posthog: PostHogConsentClient, allowed: boolean): void {
  if (allowed) {
    if (!posthog.has_opted_in_capturing()) {
      posthog.opt_in_capturing();
    }
    return;
  }
  if (posthog.has_opted_in_capturing() || posthog.is_capturing?.()) {
    posthog.reset();
    posthog.opt_out_capturing();
  }
}

/**
 * Shared browser PostHog config. Capturing and storage stay opted out by default until the
 * visitor explicitly accepts analytics in the consent banner (`kesai-consent-v1`).
 */
export const POSTHOG_OPTIONS: Partial<PostHogConfig> = {
  ...(POSTHOG_HOST ? { api_host: POSTHOG_HOST } : {}),
  defaults: "2026-01-30",
  opt_out_capturing_by_default: true,
  opt_out_persistence_by_default: true,
  custom_campaign_params: POSTHOG_CAMPAIGN_PARAMS,
  ...(POSTHOG_COOKIELESS_MODE ? { cookieless_mode: POSTHOG_COOKIELESS_MODE } : {}),
  capture_exceptions: true,
  debug: import.meta.env.DEV,
  logs: {
    serviceName: "kesai-web",
    environment: import.meta.env.MODE,
  },
  tracing_headers: typeof window !== "undefined" ? [window.location.hostname] : [],
};

/**
 * Starts PostHog only for visitors it may count. The library is large and counts nothing without
 * consent, so it is downloaded once somebody accepts analytics (right away in cookieless mode).
 * Until then the browser does not contact PostHog at all.
 */
export function createPostHog(
  load: () => Promise<{ default: Pick<PostHog, "init"> }>,
  token: string | undefined,
  options: Partial<PostHogConfig> = POSTHOG_OPTIONS,
) {
  let client: PostHog | null = null;
  let loading = false;
  // The last choice is kept here as well: private browsing can refuse to store it.
  let allowed = false;
  // What a visitor does between accepting and PostHog's first moment.
  let waiting: [event: string, properties?: Properties][] = [];
  const listeners = new Set<(client: PostHog) => void>();
  const mayCount = () => allowed || Boolean(options.cookieless_mode);

  async function start(token: string): Promise<void> {
    loading = true;
    try {
      const { default: library } = await load();
      // They may have changed their mind while it was downloading.
      if (!mayCount()) return;
      client = library.init(token, options);
      syncPostHogConsent(client, allowed);
      for (const [event, properties] of waiting) client.capture(event, properties);
      for (const listener of listeners) listener(client);
      listeners.clear();
    } catch {
      // Blocked or offline. Nothing on the page depends on it.
    } finally {
      loading = false;
      waiting = [];
    }
  }

  return {
    /** Call with the visitor's choice on every page load and whenever it changes. */
    async applyConsent(next: boolean): Promise<void> {
      allowed = next;
      if (client) syncPostHogConsent(client, allowed);
      else if (!mayCount()) waiting = [];
      else if (token && !loading) await start(token);
    },
    /** Calls back with the running client, now or once it runs. */
    onReady(listener: (client: PostHog) => void): () => void {
      if (client) listener(client);
      else listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    /** Counts an event. Does nothing for a visitor who has not accepted analytics. */
    capture(event: string, properties?: Properties): void {
      if (client) client.capture(event, properties);
      else if (loading && mayCount()) waiting.push([event, properties]);
    },
    /** Writes a line to PostHog's logs, under the same rule. */
    info(message: string, attributes?: LogAttributes): void {
      client?.logger.info(message, attributes);
    },
  };
}

export const posthog = createPostHog(() => import("posthog-js"), POSTHOG_TOKEN);
