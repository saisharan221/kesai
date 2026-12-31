// The sections that stand for their kind on /sections, picked by eye from all of them. A wide window
// shows three of a kind, a tablet four, a phone two. The rest of a kind follows on its own page.
import type { SectionKind } from "@cc/core/sections";

export const FRONT_SECTIONS: Readonly<Record<SectionKind, readonly string[]>> = {
  hero: [
    "radix-theme-curtain-hero",
    "honestui-switch-hero",
    "polar-parallax-panel-hero",
    "turborepo-speed-gauge-hero",
  ],
  bento: [
    "glassyui-lens-bento",
    "shadcn-cards-workbench",
    "plunk-email-bento",
    "karakeep-tinted-feature-bento",
  ],
  features: [
    "flightcn-example-explorer",
    "keyframery-motion-picker",
    "twenty-halftone-three-cards",
    "rallly-how-it-works-cursors",
  ],
  showcase: [
    "republic-ui-timeline-scrubber",
    "supabase-dashboard-tabs",
    "klar-closeup-carousel",
    "opaline-live-demo-gallery",
  ],
  code: [
    "betterauth-framework-code-tabs",
    "react-email-code-split",
    "unovis-chart-framework-code-tabs",
    "klar-code-live-output",
  ],
  demo: [
    "rallly-live-poll-hero",
    "cap-desktop-recorder-demo",
    "klar-theme-wipe",
    "polar-part-switcher-live-figures",
  ],
  "scroll-story": [
    "honestui-scroll-pullback",
    "polar-usage-revenue-step-story",
    "twenty-sticky-step-rail-story",
    "automerge-braided-merge-diagram",
  ],
  testimonials: [
    "republic-ui-testimonial-reel",
    "uselayouts-testimonial-strip",
    "supabase-story-columns",
    "midday-tilted-paper-quote-cards",
  ],
  stats: [
    "plunk-pricing-comparison",
    "dokploy-live-oss-stats",
    "librechat-tabular-stat-band",
    "midday-time-saved-ledger-stats",
  ],
  faq: ["cap-editorial-faq", "twenty-halftone-faq", "plunk-faq-split", "snapcn-chat-faq"],
  cta: [
    "hextaui-cta-card",
    "karakeep-dark-selfhost-band",
    "ai-sdk-template-cta",
    "firefox-mascot-pill-closer",
  ],
  footer: [
    "honestui-cta-footer",
    "midday-wordmark-footer",
    "polar-sitemap-footer",
    "librechat-container-wordmark-footer",
  ],
};
