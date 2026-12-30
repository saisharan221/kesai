import { describe, expect, it } from "bun:test";
import type { PostHog, PostHogConfig } from "posthog-js";
import {
  createPostHog,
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

describe("createPostHog", () => {
  /** A library that finishes downloading when the test says so, and writes down what it is told. */
  function setup(options?: Partial<PostHogConfig>, token: string | undefined = "phc_test") {
    const { client, calls } = fakeClient(false);
    const running = {
      ...client,
      capture: (event: string) => {
        calls.push(client.has_opted_in_capturing() ? event : `${event} (dropped)`);
      },
    } as unknown as PostHog;
    const library = {
      init: () => {
        calls.push("init");
        return running;
      },
    };
    const downloads: Array<{ finish: () => void; fail: () => void }> = [];
    const posthog = createPostHog(
      () =>
        new Promise((resolve, reject) => {
          downloads.push({
            finish: () => resolve({ default: library }),
            fail: () => reject(new Error("blocked")),
          });
        }),
      token,
      options,
    );
    return { posthog, calls, downloads };
  }

  it("downloads nothing and counts nothing without consent", async () => {
    const { posthog, calls, downloads } = setup();
    await posthog.applyConsent(false);
    posthog.capture("agent_prompt_copied");
    expect(downloads).toHaveLength(0);
    expect(calls).toEqual([]);
  });

  it("starts once after consent and counts what happened while it was downloading", async () => {
    const { posthog, calls, downloads } = setup();
    let ready = 0;
    posthog.onReady(() => {
      ready += 1;
    });
    posthog.capture("before the choice");
    const started = posthog.applyConsent(true);
    void posthog.applyConsent(true);
    posthog.capture("while downloading");
    expect(downloads).toHaveLength(1);
    downloads[0]?.finish();
    await started;
    posthog.capture("afterwards");
    expect(calls).toEqual(["init", "opt_in", "while downloading", "afterwards"]);
    expect(ready).toBe(1);
    posthog.onReady(() => {
      ready += 1;
    });
    expect(ready).toBe(2);
  });

  it("does not start for somebody who changed their mind meanwhile, and can start later", async () => {
    const { posthog, calls, downloads } = setup();
    const first = posthog.applyConsent(true);
    posthog.capture("while downloading");
    await posthog.applyConsent(false);
    downloads[0]?.finish();
    await first;
    expect(calls).toEqual([]);
    const second = posthog.applyConsent(true);
    downloads[1]?.finish();
    await second;
    expect(calls).toEqual(["init", "opt_in"]);
  });

  it("stops counting when consent is withdrawn", async () => {
    const { posthog, calls, downloads } = setup();
    const started = posthog.applyConsent(true);
    downloads[0]?.finish();
    await started;
    await posthog.applyConsent(false);
    posthog.capture("afterwards");
    expect(calls).toEqual(["init", "opt_in", "reset", "opt_out", "afterwards (dropped)"]);
  });

  it("tries again after a download that failed", async () => {
    const { posthog, calls, downloads } = setup();
    const first = posthog.applyConsent(true);
    downloads[0]?.fail();
    await first;
    expect(calls).toEqual([]);
    const second = posthog.applyConsent(true);
    downloads[1]?.finish();
    await second;
    expect(calls).toEqual(["init", "opt_in"]);
  });

  it("runs without consent only in cookieless mode, and never without a token", async () => {
    const cookieless = setup({ cookieless_mode: "on_reject" });
    const started = cookieless.posthog.applyConsent(false);
    cookieless.downloads[0]?.finish();
    await started;
    expect(cookieless.calls).toEqual(["init"]);

    const off = setup(undefined, "");
    await off.posthog.applyConsent(true);
    expect(off.downloads).toHaveLength(0);
  });
});
