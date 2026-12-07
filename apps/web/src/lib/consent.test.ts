import { describe, expect, it } from "bun:test";
import {
  ANALYTICS_COOKIE_RE,
  buildGtmConsentBootScript,
  CONSENT_STORAGE_KEY,
  parseConsentRecord,
  toGoogleConsent,
} from "./consent.ts";

describe("consent helpers", () => {
  it("parses valid stored consent records and rejects malformed ones", () => {
    expect(
      parseConsentRecord(
        JSON.stringify({ version: 1, analytics: true, updatedAt: "2026-12-03T18:00:00.000Z" }),
      ),
    ).toEqual({
      version: 1,
      analytics: true,
      updatedAt: "2026-12-03T18:00:00.000Z",
    });
    expect(parseConsentRecord(JSON.stringify({ version: 1, analytics: false }))).toEqual({
      version: 1,
      analytics: false,
      updatedAt: "",
    });
    expect(parseConsentRecord(null)).toBeNull();
    expect(parseConsentRecord("")).toBeNull();
    expect(parseConsentRecord("{bad json")).toBeNull();
    expect(parseConsentRecord(JSON.stringify({ version: 2, analytics: true }))).toBeNull();
    expect(parseConsentRecord(JSON.stringify({ version: 1, analytics: "yes" }))).toBeNull();
  });

  it("maps analytics consent to Google Consent Mode v2 with ads always denied", () => {
    expect(toGoogleConsent(false, { waitForUpdateMs: 500 })).toEqual({
      analytics_storage: "denied",
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
      personalization_storage: "denied",
      functionality_storage: "granted",
      security_storage: "granted",
      wait_for_update: 500,
    });
    expect(toGoogleConsent(true)).toEqual({
      analytics_storage: "granted",
      ad_storage: "denied",
      ad_user_data: "denied",
      ad_personalization: "denied",
      personalization_storage: "denied",
      functionality_storage: "granted",
      security_storage: "granted",
    });
  });

  it("sets Google Consent Mode v2 default BEFORE gtm.start and js events", () => {
    const script = buildGtmConsentBootScript();
    const consentIdx = script.indexOf("gtag('consent', 'default'");
    const gtmStartIdx = script.indexOf('"gtm.start"');
    const jsIdx = script.indexOf("gtag('js'");

    expect(script).toContain(CONSENT_STORAGE_KEY);
    expect(consentIdx).toBeGreaterThan(-1);
    expect(gtmStartIdx).toBeGreaterThan(consentIdx);
    expect(jsIdx).toBeGreaterThan(gtmStartIdx);
    expect(script).toContain("ad_storage: 'denied'");
    expect(script).toContain("ad_user_data: 'denied'");
    expect(script).toContain("ad_personalization: 'denied'");
    expect(script).toContain("url_passthrough");
  });

  it("matches both GA4 and PostHog analytics cookies for cleanup on opt-out", () => {
    expect(ANALYTICS_COOKIE_RE.test("_ga")).toBe(true);
    expect(ANALYTICS_COOKIE_RE.test("_ga_ABC123")).toBe(true);
    expect(ANALYTICS_COOKIE_RE.test("ph_phc_test_posthog")).toBe(true);
    expect(ANALYTICS_COOKIE_RE.test("__ph_opt_in_out_phc_test")).toBe(true);
    expect(ANALYTICS_COOKIE_RE.test("__session")).toBe(false);
    expect(ANALYTICS_COOKIE_RE.test("kesai-theme")).toBe(false);
  });
});
