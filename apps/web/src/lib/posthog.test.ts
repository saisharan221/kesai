import { describe, expect, it } from "bun:test";
import {
  POSTHOG_CAMPAIGN_PARAMS,
  POSTHOG_OPTIONS,
  type PostHogConsentClient,
  parseCookielessMode,
  syncPostHogConsent,
} from "./posthog.ts";

function fakeClient(initialOptedIn = false) {
  let optedIn = initialOptedIn;
  const calls: string[] = [];
  const client: PostHogConsentClient = {
    has_opted_in_capturing: () => optedIn,
    is_capturing: () => optedIn,
    opt_in_capturing: () => {
      optedIn = true;
      calls.push("opt_in");
    },
    opt_out_capturing: () => {
      optedIn = false;
      calls.push("opt_out");
    },
    reset: () => {
      optedIn = false;
      calls.push("reset");
    },
  };
  return { client, calls };
}

describe("syncPostHogConsent", () => {
  it("stays silent when consent is denied and client is already opted out", () => {
    const { client, calls } = fakeClient(false);
    syncPostHogConsent(client, false);
    expect(calls).toEqual([]);
  });

  it("opts in once when consent is granted and is idempotent on repeat syncs", () => {
    const { client, calls } = fakeClient(false);
    syncPostHogConsent(client, true);
    syncPostHogConsent(client, true);
    expect(calls).toEqual(["opt_in"]);
  });

  it("resets identity and opts out when previously granted consent is revoked", () => {
    const { client, calls } = fakeClient(true);
    syncPostHogConsent(client, false);
    expect(calls).toEqual(["reset", "opt_out"]);
  });
});

describe("attribution and cookieless options", () => {
  it("records ?ref= share links as a campaign param and keeps consent defaults", () => {
    expect(POSTHOG_CAMPAIGN_PARAMS).toContain("ref");
    expect(POSTHOG_OPTIONS.custom_campaign_params).toEqual(POSTHOG_CAMPAIGN_PARAMS);
    expect(POSTHOG_OPTIONS.opt_out_capturing_by_default).toBe(true);
    expect(POSTHOG_OPTIONS.opt_out_persistence_by_default).toBe(true);
  });

  it("only enables cookieless mode for the explicit on_reject value", () => {
    expect(parseCookielessMode(undefined)).toBeUndefined();
    expect(parseCookielessMode("")).toBeUndefined();
    expect(parseCookielessMode("always")).toBeUndefined();
    expect(parseCookielessMode(" on_reject ")).toBe("on_reject");
  });
});
