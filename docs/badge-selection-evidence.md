# Badge category selection experiment

## Scope

Only `/components/badge`: badge-specific title/description and server-rendered selection
copy after the existing About paragraph. No changes to the hero, gallery, comparison
application, robots rules, canonical, OG image, schema, or other component categories.
This is a source-selection experiment, not a guarantee of AI recommendations.

## Evidence checked December 25, 2026

Tracked question: “Where can I browse React badge components and their visual variants
across libraries?” Captured December 25 answers: ChatGPT mentioned and cited Kesai's
homepage; Gemini and Google AI Overviews omitted Kesai and cited the 21st.dev badge
directory. This observation does not establish the cause of omission or site-wide trends.

- https://kesai.dev/components/badge: live gallery and short About paragraph, no task-based
  selection guidance. Canonical matches the category URL. Counts remain data-driven.
- https://21st.dev/community/components/s/badge: explicitly describes statuses and
  notifications and links named variants. Its counts are not copied or compared because
  the page mixes totals and displayed entries.
- https://kesai.dev/c/siteplane/badge-demo: Draft status badge, status/category/count description.
- https://kesai.dev/c/ns-ui/badge-unread-tarnish: documents an unread indicator changing
  appearance with activity age. Not evidence of numeric-count functionality.
- https://kesai.dev/c/uiable/badge-closable: named closable example with source, packages,
  and licence. Keyboard accessibility is a reader check, not a verified quality claim.
- https://kesai.dev/c/astryx/example-badge-colors: describes non-semantic category colors.
- https://mui.com/material-ui/react-badge/: first-party guidance on count visibility,
  overflow maximums, and accessible names. Linked for count-specific requirements,
  not presented as a capability shared by every Kesai example.
- https://kesai.dev/components/tabs: sibling template and metadata inspected for cohesion.

## Verification and limits

The local editing environment has no Bun, Node, browser, or dependency-install capability.
Local structural checks can confirm unchanged hero/gallery source, but cannot establish
React rendering, formatting, type correctness, or viewport behavior.

Existing CI performs formatting/lint, typecheck, tests and build. Added regression tests
check static rendering, example links, scoped insertion and dynamic metadata. A separate
viewport workflow uses existing Playwright and production CSS/DOM with the exact rendered
guide injected below About. Its artifacts contain mobile/desktop before/after screenshots
and geometry assertions for unchanged hero wrapping/CTA position and guide overflow.
That layout fixture is not a deployed-app test. Review its screenshots and normal CI before
merging. Do not describe pending checks as passed.

## Release and measurement

Repository deployment workflow targets Cloudflare Workers on main, conditional on its
existing deployment setting. This PR is not itself a live deployment. After merge and a
confirmed deployment, verify raw HTML includes the guidance, example links still resolve,
title/description/canonical/robots remain correct, and mobile/desktop layout remains intact.

Use the same tracked badge question and compare captured answers separately for ChatGPT,
Gemini, and Google AI Overviews before and after deployment. Record mention yes/no and
exact cited URLs. Assess several subsequent completed Analyses rather than attributing
one answer's fluctuation to this edit. No prompt set, routine, or schedule is changed here.
