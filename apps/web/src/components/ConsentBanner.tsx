// Asks once whether analytics may set cookies, and shows the settings whenever "Cookie settings" is
// pressed. Wired to Google Consent Mode v2 and PostHog's opt-in and opt-out; nothing shows unless
// one of them is configured. Analytics stays denied until the visitor accepts, and a browser that
// sends Global Privacy Control isn't asked.
import { Button, Icon, iconButton, quietLink, switchTrack } from "@cc/ui";
import { useEffect, useState } from "react";
import {
  CONSENT_OPEN_EVENT,
  hasGlobalPrivacyControl,
  readStoredConsent,
  saveConsent,
} from "../lib/consent.ts";
import { POSTHOG_ENABLED } from "../lib/posthog.ts";
import { site } from "../lib/site.ts";
import { toast } from "../lib/store.ts";
import { Modal } from "./Modal.tsx";

const ANALYTICS_ENABLED = Boolean(site.GTM_ID || POSTHOG_ENABLED);

const undecided = () => !readStoredConsent() && !hasGlobalPrivacyControl();

export function ConsentBanner() {
  const [asking, setAsking] = useState(false);
  const [settings, setSettings] = useState(false);
  const [analytics, setAnalytics] = useState(false);

  useEffect(() => {
    if (!ANALYTICS_ENABLED) return;
    setAsking(undecided());
    const onOpen = () => {
      setAnalytics(readStoredConsent()?.analytics ?? false);
      setSettings(true);
    };
    window.addEventListener(CONSENT_OPEN_EVENT, onOpen);
    return () => window.removeEventListener(CONSENT_OPEN_EVENT, onOpen);
  }, []);

  const commit = (allowAnalytics: boolean) => {
    saveConsent(allowAnalytics);
    setAsking(false);
    setSettings(false);
  };
  const close = () => {
    setSettings(false);
    setAsking(undecided());
  };

  return (
    <>
      {asking && (
        <section
          aria-label="Cookies"
          data-consent
          // Under the header, so its open menus cover it.
          className="fixed inset-x-4 bottom-4 z-30 rounded-card bg-bg-raised p-5 shadow-pop animate-[pop-in_0.3s_var(--ease-out)] sm:right-5 sm:bottom-5 sm:left-auto sm:w-84"
        >
          <h2 className="text-ui font-medium text-fg">May we use analytics cookies?</h2>
          <p className="mt-1 text-caption text-fg-muted">
            They show us which pages people use.
            <br />
            No ad tracking.{" "}
            <button
              type="button"
              className={quietLink}
              onClick={() => {
                setAnalytics(false);
                setSettings(true);
              }}
            >
              Details
            </button>
          </p>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <Button onClick={() => commit(false)}>Decline</Button>
            <Button variant="primary" onClick={() => commit(true)}>
              Accept
            </Button>
          </div>
        </section>
      )}
      {settings && (
        <Modal
          label="Cookie settings"
          onClose={close}
          place="items-end justify-center p-4 sm:items-center"
          className="max-w-[26rem] p-6"
        >
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-lg font-medium">Cookie settings</h2>
            <button
              type="button"
              aria-label="Close"
              className={iconButton("ghost", "sm", "-mr-1.5")}
              onClick={close}
            >
              <Icon name="x" size={16} />
            </button>
          </div>
          <label className="mt-5 flex cursor-pointer items-start justify-between gap-8">
            <span>
              <span className="block text-ui font-medium">Analytics</span>
              <span className="mt-1 block text-caption text-fg-muted">
                Google Analytics and PostHog (EU) show us which pages and parts people use.
              </span>
            </span>
            <input
              type="checkbox"
              className="peer sr-only"
              checked={analytics}
              onChange={(e) => setAnalytics(e.target.checked)}
            />
            <span aria-hidden="true" className={switchTrack} />
          </label>
          <div className="mt-6 flex items-start justify-between gap-8">
            <div>
              <p className="text-ui font-medium">Essential</p>
              <p className="mt-1 text-caption text-fg-muted">
                Your sign-in (Clerk), theme, shortlist and this choice.
              </p>
            </div>
            <span className="shrink-0 text-ui text-fg-muted">Always on</span>
          </div>
          <div className="mt-8 flex items-center justify-between gap-4">
            <p className="text-caption text-fg-muted">Ad cookies are always off.</p>
            <Button
              variant="primary"
              onClick={() => {
                commit(analytics);
                toast(analytics ? "Analytics cookies on" : "Analytics cookies off", "ok");
              }}
            >
              Save
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
}
