import { THEME_COLOR } from "@cc/ui";
import { ClerkProvider, useUser } from "@clerk/tanstack-react-start";
import manrope from "@fontsource-variable/manrope/files/manrope-latin-wght-normal.woff2?url";
import { PostHogProvider, usePostHog } from "@posthog/react";
import { createRootRoute, HeadContent, Outlet, Scripts } from "@tanstack/react-router";
import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { AppSidebar } from "../components/AppSidebar.tsx";
import { CommandMenu } from "../components/CommandMenu.tsx";
import { ConsentBanner } from "../components/ConsentBanner.tsx";
import { Footer } from "../components/Footer.tsx";
import { Header, RouteProgress, usePathname } from "../components/Header.tsx";
import { ShortlistTray } from "../components/ShortlistTray.tsx";
import { THEME_BOOT_SCRIPT } from "../components/ThemeToggle.tsx";
import { Toaster } from "../components/Toaster.tsx";
import { AGENT_INSTRUCTIONS } from "../content/purpose.ts";
import { fetchRootShell } from "../lib/catalog.functions.ts";
import {
  buildGtmConsentBootScript,
  CONSENT_CHANGE_EVENT,
  type ConsentRecord,
  hasAnalyticsConsent,
} from "../lib/consent.ts";
import { isPlatformPath, type NavFlags } from "../lib/nav.ts";
import {
  onPostHogReady,
  POSTHOG_OPTIONS,
  POSTHOG_TOKEN,
  syncPostHogConsent,
} from "../lib/posthog.ts";
import { site } from "../lib/site.ts";
import { registerWebMcpTools } from "../lib/webmcp.ts";
import appCss from "../styles/app.css?url";

const GTM_BOOT_SCRIPT = buildGtmConsentBootScript();

/** Kesai says "Log in" (not "Sign in", which is one glance away from "Sign up"); Clerk's own
 *  dialogs follow so the button and the dialog it opens use the same words. */
const CLERK_COPY = {
  signIn: {
    start: {
      title: "Log in to {{applicationName}}",
      actionLink: "Sign up",
    },
  },
  signUp: {
    start: {
      actionLink: "Log in",
    },
  },
};

export const Route = createRootRoute({
  staleTime: 15 * 60_000,
  loader: () => fetchRootShell(),
  head: () => {
    const siteUrl = site.SITE_URL.replace(/\/+$/, "");
    return {
      meta: [
        { charSet: "utf-8" },
        { name: "viewport", content: "width=device-width, initial-scale=1" },
        { name: "theme-color", content: THEME_COLOR },
        { title: site.SITE_NAME },
        { name: "description", content: site.SITE_TAGLINE },
        {
          name: "agent:instructions",
          content: AGENT_INSTRUCTIONS,
        },
        { name: "agent:endpoint", content: `${siteUrl}/.well-known/search?q={query}` },
        { name: "agent:method", content: "GET" },
        {
          name: "agent:documentation",
          content: "https://developers.cloudflare.com/ai-search/how-to/search-for-agents/",
        },
      ],
      links: [
        { rel: "stylesheet", href: appCss },
        {
          rel: "preload",
          as: "font",
          type: "font/woff2",
          href: manrope,
          crossOrigin: "anonymous",
        },
        { rel: "icon", href: "/favicon.ico", sizes: "any" },
        { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
        { rel: "icon", type: "image/png", sizes: "48x48", href: "/favicon-48x48.png" },
        { rel: "icon", type: "image/png", sizes: "96x96", href: "/favicon-96x96.png" },
        { rel: "icon", type: "image/png", sizes: "32x32", href: "/favicon-32x32.png" },
        { rel: "shortcut icon", href: "/favicon.ico" },
        { rel: "apple-touch-icon", sizes: "180x180", href: "/apple-touch-icon.png" },
        { rel: "preconnect", href: site.PREVIEW_ORIGIN },
        {
          rel: "api-catalog",
          type: "application/linkset+json",
          href: "/.well-known/api-catalog",
        },
        { rel: "ai-catalog", href: "/.well-known/ai-catalog.json" },
      ],
      scripts: [
        // Apply the stored light/dark choice before first paint (dark is the default).
        { children: THEME_BOOT_SCRIPT },
        ...(site.GTM_ID
          ? [
              { children: GTM_BOOT_SCRIPT },
              {
                async: true,
                src: `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(site.GTM_ID)}`,
              },
            ]
          : []),
      ],
    };
  },
  component: RootComponent,
});

function RootComponent() {
  const { clerkPublishableKey } = Route.useLoaderData();
  const app = (
    <RootDocument clerkEnabled={Boolean(clerkPublishableKey)}>
      <Outlet />
    </RootDocument>
  );
  const appWithPostHog = POSTHOG_TOKEN ? (
    <PostHogProvider apiKey={POSTHOG_TOKEN} options={POSTHOG_OPTIONS}>
      <PostHogBridge clerkEnabled={Boolean(clerkPublishableKey)} />
      {app}
    </PostHogProvider>
  ) : (
    app
  );

  return clerkPublishableKey ? (
    <ClerkProvider publishableKey={clerkPublishableKey} localization={CLERK_COPY}>
      {appWithPostHog}
    </ClerkProvider>
  ) : (
    appWithPostHog
  );
}

function PostHogBridge({ clerkEnabled }: { clerkEnabled: boolean }) {
  const posthog = usePostHog();
  const [ready, setReady] = useState(false);
  const [analyticsConsent, setAnalyticsConsent] = useState(false);

  useEffect(() => {
    setAnalyticsConsent(hasAnalyticsConsent());
    const unsubscribeReady = onPostHogReady(() => {
      setReady(true);
    });
    const onConsentChange = (event: Event) => {
      const detail = (event as CustomEvent<ConsentRecord | undefined>).detail;
      const allowed =
        typeof detail?.analytics === "boolean" ? detail.analytics : hasAnalyticsConsent();
      setAnalyticsConsent(allowed);
      if (posthog) syncPostHogConsent(posthog, allowed);
    };
    window.addEventListener(CONSENT_CHANGE_EVENT, onConsentChange);
    return () => {
      unsubscribeReady();
      window.removeEventListener(CONSENT_CHANGE_EVENT, onConsentChange);
    };
  }, [posthog]);

  if (!ready || !clerkEnabled || !analyticsConsent) return null;
  return <PostHogIdentity />;
}

function PostHogIdentity() {
  const { isLoaded, user } = useUser();
  const posthog = usePostHog();
  const identifiedUserId = useRef<string | null>(null);
  const userId = user?.id;
  const email = user?.primaryEmailAddress?.emailAddress;
  const name = user?.fullName;
  const username = user?.username;

  useEffect(() => {
    if (!isLoaded || !posthog || !hasAnalyticsConsent()) return;

    const resetPreservingConsent = () => {
      posthog.reset();
      if (hasAnalyticsConsent()) {
        // `reset()` restores the default opted-out state under `opt_out_capturing_by_default`.
        posthog.opt_in_capturing({ captureEventName: false });
      }
    };

    if (!userId) {
      if (identifiedUserId.current) resetPreservingConsent();
      identifiedUserId.current = null;
      return;
    }

    if (identifiedUserId.current === userId) return;
    if (identifiedUserId.current) resetPreservingConsent();

    posthog.identify(userId, {
      ...(email ? { email } : {}),
      ...(name ? { name } : {}),
      ...(username ? { username } : {}),
    });
    identifiedUserId.current = userId;
  }, [email, isLoaded, name, posthog, userId, username]);

  return null;
}

function RootDocument({ children, clerkEnabled }: { children: ReactNode; clerkEnabled: boolean }) {
  const { chrome, navTypes, libraryFacets } = Route.useLoaderData();
  const platform = isPlatformPath(usePathname());
  const blog = Boolean(chrome.cmsOrigin);
  const teardowns = chrome.teardownCount > 0;
  const flags = useMemo<NavFlags>(() => ({ blog, teardowns }), [blog, teardowns]);
  useEffect(() => registerWebMcpTools(), []);
  return (
    // The theme boot script sets data-theme before hydration.
    <html lang="en" suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body className="overflow-x-clip">
        {site.GTM_ID ? (
          <noscript>
            <iframe
              src={`https://www.googletagmanager.com/ns.html?id=${encodeURIComponent(site.GTM_ID)}`}
              height="0"
              width="0"
              style={{ display: "none", visibility: "hidden" }}
              title="Google Tag Manager"
            />
          </noscript>
        ) : null}
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-full focus:bg-surface-2 focus:px-4 focus:py-2"
        >
          Skip to content
        </a>
        <RouteProgress />
        {platform ? (
          // The platform is an app: on desktop a full-height sidebar replaces the header and the
          // page uses the full width. Phones keep the header and its drawer.
          <div className="app-shell flex min-h-dvh flex-col">
            <Header clerkEnabled={clerkEnabled} flags={flags} className="lg:hidden" />
            <AppSidebar
              types={navTypes}
              facets={libraryFacets}
              clerkEnabled={clerkEnabled}
              flags={flags}
            />
            {/* No footer on desktop, so the page itself keeps room below its last section. */}
            <main id="main" className="flex-1 lg:pb-32">
              {children}
            </main>
            <div className="lg:hidden">
              <Footer data={chrome} />
            </div>
          </div>
        ) : (
          // The website (landing, about): the header and footer.
          <div className="flex min-h-dvh flex-col">
            <Header clerkEnabled={clerkEnabled} flags={flags} />
            <main id="main" className="flex-1">
              {children}
            </main>
            <Footer data={chrome} />
          </div>
        )}
        <CommandMenu flags={flags} />
        <ConsentBanner platform={platform} />
        <ShortlistTray />
        <Toaster />
        <Scripts />
      </body>
    </html>
  );
}
