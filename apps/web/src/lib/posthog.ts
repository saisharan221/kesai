import type { PostHogConfig } from "posthog-js";
import { hasAnalyticsConsent } from "./consent.ts";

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

const readyListeners = new Set<() => void>();
let postHogLoaded = false;

/** Subscribe to PostHog client initialization so consent & identity never race `posthog.init()`. */
export function onPostHogReady(listener: () => void): () => void {
  if (postHogLoaded) {
    listener();
    return () => {};
  }
  readyListeners.add(listener);
  return () => {
    readyListeners.delete(listener);
  };
}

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
  capture_exceptions: true,
  debug: import.meta.env.DEV,
  logs: {
    serviceName: "kesai-web",
    environment: import.meta.env.MODE,
  },
  tracing_headers: typeof window !== "undefined" ? [window.location.hostname] : [],
  loaded: (ph) => {
    postHogLoaded = true;
    syncPostHogConsent(ph, hasAnalyticsConsent());
    for (const listener of readyListeners) listener();
    readyListeners.clear();
  },
};
