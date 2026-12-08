// Generated from the Kesai sections research (pilot + batch 2). Edit the source notes, not this file.
import type { SectionRecord } from "./sections.ts";

export const SECTIONS_DATA: readonly SectionRecord[] = [
  {
    slug: "astryx-theme-reel-hero",
    kind: "hero",
    name: "Theme-reel hero: the whole fold re-skins through the product's own themes",
    site: {
      name: "Astryx",
      repo: "meta/astryx",
      url: "https://astryx.atmeta.com",
      sha: "63b4f0f",
      licence: "MIT",
    },
    technique:
      "A `HeroReelProvider` holds one index into a list of the design system's themes and advances it every 4500ms (desktop only; paused on hover, focus and hidden tab, off under reduced motion). Four separately placed pieces read that index and each wrap themselves in `<Theme theme={active}>`: the wordmark (recoloured per theme), a full-bleed body fill, floating product cards built from real components, and pagination dots. Because the cards are real components inside a theme scope, changing the index changes their fonts, radii, colours and photos at once; the background fill cross-fades with `background-color 600ms ease` and three blurred radial-gradient blobs (220/200/260px circles under the card clusters, `filter: blur(60px)`, opacity 0.7) take per-theme `--aurora-*` colours. At 1024px and up the backdrop, cards and text are `position: sticky` layers inside full-height absolute rails, and the next section (rounded 32px top corners, opaque surface) scrolls up over them as a pin-and-cover. Fonts and card photos for upcoming slides are prefetched in `requestIdleCallback` so swaps do not flash.",
    whyItWorks:
      "A design system's main claim is that it can look like anything, and the hero demonstrates that by restyling itself with the shipped themes instead of showing a gallery. Using sticky rails rather than fixed layers keeps the pinned effect bounded to the document, so native overscroll and pull-to-refresh keep working.",
    specs: {
      layout:
        "760px hero band. Centred text column (wordmark SVG, H1, two equal buttons in a 2-column grid max 420px, one meta line, dots pinned near the bottom). Cards sit in the left and right gutters of a 1200px stage at 0.85 scale; below 1024px they move into a 3-column collage under the text and the reel becomes swipe/dots only (45px swipe threshold).",
      type: "Figtree in the default theme (the face changes with each theme). H1 uses the `display-1` token at weight normal with the second clause in semibold; body 14px/20px. Wordmark is an inline SVG coloured by `currentColor`.",
      colour:
        "All from the active theme's tokens: `--color-background-body` fill, `--aurora-left/center/right` blobs, a per-theme wordmark colour; dark themes switch the text to `--hero-on-dark`. The captured slide is a near-black body with lilac and sage glows.",
      motion:
        "Auto-advance 4500ms. Fill and nav strip: background-color 600ms ease. Glow: background-image 800ms ease. Wordmark colour: 300ms. Cards enter from translateY(14px) scale(0.82) opacity 0 to scale(0.85) over 600ms. Scroll: sticky layers are covered by the following section.",
    },
    files: [
      {
        path: "apps/docsite/src/app/(site)/HomePage.tsx",
        lines: "33-150",
        url: "https://github.com/meta/astryx/blob/63b4f0f/apps/docsite/src/app/(site)/HomePage.tsx#L33-L150",
      },
      {
        path: "apps/docsite/src/app/(site)/HomePage.tsx",
        lines: "200-290",
        url: "https://github.com/meta/astryx/blob/63b4f0f/apps/docsite/src/app/(site)/HomePage.tsx#L200-L290",
      },
      {
        path: "apps/docsite/src/app/(site)/HomePage.tsx",
        lines: "360-390",
        url: "https://github.com/meta/astryx/blob/63b4f0f/apps/docsite/src/app/(site)/HomePage.tsx#L360-L390",
      },
      {
        path: "apps/docsite/src/app/(site)/_landing/hero/HeroThemeReel.tsx",
        lines: "58-62",
        url: "https://github.com/meta/astryx/blob/63b4f0f/apps/docsite/src/app/(site)/_landing/hero/HeroThemeReel.tsx#L58-L62",
      },
      {
        path: "apps/docsite/src/app/(site)/_landing/hero/HeroThemeReel.tsx",
        lines: "143-245",
        url: "https://github.com/meta/astryx/blob/63b4f0f/apps/docsite/src/app/(site)/_landing/hero/HeroThemeReel.tsx#L143-L245",
      },
      {
        path: "apps/docsite/src/app/(site)/_landing/hero/HeroThemeReel.tsx",
        lines: "311-420",
        url: "https://github.com/meta/astryx/blob/63b4f0f/apps/docsite/src/app/(site)/_landing/hero/HeroThemeReel.tsx#L311-L420",
      },
      {
        path: "apps/docsite/src/app/(site)/_landing/hero/HeroThemeReel.tsx",
        lines: "528-683",
        url: "https://github.com/meta/astryx/blob/63b4f0f/apps/docsite/src/app/(site)/_landing/hero/HeroThemeReel.tsx#L528-L683",
      },
      {
        path: "apps/docsite/src/app/(site)/_landing/hero/HeroFloatingCards.tsx",
        lines: "1-609",
        url: "https://github.com/meta/astryx/blob/63b4f0f/apps/docsite/src/app/(site)/_landing/hero/HeroFloatingCards.tsx#L1-L609",
      },
      {
        path: "apps/docsite/src/app/(site)/_landing/hero/heroThemeContent.ts",
        lines: "1-477",
        url: "https://github.com/meta/astryx/blob/63b4f0f/apps/docsite/src/app/(site)/_landing/hero/heroThemeContent.ts#L1-L477",
      },
      {
        path: "apps/docsite/src/app/(site)/_landing/hero/AstryxWordmark.tsx",
        lines: "1-48",
        url: "https://github.com/meta/astryx/blob/63b4f0f/apps/docsite/src/app/(site)/_landing/hero/AstryxWordmark.tsx#L1-L48",
      },
    ],
    deps: [
      "@stylexjs/stylex",
      "@astryxdesign/core",
      "@astryxdesign/theme-* packages (via the generated theme registry)",
    ],
    extractability: "hard",
    extractabilityWhy:
      "The mechanism is the design system itself: StyleX styles, the `Theme` scope component, a generated registry of built themes and the core Card/Button/Pagination components.",
    strip: [
      "Astryx wordmark SVG and name",
      "Flower and product photos on the cards",
      "Member names and avatars on the reward card",
      "Theme fonts loaded from Google Fonts",
      "Hero copy",
    ],
    image: "/sections/astryx-theme-reel-hero.webp",
    card: "/sections/astryx-theme-reel-hero.card.webp",
    imageWidth: 1200,
    imageHeight: 634,
    extracted: null,
  },
  {
    slug: "bits-ui-widget-hero",
    kind: "hero",
    name: "Hero with working widget cards cropped at the fold, plus three illustrated pillars",
    site: {
      name: "Bits UI",
      repo: "huntabyte/bits-ui",
      url: "https://bits-ui.com",
      sha: "a7061b1",
      licence: "MIT",
    },
    technique:
      "The crop is the whole homepage. The hero's art is four small 'device' cards (sound control, air conditioner, follow list, timer) built from the library's own primitives - Toolbar, Tabs, Slider, Switch, Select, DropdownMenu, Avatar - so they respond to input; e.g. the fan icon's `animation-duration` is bound to the slider value (`(101 - fanSpeed) * 100ms`). They sit in a `1fr repeat(4, 259px) 1fr` grid, each pushed down with `translate-y` (a third of its height on desktop) inside a section capped at 900px with `overflow: hidden`, so the row is cut off by the section's bottom border. Guide lines around the cards are 1px elements with two layered gradients (a 10px on/off dash pattern plus a fade to transparent), and the outer grid cells hold large dashed shapes drawn as SVG data-URI backgrounds with a radial-gradient overlay to fade them out. Below, three cards (dotted, grey, dark) each frame a hand-drawn inline SVG illustration offset to bleed off the right edge.",
    whyItWorks:
      "A headless library has no look of its own, so the hero shows four differently styled widgets made from the same primitives; cropping them at the fold reads as a workbench rather than a product screenshot.",
    specs: {
      layout:
        "header 3-column grid; centred hero copy at 7/12 width; widget grid `1fr repeat(4,259px) 1fr` with decorative cells either side; second section max 1036px with a 3-column card grid, 15px gap; plain footer row",
      type: "Cal Sans display, h1 4.25rem/1.02, weight 600; body Inter 18px/1.44 medium at 60% foreground; pillar heading 32px/1.18 tracking 0.02em; card titles 17px semibold",
      colour:
        "white page; h1 filled via background-clip text with #272727 under a 10% white top gradient; cards: #171717-ish dark, light blue, pale yellow, white; pillar cards white with #DEDEDE 15px dot grid, #F8F8F8, and #2A2A2E; rose-500 accents",
      motion:
        "no entrance animation; fan icon spins linearly at a slider-controlled rate; timer status dot pings (1s); the rest is interaction state on the primitives",
    },
    files: [
      {
        path: "docs/src/routes/+page.svelte",
        lines: "95-161",
        url: "https://github.com/huntabyte/bits-ui/blob/a7061b1/docs/src/routes/+page.svelte#L95-L161",
      },
      {
        path: "docs/src/routes/+page.svelte",
        lines: "163-259",
        url: "https://github.com/huntabyte/bits-ui/blob/a7061b1/docs/src/routes/+page.svelte#L163-L259",
      },
      {
        path: "docs/src/routes/+page.svelte",
        lines: "295-409",
        url: "https://github.com/huntabyte/bits-ui/blob/a7061b1/docs/src/routes/+page.svelte#L295-L409",
      },
      {
        path: "docs/src/lib/components/homepage/card-sound.svelte",
        lines: "1-79",
        url: "https://github.com/huntabyte/bits-ui/blob/a7061b1/docs/src/lib/components/homepage/card-sound.svelte#L1-L79",
      },
      {
        path: "docs/src/lib/components/homepage/card-air.svelte",
        lines: "1-114",
        url: "https://github.com/huntabyte/bits-ui/blob/a7061b1/docs/src/lib/components/homepage/card-air.svelte#L1-L114",
      },
      {
        path: "docs/src/lib/components/homepage/card-toggle.svelte",
        lines: "1-183",
        url: "https://github.com/huntabyte/bits-ui/blob/a7061b1/docs/src/lib/components/homepage/card-toggle.svelte#L1-L183",
      },
      {
        path: "docs/src/lib/components/homepage/card-timer.svelte",
        lines: "1-144",
        url: "https://github.com/huntabyte/bits-ui/blob/a7061b1/docs/src/lib/components/homepage/card-timer.svelte#L1-L144",
      },
    ],
    deps: ["bits-ui", "phosphor-svelte", "@sveltejs/kit"],
    extractability: "hard",
    extractabilityWhy:
      "It is Svelte 5, the widgets depend on bits-ui primitives and theme tokens, and the three pillar illustrations are 400-680 line bespoke SVG files that are brand artwork.",
    strip: [
      "Bits UI logo and copy",
      "pillar SVG illustrations",
      "contributor names and avatars in the follow card",
      "Cal Sans display font",
      "announcement pill",
    ],
    image: "/sections/bits-ui-widget-hero.webp",
    card: "/sections/bits-ui-widget-hero.card.webp",
    imageWidth: 1200,
    imageHeight: 1505,
    extracted: null,
  },
  {
    slug: "cloudlet-paint-hero",
    kind: "hero",
    name: "Paint hero: a WebGL colour field driven by the page's own colour picker",
    site: {
      name: "Cloudlet",
      repo: "Meerzus/cloudlet",
      url: "https://cloudlet.dev",
      sha: "297e57d",
      licence: "MIT",
    },
    technique:
      "The hero's background is a WebGL2 fragment shader on a canvas fixed to the window. It samples one long greyscale 'material' image (form, light and grain, no colour) as brightness, and maps that brightness through a 256-entry colour ramp built from the visitor's chosen colour or palette, so the same texture can be any hue; the dark theme reads the ramp upside down. On the right, the kit's real components sit at equal weight: a colour picker panel and a palette row both write the page colour, and the new ramp spreads outward from the control that set it with a noisy edge (`uOrigin`, `uBleed`). A small stable-fluids simulation (128-cell grid, 20 Jacobi pressure iterations, curl 3) writes an offset field that the paint shader reads, so the picture swirls behind the cursor and settles in about 4.5s. A 'calm map' of the copy's line rectangles lifts brightness under the text for contrast. The paint fades into the next section along a ragged airbrush edge (`--paint-edge-bottom: clamp(7rem, 22svh, 13rem)`). The Toaster tile's Send button flies a ghost pill from the tile to the top of the page with the Web Animations API and hands off to the real toast at 72% of the flight.",
    whyItWorks:
      "The headline says the three components work together, and the page proves it: choosing a colour repaints the whole hero and the toaster reports it. Legibility is handled inside the shader instead of with an overlay, so the paint can stay saturated right up to the text.",
    specs: {
      layout:
        "`min-height: 100svh`, pulled up 3.5rem under the header. Inner grid max-width 76rem: copy column (H1 max 11ch, lede max 30rem, component switcher + install command, two buttons) and a parts column with three labelled groups (Toaster, Color picker, Color palette), each max 20rem. A sentinel at 55% of the hero toggles the site's cloud layer once scrolled past.",
      type: "Inter. H1 clamp(2.75rem, 1.6rem + 4.6vw, 5.75rem)/600/-0.045em/0.96, measured 91.84px at 1440. Lede 1.0625rem (1.1875rem on wide)/1.5. Part labels 0.875rem/600. Install command in monospace.",
      colour:
        "Derived at runtime from the picked colour (captured: #9be7a8 green with olive shadows fading to sky blue). Before WebGL starts, a flat fallback: `oklch(from color-mix(in oklch, <colour> 35%, var(--background)) max(l, 0.64) c h)`. Status colours oklch(0.723 0.219 142.136) success, oklch(0.685 0.169 237.323) info, oklch(0.637 0.237 25.331) error.",
      motion:
        "Ramp change spreads from the control's rectangle; slow continuous flow and warp of the texture; cursor stirring via fluid simulation (mouse/trackpad only), sleeping after 4500ms. Toast flight on a critically damped spring (stiffness 170, damping 26) from scale 0.6 to 1, then a 160ms fade. Spinner 800ms linear. Under reduced motion, or without WebGL2, a still frame is drawn on the CPU at 0.5 scale.",
    },
    files: [
      {
        path: "apps/site/src/components/kit/kit-hero.tsx",
        lines: "1-48",
        url: "https://github.com/Meerzus/cloudlet/blob/297e57d/apps/site/src/components/kit/kit-hero.tsx#L1-L48",
      },
      {
        path: "apps/site/src/components/kit/hero-parts.tsx",
        lines: "1-189",
        url: "https://github.com/Meerzus/cloudlet/blob/297e57d/apps/site/src/components/kit/hero-parts.tsx#L1-L189",
      },
      {
        path: "apps/site/src/components/kit/kit.css",
        lines: "9-205",
        url: "https://github.com/Meerzus/cloudlet/blob/297e57d/apps/site/src/components/kit/kit.css#L9-L205",
      },
      {
        path: "apps/site/src/components/kit/toast-flight.ts",
        lines: "1-79",
        url: "https://github.com/Meerzus/cloudlet/blob/297e57d/apps/site/src/components/kit/toast-flight.ts#L1-L79",
      },
      {
        path: "apps/site/src/components/kit/sky-gate.tsx",
        lines: "1-32",
        url: "https://github.com/Meerzus/cloudlet/blob/297e57d/apps/site/src/components/kit/sky-gate.tsx#L1-L32",
      },
      {
        path: "apps/site/src/components/picker/paint-section.tsx",
        lines: "1-123",
        url: "https://github.com/Meerzus/cloudlet/blob/297e57d/apps/site/src/components/picker/paint-section.tsx#L1-L123",
      },
      {
        path: "apps/site/src/components/picker/section-paint.ts",
        lines: "1-471",
        url: "https://github.com/Meerzus/cloudlet/blob/297e57d/apps/site/src/components/picker/section-paint.ts#L1-L471",
      },
      {
        path: "apps/site/src/components/picker/paint-shader.ts",
        lines: "1-137",
        url: "https://github.com/Meerzus/cloudlet/blob/297e57d/apps/site/src/components/picker/paint-shader.ts#L1-L137",
      },
      {
        path: "apps/site/src/components/picker/paint-fluid.ts",
        lines: "1-523",
        url: "https://github.com/Meerzus/cloudlet/blob/297e57d/apps/site/src/components/picker/paint-fluid.ts#L1-L523",
      },
      {
        path: "apps/site/src/components/picker/paint-renderer.ts",
        lines: "1-548",
        url: "https://github.com/Meerzus/cloudlet/blob/297e57d/apps/site/src/components/picker/paint-renderer.ts#L1-L548",
      },
      {
        path: "apps/site/src/components/picker/picker.css",
        lines: "289-316",
        url: "https://github.com/Meerzus/cloudlet/blob/297e57d/apps/site/src/components/picker/picker.css#L289-L316",
      },
      {
        path: "apps/site/src/lib/picker-ramp.ts",
        lines: null,
        url: "https://github.com/Meerzus/cloudlet/blob/297e57d/apps/site/src/lib/picker-ramp.ts",
      },
      {
        path: "apps/site/src/lib/paint-calm.ts",
        lines: "1-122",
        url: "https://github.com/Meerzus/cloudlet/blob/297e57d/apps/site/src/lib/paint-calm.ts#L1-L122",
      },
    ],
    deps: [
      "@cloudlet/toast",
      "lucide-react",
      "(fluid method follows Pavel Dobryakov's MIT WebGL-Fluid-Simulation, rewritten for WebGL 2)",
    ],
    extractability: "hard",
    extractabilityWhy:
      "The paint is roughly 2,300 lines across renderer, shader, fluid simulation, calm maps and a picker-colour provider, plus the material texture images and the kit's own picker, palette and toaster components.",
    strip: [
      "Cloudlet logo, name and '@cloudlet/*' install strings",
      "Hero copy and toast messages",
      "The material texture (public/picker/material-page-*.avif/webp) is the site's own artwork",
      "Inter if a different face is wanted",
    ],
    image: "/sections/cloudlet-paint-hero.webp",
    card: "/sections/cloudlet-paint-hero.card.webp",
    imageWidth: 1200,
    imageHeight: 750,
    extracted: null,
  },
  {
    slug: "ding-toast-playground",
    kind: "hero",
    name: "Single-screen product page where every control fires the real toast library",
    site: {
      name: "Ding",
      repo: "YusufCeng1z/ding",
      url: "https://ding.yusufcengiz.dev",
      sha: "b4f7b0a",
      licence: "MIT",
    },
    technique:
      "The whole page is one 720px column built imperatively in plain TypeScript with a seven-line element helper (no framework at runtime; Astro only serves static HTML for crawlers, which the script replaces). A headline, install row and settings bar sit above five labelled rows of buttons, and every button calls the actual toast API, so the product appears on demand in the position, theme and sound the settings choose. Segmented controls use one indicator element positioned by --x and --w custom properties read from the pressed button's offsetLeft/offsetWidth, with a 'ready' class added two frames after mount so the first placement does not animate and a ResizeObserver to keep it aligned. The install command stacks all variants in one grid cell and cross-fades them so the pill never changes width. An inline SVG mascot split into groups has pupils that follow the pointer (clamped to 15 units, scaled down within 220px) and a click sequence replayed by removing and re-adding a class after a forced reflow.",
    whyItWorks:
      "For a toast library the honest demo is a page of triggers; putting all of them on one screen with the configuration above makes the page the documentation of what the library does.",
    specs: {
      layout:
        "max-width 720px single column; hero text limited to calc(100% - 250px) beside a 230x199px absolutely positioned mascot at >=640px; settings in a grey rounded bar; groups as label column + wrapping button row",
      type: "h1 system-ui clamp(28px, 5.5vw, 38px) / 700 / -0.03em / 1.1; body 15px/1.5; group labels 13px/600 muted; command in ui-monospace 13px",
      colour:
        "white page, near-black ink for primary buttons and toasts, hairline borders, one orange accent in the mascot",
      motion:
        "segmented indicator slides between options; fired buttons flash from ink back to white via a keyframe with only a from state; mascot idle loop 3.6s breathe and sway with a 6.5s blink, entrance 0.9s, click hop 0.8s and bell swing 1.2s; pupil tracking skipped under prefers-reduced-motion",
    },
    files: [
      {
        path: "apps/docs/src/pages/index.astro",
        lines: "1-79",
        url: "https://github.com/YusufCeng1z/ding/blob/b4f7b0a/apps/docs/src/pages/index.astro#L1-L79",
      },
      {
        path: "apps/docs/src/site.ts",
        lines: "108-293",
        url: "https://github.com/YusufCeng1z/ding/blob/b4f7b0a/apps/docs/src/site.ts#L108-L293",
      },
      {
        path: "apps/docs/src/site.ts",
        lines: "10-106",
        url: "https://github.com/YusufCeng1z/ding/blob/b4f7b0a/apps/docs/src/site.ts#L10-L106",
      },
      {
        path: "apps/docs/src/site.css",
        lines: "1-129",
        url: "https://github.com/YusufCeng1z/ding/blob/b4f7b0a/apps/docs/src/site.css#L1-L129",
      },
      {
        path: "apps/docs/src/mascot.ts",
        lines: "1-10",
        url: "https://github.com/YusufCeng1z/ding/blob/b4f7b0a/apps/docs/src/mascot.ts#L1-L10",
      },
    ],
    deps: ["@yusufceng1z/ding (the toast library being demonstrated)"],
    extractability: "moderate",
    extractabilityWhy:
      "Small dependency-free DOM code and one CSS file, but the content is calls into this specific toast library.",
    strip: ["Ding mascot illustration and wordmark", "npm and GitHub counts", "copy"],
    image: "/sections/ding-toast-playground.webp",
    card: "/sections/ding-toast-playground.card.webp",
    imageWidth: 1200,
    imageHeight: 835,
    extracted: null,
  },
  {
    slug: "fancy-rotating-word-hero",
    kind: "hero",
    name: "Rotating-word hero with mouse-parallax demo cards",
    site: {
      name: "Fancy Components",
      repo: "danielpetho/fancy",
      url: "https://fancycomponents.dev",
      sha: "adde0de",
      licence: "MIT",
    },
    technique:
      "A full-viewport section (h-screen, overflow clipped) centres a serif heading whose last word is a TextRotate that cycles 13 words every 3000ms: each word is split into graphemes with Intl.Segmenter, each grapheme is a motion.span inside AnimatePresence mode='wait' entering from y:100% and exiting to y:-120% with a spring (damping 30, stiffness 400), staggered 0.03s from the last character. 'website' and the rotating word share a LayoutGroup with layout animation, so 'website' slides sideways as the word width changes. Around it, five demo cards are absolutely placed and slightly rotated (-4deg to 19deg) inside a Floating container: a useAnimationFrame loop reads a window-level mouse position ref and moves each card by translate3d(mouse * depth * sensitivity / 20) with a 0.05 lerp, using sensitivity -0.5 so cards drift against the cursor at depths 0.5 to 4.",
    whyItWorks:
      "The hero is a working sample of the library: the heading is one of its components, and the cards are hover-to-play videos of four others, linked to their docs.",
    specs: {
      layout:
        "Centred column 250/300/500/700px wide at breakpoints, z-50 over a full-section absolute layer of five cards placed by percentage top/left",
      type: "Calendas Plus 400, text-8xl (96px) at lg, leading-tight, tracking-tight; body Overused Grotesk text-2xl at lg",
      colour:
        "White background, black text, rotating word var(--blue) (blue-700 light, blue-400 dark), CTAs black and blue, cards with shadow-2xl and rounded-xl",
      motion:
        "Heading, lead and buttons fade up 20px (0.2s easeOut, delays 0.3/0.5/0.7s); cards fade in at 0.5 to 1.3s; buttons spring-scale to 1.05 on hover, 0.95 on tap; per-frame lerped parallax; thumbnails swap to looping muted video on hover",
    },
    files: [
      {
        path: "src/components/landing/landing-hero.tsx",
        lines: "13-119",
        url: "https://github.com/danielpetho/fancy/blob/adde0de/src/components/landing/landing-hero.tsx#L13-L119",
      },
      {
        path: "src/components/landing/hero-images.tsx",
        lines: "41-125",
        url: "https://github.com/danielpetho/fancy/blob/adde0de/src/components/landing/hero-images.tsx#L41-L125",
      },
      {
        path: "src/fancy/components/image/parallax-floating.tsx",
        lines: "30-134",
        url: "https://github.com/danielpetho/fancy/blob/adde0de/src/fancy/components/image/parallax-floating.tsx#L30-L134",
      },
      {
        path: "src/fancy/components/text/text-rotate.tsx",
        lines: "195-260",
        url: "https://github.com/danielpetho/fancy/blob/adde0de/src/fancy/components/text/text-rotate.tsx#L195-L260",
      },
      {
        path: "src/fancy/components/text/text-rotate.tsx",
        lines: "350-435",
        url: "https://github.com/danielpetho/fancy/blob/adde0de/src/fancy/components/text/text-rotate.tsx#L350-L435",
      },
      {
        path: "src/components/landing/hover-video.tsx",
        lines: "11-50",
        url: "https://github.com/danielpetho/fancy/blob/adde0de/src/components/landing/hover-video.tsx#L11-L50",
      },
      {
        path: "src/hooks/use-mouse-position-ref.ts",
        lines: "1-43",
        url: "https://github.com/danielpetho/fancy/blob/adde0de/src/hooks/use-mouse-position-ref.ts#L1-L43",
      },
    ],
    deps: ["motion"],
    extractability: "moderate",
    extractabilityWhy:
      "TextRotate and Floating are self-contained library components, but the card layer is fed thumbnails and demo videos from the site's component registry and needs replacement media.",
    strip: [
      "demo thumbnails and videos",
      "Calendas Plus (licensed serif)",
      "Overused Grotesk",
      "word list and copy",
    ],
    image: "/sections/fancy-rotating-word-hero.webp",
    card: "/sections/fancy-rotating-word-hero.card.webp",
    imageWidth: 1200,
    imageHeight: 750,
    extracted: null,
  },
  {
    slug: "flightcn-route-map-hero",
    kind: "hero",
    name: "Split hero with a live route-explorer map that prints its own JSX",
    site: {
      name: "flightcn",
      repo: "ridemountainpig/flightcn",
      url: "https://flightcn.yencheng.dev",
      sha: "5428a36",
      licence: "MIT",
    },
    technique:
      "A two-column grid `lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)]` puts copy, a product switcher and an install command on the left and a card on the right that is a working app: two 3-letter IATA inputs, swap, 'Fly route' and a stop button above a MapLibre map (CARTO Positron style). Submitting validates the codes against the bundled airport table, bumps a `revision` key that remounts `<FlightRoute>`, and a `RouteCamera` child calls `map.fitBounds` over every point of the great-circle arc (padding 70, maxZoom 5, duration 0) so polar routes stay in frame. An aircraft icon travels the arc over 8000ms with its bearing looked up a little ahead on the path. The dark strip at the bottom is a template string built from the same state, so it always shows the exact `<FlightRoute from to ... animate />` line that produces the map above, with a copy button. The map and its library are loaded with `next/dynamic` (`ssr:false`) behind a 510px pulsing placeholder.",
    whyItWorks:
      "The hero's pitch is 'starting with two airport codes', and the demo asks for exactly two airport codes and then shows the one line of code that drew the result. The code strip removes the gap between seeing the demo and knowing how to reproduce it.",
    specs: {
      layout:
        "Grid, items centre, gap 40px (64px at lg), padding-block 80px at lg. Demo card: rounded-2xl, 1px border, shadow `0 12px 48px -20px #1d241c30`, stacked bars (header, form, 370px map, route footer, code strip). Left column: kicker, segmented product switcher, H1 max-w-xl, body max-w-md, CTA row, package-manager tabbed install box max-w-lg.",
      type: "Geist. H1 44/60/76px by breakpoint, weight 500, tracking -0.06em, leading 1.02. Body 16px/28px. Kickers and card chrome in Geist Mono 10px/500, tracking 0.15em (or `tracking-widest`), uppercase, with an 18px 1px orange rule before the kicker.",
      colour:
        "Background #fafaf8; ink #1d241c (the theme's slate-950, a green-tinted near-black); muted text #667160; borders #dfe3db; accent burnt orange #c65d24, route line #b65320; code strip bg #1d241c with orange-200 #f0cda6 text.",
      motion:
        "Two `.hero-entry` columns fade in and rise 8px over 500ms cubic-bezier(0.23, 1, 0.32, 1), the second delayed 60ms. Switching product replays a 250ms `demo-swap`. Aircraft animates along the arc via requestAnimationFrame for 8000ms, disabled under prefers-reduced-motion (button also disabled). Buttons scale to 0.97 on :active over 160ms.",
    },
    files: [
      {
        path: "src/components/home/hero-section.tsx",
        lines: "1-94",
        url: "https://github.com/ridemountainpig/flightcn/blob/5428a36/src/components/home/hero-section.tsx#L1-L94",
      },
      {
        path: "src/components/home/hero-route-demo.tsx",
        lines: "1-229",
        url: "https://github.com/ridemountainpig/flightcn/blob/5428a36/src/components/home/hero-route-demo.tsx#L1-L229",
      },
      {
        path: "src/app/globals.css",
        lines: "252-274",
        url: "https://github.com/ridemountainpig/flightcn/blob/5428a36/src/app/globals.css#L252-L274",
      },
      {
        path: "src/app/globals.css",
        lines: "323-331",
        url: "https://github.com/ridemountainpig/flightcn/blob/5428a36/src/app/globals.css#L323-L331",
      },
      {
        path: "src/app/globals.css",
        lines: "429-447",
        url: "https://github.com/ridemountainpig/flightcn/blob/5428a36/src/app/globals.css#L429-L447",
      },
      {
        path: "src/registry/flight.tsx",
        lines: "303-310",
        url: "https://github.com/ridemountainpig/flightcn/blob/5428a36/src/registry/flight.tsx#L303-L310",
      },
      {
        path: "src/registry/flight.tsx",
        lines: "1600-1760",
        url: "https://github.com/ridemountainpig/flightcn/blob/5428a36/src/registry/flight.tsx#L1600-L1760",
      },
      {
        path: "src/components/home/install-command-copy.tsx",
        lines: "1-78",
        url: "https://github.com/ridemountainpig/flightcn/blob/5428a36/src/components/home/install-command-copy.tsx#L1-L78",
      },
    ],
    deps: [
      "maplibre-gl",
      "@turf/great-circle",
      "@turf/bearing",
      "framer-motion",
      "lucide-react",
      "next (next/dynamic)",
    ],
    extractability: "moderate",
    extractabilityWhy:
      "The hero and demo files are about 320 lines, but the demo needs the registry's `flight.tsx` (2,100 lines), the `Map` wrapper, the airport table and a hosted basemap style.",
    strip: [
      "flightcn name, plane logo and '@flightcn/flight' install string",
      "Hero copy",
      "CARTO/OpenStreetMap basemap (keep attribution or replace the tile source)",
      "Airport dataset if not needed",
    ],
    image: "/sections/flightcn-route-map-hero.webp",
    card: "/sections/flightcn-route-map-hero.card.webp",
    imageWidth: 1200,
    imageHeight: 644,
    extracted: null,
  },
  {
    slug: "ghostty-terminal-hero",
    kind: "hero",
    name: "Centered terminal window playing a 235-frame ASCII ghost animation",
    site: {
      name: "Ghostty",
      repo: "ghostty-org/website",
      url: "https://ghostty.org",
      sha: "14e7b54",
      licence: "MIT",
    },
    technique:
      'At build time a server component reads `terminals/home/animation_frames/frame_001..235.txt`. Each file is 41 rows of 100-column ASCII, with `<span class="b">` wrapping the characters that should take the brand color. The frames are passed to the client as string arrays. An `AnimationManager` class runs one `requestAnimationFrame` loop that accumulates elapsed time and advances the frame index once per 31ms (≈32fps), catching up with a `while (delta >= frameTime)` loop. It starts at frame 16, pauses on window blur and resumes on focus, and doesn\'t run at all under `prefers-reduced-motion`. Each line is injected with `dangerouslySetInnerHTML` inside a `pre-wrap` mono block. The window is sized purely in CSS from character metrics: `width: calc(var(--columns) * var(--content-character-width) + 2*padding + 2px)`, with height derived the same way from rows, and the font tier (xtiny 6px, tiny 10px, small 12px) is chosen from whichever of viewport width or height is smaller. The chrome switches between macOS traffic lights and Adwaita buttons based on the user agent. A Konami-code listener toggles 240fps.',
    whyItWorks:
      "For a terminal emulator, a terminal window running animation is the product shown in its own medium. The ASCII ghost stands in for a logo, and the only other elements are one sentence and two buttons, so there is nothing else to compete with it.",
    specs: {
      layout:
        "A full-viewport flex column, vertically and horizontally centered: the terminal window (100 cols plus 20 cols of whitespace padding at >950px, by 41 rows), then a centered tagline, then two buttons with a 20px gap",
      type: "Pretendard (variable) for UI at 14px/300; terminal content JetBrains Mono at 12px with a 7.2px char width and 16.6px line height (small tier); title 14px",
      colour:
        "Page #0F0F11 (--gray-0); window border #4C4C50; ASCII text #c3c3c4 (--gray-6); brand-colored glyphs #3551F3; traffic lights #ff605c, #ffbd44, #00ca4e; tagline #959597; Download button has a brand-blue border",
      motion:
        "A rAF-driven frame loop at 31ms per frame through 235 frames, looping; paused on blur; disabled under reduced motion",
    },
    files: [
      {
        path: "src/app/page.tsx",
        lines: "1-16",
        url: "https://github.com/ghostty-org/website/blob/14e7b54/src/app/page.tsx#L1-L16",
      },
      {
        path: "src/app/terminal-data.tsx",
        lines: "1-53",
        url: "https://github.com/ghostty-org/website/blob/14e7b54/src/app/terminal-data.tsx#L1-L53",
      },
      {
        path: "src/app/HomeContent.tsx",
        lines: "1-100",
        url: "https://github.com/ghostty-org/website/blob/14e7b54/src/app/HomeContent.tsx#L1-L100",
      },
      {
        path: "src/app/home-content.module.css",
        lines: "1-30",
        url: "https://github.com/ghostty-org/website/blob/14e7b54/src/app/home-content.module.css#L1-L30",
      },
      {
        path: "src/components/animated-terminal/index.tsx",
        lines: "1-143",
        url: "https://github.com/ghostty-org/website/blob/14e7b54/src/components/animated-terminal/index.tsx#L1-L143",
      },
      {
        path: "src/components/terminal/index.tsx",
        lines: "1-150",
        url: "https://github.com/ghostty-org/website/blob/14e7b54/src/components/terminal/index.tsx#L1-L150",
      },
      {
        path: "src/components/terminal/Terminal.module.css",
        lines: "1-165",
        url: "https://github.com/ghostty-org/website/blob/14e7b54/src/components/terminal/Terminal.module.css#L1-L165",
      },
      {
        path: "terminals/home/animation_frames/frame_001.txt",
        lines: null,
        url: "https://github.com/ghostty-org/website/blob/14e7b54/terminals/home/animation_frames/frame_001.txt",
      },
    ],
    deps: ["classnames", "lucide-react (Adwaita icons only)"],
    extractability: "clean",
    extractabilityWhy:
      "The animation loop and terminal frame are plain React plus CSS modules with no external runtime; you only need your own frame text files and the few gray/brand CSS variables.",
    strip: [
      "Ghostty ghost ASCII frames (brand art)",
      "'👻 Ghostty' window title and tagline",
      "Pretendard and JetBrains Mono are OFL-licensed and can be kept, but they are part of the brand",
    ],
    image: "/sections/ghostty-terminal-hero.webp",
    card: "/sections/ghostty-terminal-hero.card.webp",
    imageWidth: 1200,
    imageHeight: 750,
    extracted: "terminal-ascii-hero",
  },
  {
    slug: "glasscn-glass-pill-hero",
    kind: "hero",
    name: "Editorial hero with draggable refractive glass pill",
    site: {
      name: "glasscn",
      repo: "kostyniuk/glasscn-components",
      url: "https://glasscn-components.vercel.app",
      sha: "15aa500",
      licence: "MIT",
    },
    technique:
      "Two-column grid (lg:grid-cols-[1fr_1.2fr]): left a huge wordmark on a skewed lime highlight block (absolute span scale-x-110 scale-y-90 -skew-y-1) above an all-caps display heading, right a GlassCard showing a sample form. Both the card and a draggable 128px pill use LiquidGlass, which builds a displacement map on a canvas from the element's rounded-rect signed distance field (outward normal in R/G, magnitude 1 - convexSquircle(t) across a bezel of 0.34 of the half-size), encodes it as PNG, and applies it via backdrop-filter: url(#filter) with feImage + feDisplacementMap. Chromium only; other browsers get blur+saturate. The pill follows pointer drags through a rAF lerp at 0.2 per frame, clamped to the left column, and sits over the wordmark so the letters visibly bend under it.",
    whyItWorks:
      "The draggable lens over high-contrast black-on-lime type shows the refraction effect directly, which is the product's whole point, instead of describing it.",
    specs: {
      layout:
        "max-w-[1600px], px-6 lg:px-12, py-24; 2-col grid with gap-8/16; second row below a border-t with CTAs left and a glass install panel right; small mono tick marks at the far right edge",
      type: "Wordmark Righteous clamp(4rem,12vw,10rem); 'LIQUID GLASS' Righteous clamp(2rem,12vw,4rem) leading .85 tracking -0.02em; body Inter 15px black/60 and 13px black/50; card title 2xl semibold",
      colour:
        "Lime highlight via bg-accent-green token; black text; card border black/10 with shadow 0 24px 90px -48px rgba(0,0,0,.55); glass rim gradients white .25 / black .2; page background is a fixed photo (light-bg.jpg) plus 60px grid and a circle-pattern SVG at 6%",
      motion: "Pill drag lerp 0.2 per frame; no entrance animation",
    },
    files: [
      {
        path: "app/page.tsx",
        lines: "36-243",
        url: "https://github.com/kostyniuk/glasscn-components/blob/15aa500/app/page.tsx#L36-L243",
      },
      {
        path: "components/home/hero-glass-pill.tsx",
        lines: "14-132",
        url: "https://github.com/kostyniuk/glasscn-components/blob/15aa500/components/home/hero-glass-pill.tsx#L14-L132",
      },
      {
        path: "components/ui/glasscn/liquid-glass.tsx",
        lines: "47-276",
        url: "https://github.com/kostyniuk/glasscn-components/blob/15aa500/components/ui/glasscn/liquid-glass.tsx#L47-L276",
      },
      {
        path: "components/ui/glasscn/glass-card.tsx",
        lines: "14-42",
        url: "https://github.com/kostyniuk/glasscn-components/blob/15aa500/components/ui/glasscn/glass-card.tsx#L14-L42",
      },
      {
        path: "components/ui/highlight-text.tsx",
        lines: "1-35",
        url: "https://github.com/kostyniuk/glasscn-components/blob/15aa500/components/ui/highlight-text.tsx#L1-L35",
      },
      {
        path: "components/app-background.tsx",
        lines: "1-60",
        url: "https://github.com/kostyniuk/glasscn-components/blob/15aa500/components/app-background.tsx#L1-L60",
      },
    ],
    deps: ["lucide-react"],
    extractability: "moderate",
    extractabilityWhy:
      "LiquidGlass is self-contained, but the refraction only renders in Chromium and the look depends on a photo background behind it.",
    strip: [
      "glasscn wordmark",
      "avatar and author name",
      "light-bg.jpg / dark-bg.jpg glass ribbon photos",
      "GitHub repo copy",
      "Righteous display font if a different voice is wanted",
    ],
    image: "/sections/glasscn-glass-pill-hero.webp",
    card: "/sections/glasscn-glass-pill-hero.card.webp",
    imageWidth: 1200,
    imageHeight: 859,
    extracted: null,
  },
  {
    slug: "hextaui-live-block-hero",
    kind: "hero",
    name: "Centered hero over an ink-to-orange radial gradient, with a tabbed live-block stage",
    site: {
      name: "HextaUI",
      repo: "preetsuthar17/hextaui",
      url: "https://hextaui.com",
      sha: "6896c83",
      licence: "MIT",
    },
    technique:
      "The background is one absolutely positioned 56rem span: a `radial-gradient(in oklab 201.67% 105.6% at 50% -6.34%, ...)` with 12 stops that go from brand ink (oklch 0.182 0.044 327) through navy-magenta to orange (oklch 0.703 0.198 43) and then mix toward the page background in 6% steps, plus a stepped `mask-image: linear-gradient(#000 64%, ... transparent 100%)`. Because the mask fades the band out, there is no hard bottom edge. A second span draws two hairline vertical rules at `oklch(1 0 0 / 14%)` that line up with the 80rem frame width and are masked off by 78%. Under the copy, a `role=tablist` switcher (keyboard nav with Arrow, Home and End keys, plus RTL handling) loads each Pro block into an iframe. A tab's iframe mounts only once that tab has been visited, and only after the stage scrolls into view (`useInViewOnce`). On small screens the iframe is drawn at 125% and scaled by 0.8. The intro runs once per session: an inline script sets `data-hero-reveal` on `<html>`, keyed off sessionStorage. The headline, lede and CTA play `hero-reveal` (opacity 0, blur 10px, translateY 20%) with staggered `--reveal-delay` values of 0.4s, 0.6s and 0.7s. Then the frame fades in, and a 110deg white `hero-frame-shine` sweeps across it via background-position before the iframe content fades in at 1.3s.",
    whyItWorks:
      "The dark-to-orange gradient puts white headline type on high contrast and then hands off to the white product frame, so the hero copy and the live demo read as one unit. The live, clickable block below the CTA does the persuading that a screenshot would otherwise have to do.",
    specs: {
      layout:
        "Centered single column, max-w-215 for the copy, then a max-w-252 frame (p-2, radius 2xl plus 8px) with a centered pill tablist and a 600px-tall (sm) iframe panel; a caption row below shows the block title and an 'Open block' link",
      type: "Inter 600, 56px/1.04 (40px under 40rem), tracking -0.04em, white; lede 18px/28px at weight 500, white/85; CTA 14px at weight 500",
      colour:
        "Gradient stops: --brand-ink oklch(0.182 0.044 327.2), --brand-navy oklch(0.328 0.102 354.4), --brand oklch(0.703 0.198 43.4), fading to --background. CTA is a #fff fill with brand-ink text; tabs sit on a muted track and the selected tab has a background fill plus a hairline ring",
      motion:
        "One-time intro, keyed per session: hero-reveal is 1s with cubic-bezier(0.25,0.1,0.25,1) and staggered delays; the frame fades over 0.5s from 0.2s; the shine sweeps for 1.5s from 0.6s; content fades in over 1.5s from 1.3s. Under reduced motion all of this becomes a 200ms fade. Tab switches change color and background over 150ms; iframes fade to opacity 1 over 300ms on load",
    },
    files: [
      {
        path: "app/page.tsx",
        lines: "40-89",
        url: "https://github.com/preetsuthar17/hextaui/blob/6896c83/app/page.tsx#L40-L89",
      },
      {
        path: "components/site/home-preview.tsx",
        lines: "185-326",
        url: "https://github.com/preetsuthar17/hextaui/blob/6896c83/components/site/home-preview.tsx#L185-L326",
      },
      {
        path: "components/site/hero-actions.tsx",
        lines: "28-54",
        url: "https://github.com/preetsuthar17/hextaui/blob/6896c83/components/site/hero-actions.tsx#L28-L54",
      },
      {
        path: "lib/hero-reveal.ts",
        lines: "1-5",
        url: "https://github.com/preetsuthar17/hextaui/blob/6896c83/lib/hero-reveal.ts#L1-L5",
      },
      {
        path: "components/site/use-in-view-once.ts",
        lines: "1-79",
        url: "https://github.com/preetsuthar17/hextaui/blob/6896c83/components/site/use-in-view-once.ts#L1-L79",
      },
      {
        path: "app/globals.css",
        lines: "667-717",
        url: "https://github.com/preetsuthar17/hextaui/blob/6896c83/app/globals.css#L667-L717",
      },
      {
        path: "app/globals.css",
        lines: "1143-1205",
        url: "https://github.com/preetsuthar17/hextaui/blob/6896c83/app/globals.css#L1143-L1205",
      },
      {
        path: "app/globals.css",
        lines: "1273-1364",
        url: "https://github.com/preetsuthar17/hextaui/blob/6896c83/app/globals.css#L1273-L1364",
      },
      {
        path: "app/globals.css",
        lines: "1394-1432",
        url: "https://github.com/preetsuthar17/hextaui/blob/6896c83/app/globals.css#L1394-L1432",
      },
      {
        path: "app/globals.css",
        lines: "1663-1693",
        url: "https://github.com/preetsuthar17/hextaui/blob/6896c83/app/globals.css#L1663-L1693",
      },
      {
        path: "app/globals.css",
        lines: "1709-1765",
        url: "https://github.com/preetsuthar17/hextaui/blob/6896c83/app/globals.css#L1709-L1765",
      },
    ],
    deps: [],
    extractability: "moderate",
    extractabilityWhy:
      "The gradient, mask and reveal CSS lift out cleanly, but the stage depends on iframe routes (`/preview/blocks/*`), the Pro block catalog, i18n helpers (`t`, `useChrome`), analytics links and the site's oklch token set.",
    strip: [
      "HextaUI wordmark and logo",
      "Headline and lede copy, '$79 / 30-day refund' pricing line",
      "Pro block iframes (paid content) and their names",
      "Brand oklch palette values if reused as-is",
    ],
    image: "/sections/hextaui-live-block-hero.webp",
    card: "/sections/hextaui-live-block-hero.card.webp",
    imageWidth: 1200,
    imageHeight: 1103,
    extracted: null,
  },
  {
    slug: "honestui-switch-hero",
    kind: "hero",
    name: "Headline switch that floods a halftone WebGL sea",
    site: {
      name: "Honest UI",
      repo: "honestui/honestui",
      url: "https://honestui.com",
      sha: "89235f05d558b8bb236fcce0663137b5cc0d747d",
      licence: "MIT",
    },
    technique:
      "The 'oo' in 'Good' is the library's real Switch, sized in em (1.16em x 0.542em, knob 0.386em) so it sits in the line like two letters; toggling it sets data-dry on the hero. A registered CSS custom property --reveal (@property <number>) transitions 0<->1 (1500ms cubic-bezier(.3,0,.1,1) in, 720ms out), and a WebGL2 fragment shader reads it every frame to flood the background out from the knob's measured position (--from-x/--from-y via ResizeObserver) cell by cell in 4x4 Bayer dither order. The sea itself is a halftone: one dot per 5px cell whose radius follows coverage (3.75*sqrt(c)), with three summed sines for swell, value noise for clumps, a 7px-cell wave-equation heightfield the pointer pushes (SPEED 230, DRAG 1.9), and a server-rendered DitherWave as the first-paint fallback until the canvas goes live. Ink colours (--on-sea etc.) are registered properties too, so they transition when the sea drains and the page goes 'dry'.",
    whyItWorks:
      "The brand claim ('good interfaces') is demonstrated by the headline itself being a working component whose state drives the whole page's colour scheme, and a <code> annotation beside the second line shows the live checked={true|false} value.",
    specs: {
      layout:
        "Full-bleed blue hero; copy column max-width var(--measure) with 132px top padding; two nowrap headline lines; below, a bar with a two-line lede left and Get started + install-command pill right.",
      type: "Geist, weight 470, letter-spacing -0.052em, line-height 0.96, font-size var(--title) (very large display); lede Geist 20px/29px; code annotation Geist Mono at 0.11em.",
      colour:
        "--sea #2563ff, --sea-deep = color-mix(#2563ff 82%, #000), ink #fff; dry state swaps ink to the neutral foreground tokens.",
      motion:
        "Words rise from a clip-path inset mask (rise-word keyframe, translate 0 112%). Switch knob translate/scale 420ms cubic-bezier(.34,1.36,.5,1). --reveal flood 1500ms / drain 720ms; splash rings from the knob in-shader; swell grows in with 1-exp(-t*0.6); hero sea lifts with scroll (scrollY*0.16, max 130). Canvas is skipped under prefers-reduced-motion and paused off-screen via IntersectionObserver.",
    },
    files: [
      {
        path: "components/landing/hero.tsx",
        lines: "1-68",
        url: "https://github.com/honestui/honestui/blob/89235f05d558b8bb236fcce0663137b5cc0d747d/components/landing/hero.tsx#L1-L68",
      },
      {
        path: "components/landing/tide.tsx",
        lines: "1-88",
        url: "https://github.com/honestui/honestui/blob/89235f05d558b8bb236fcce0663137b5cc0d747d/components/landing/tide.tsx#L1-L88",
      },
      {
        path: "components/landing/tide-canvas.tsx",
        lines: "1-524",
        url: "https://github.com/honestui/honestui/blob/89235f05d558b8bb236fcce0663137b5cc0d747d/components/landing/tide-canvas.tsx#L1-L524",
      },
      {
        path: "components/landing/landing.module.css",
        lines: "50-54",
        url: "https://github.com/honestui/honestui/blob/89235f05d558b8bb236fcce0663137b5cc0d747d/components/landing/landing.module.css#L50-L54",
      },
      {
        path: "components/landing/landing.module.css",
        lines: "842-1000",
        url: "https://github.com/honestui/honestui/blob/89235f05d558b8bb236fcce0663137b5cc0d747d/components/landing/landing.module.css#L842-L1000",
      },
      {
        path: "components/landing/landing.module.css",
        lines: "4935-4980",
        url: "https://github.com/honestui/honestui/blob/89235f05d558b8bb236fcce0663137b5cc0d747d/components/landing/landing.module.css#L4935-L4980",
      },
    ],
    deps: ["honestui (local package: DitherWave shader, Switch)", "@base-ui/react"],
    extractability: "hard",
    extractabilityWhy:
      "The effect spans a 524-line raw WebGL2 shader + wave simulation, registered @property animations in a 5k-line CSS module and the library's Switch, though everything is in-repo and self-contained.",
    strip: [
      "Honest UI wordmark and headline copy",
      "install command text",
      "Geist (OFL, fine to keep but swap if desired)",
    ],
    image: "/sections/honestui-switch-hero.webp",
    card: "/sections/honestui-switch-hero.card.webp",
    imageWidth: 1200,
    imageHeight: 719,
    extracted: null,
  },
  {
    slug: "hyper-elements-pipeline-hero",
    kind: "hero",
    name: "Code card to engine to 3D stacked output deck",
    site: {
      name: "Hyper Elements",
      repo: "hyper-elements/hyper-elements",
      url: "https://hyperelements.dev",
      sha: "6ce30bb5d8907aab2ebe455f483ad7a575a54ae9",
      licence: "MIT",
    },
    technique:
      "Below a centred headline, a 'prism' stage lays out a dark code card, a central engine mark and a deck of four output cards (email, web page, PDF, image) rendered as real iframes/images. The deck uses data-pos 0-3 on each card with preserve-3d transforms (e.g. pos 1: translate3d(70u,-26u,-140u) rotateY(-24deg), brightness .6; pos 3: translate3d(180u,-66u,-380u) rotateY(-34deg), opacity .3) inside perspective 1800u, where --u is a clamped viewport-derived unit. Every 4200ms (or on tab click) the deck rotates, the matching beam path gets class hot, and the code card's tokens (Email/Page/Document/Canvas, render/renderPdf/renderImage, output name) are swapped with a 12-frame random-glyph scramble; SVG beams are cubic paths measured between the real card/engine/deck positions with an animated dash (4 10, dashoffset -28 over 1.2s). Pointer movement tilts the whole stage up to ±6deg/±8deg.",
    whyItWorks:
      "One input visibly fans out into four real outputs, and the code literally rewrites itself to match the selected output, which explains the product's one-source-many-targets idea without text.",
    specs: {
      layout:
        "Centred hero (pill, 2-line display headline, lede max 60ch, CTA + install command), then the prism: grid 330u | 1fr over a 1152u-wide stage with the engine between.",
      type: "Geist 600, clamp(40px, min(6.6vw,7.3vh), 100px) (measured 65.7px), tracking -0.055em, line-height 0.98; second line in --text-3 grey; lede Geist ~19px; code Geist Mono.",
      colour:
        "Monochrome: near-black/white text, #6e6e6e accent line, dark code card; colour comes only from the rendered outputs.",
      motion:
        "Deck reorders with transform 0.75s cubic-bezier(.2,.75,.15,1) plus opacity/filter 0.6s; engine rings breathe 3.2s and spin 26s/7s; logo kick 0.6s on change; tab progress bar fills linearly over 4.2s and pauses on hover; reduced motion disables all.",
    },
    files: [
      {
        path: "apps/website/src/pages/index.astro",
        lines: "43-56",
        url: "https://github.com/hyper-elements/hyper-elements/blob/6ce30bb5d8907aab2ebe455f483ad7a575a54ae9/apps/website/src/pages/index.astro#L43-L56",
      },
      {
        path: "apps/website/src/pages/index.astro",
        lines: "250-254",
        url: "https://github.com/hyper-elements/hyper-elements/blob/6ce30bb5d8907aab2ebe455f483ad7a575a54ae9/apps/website/src/pages/index.astro#L250-L254",
      },
      {
        path: "apps/website/src/components/Prism.astro",
        lines: "1-417",
        url: "https://github.com/hyper-elements/hyper-elements/blob/6ce30bb5d8907aab2ebe455f483ad7a575a54ae9/apps/website/src/components/Prism.astro#L1-L417",
      },
      {
        path: "apps/website/src/styles/global.css",
        lines: "195-200",
        url: "https://github.com/hyper-elements/hyper-elements/blob/6ce30bb5d8907aab2ebe455f483ad7a575a54ae9/apps/website/src/styles/global.css#L195-L200",
      },
    ],
    deps: [],
    extractability: "moderate",
    extractabilityWhy:
      "Vanilla Astro + script + scoped CSS with no dependencies, but the outputs come from build-time rendered templates (lib/examples) that would need replacing.",
    strip: [
      "Hyper Elements logo",
      "template outputs (Tarn, Casa Albero, Pell Ashby, Gridline designs)",
      "install command",
    ],
    image: "/sections/hyper-elements-pipeline-hero.webp",
    card: "/sections/hyper-elements-pipeline-hero.card.webp",
    imageWidth: 1200,
    imageHeight: 730,
    extracted: null,
  },
  {
    slug: "interior-plank-floor-hero",
    kind: "hero",
    name: "Centred hero on a perspective plank floor",
    site: {
      name: "Interior",
      repo: "ddoemonn/interior",
      url: "https://interior.dev",
      sha: "51e457b",
      licence: "MIT",
    },
    technique:
      "A centred text block sits over .hero-floor, an absolute layer covering the bottom 70% of the section at width 100cqw (the .landing-panel ancestor sets container-type: inline-size). Its ::before is oversized (inset -40% -70% 0) and tipped back with perspective(900px) rotateX(71deg) from the bottom edge; the background is a repeating-linear-gradient of 128px planks with 2px seams, plus one accent plank (#0f6fff) placed with round(down, 120cqw + 250px, 128px) so it lands exactly on the plank grid. The fade is a mask-image on the tilted plane itself (black to transparent over 0 to 88%), so it thins with distance instead of being cut. The section uses clip-path: inset(0 -100vw) so the floor can extend past the 900px column horizontally but never leaks vertically.",
    whyItWorks:
      "One quiet 3D surface gives the plain type a place to stand and introduces the blue accent without any illustration, and it is all CSS so it costs nothing at runtime.",
    specs: {
      layout:
        "Single centred column max 900px, heading max 22ch, body max 46ch; section py-24 (sm:py-56 = 224px)",
      type: "Inter 500, clamp(40px, 6.2vw, 72px), leading 1.06, tracking -0.045em, text-balance; body 17px leading 1.65",
      colour:
        "White (#fff) / black in dark; ink #171717, ink-2 #4c4c4c, ink-3 #7d7d7d; planks #fafafa with #dcdcdc seams (dark #0c0c0c / #333); accent #0f6fff",
      motion:
        "None on the floor; buttons translateY(1px) on :active (0.12s cubic-bezier(0.23,1,0.32,1)); GitHub star icon fills yellow (#EAB308) on hover over 150ms",
    },
    files: [
      {
        path: "app/page.tsx",
        lines: "76-181",
        url: "https://github.com/ddoemonn/interior/blob/51e457b/app/page.tsx#L76-L181",
      },
      {
        path: "app/globals.css",
        lines: "551-597",
        url: "https://github.com/ddoemonn/interior/blob/51e457b/app/globals.css#L551-L597",
      },
      {
        path: "app/globals.css",
        lines: "348-350",
        url: "https://github.com/ddoemonn/interior/blob/51e457b/app/globals.css#L348-L350",
      },
      {
        path: "app/globals.css",
        lines: "155-163",
        url: "https://github.com/ddoemonn/interior/blob/51e457b/app/globals.css#L155-L163",
      },
      {
        path: "app/globals.css",
        lines: "279-286",
        url: "https://github.com/ddoemonn/interior/blob/51e457b/app/globals.css#L279-L286",
      },
    ],
    deps: [],
    extractability: "clean",
    extractabilityWhy:
      "Pure CSS on one span plus Tailwind markup; needs a container-type ancestor and a browser with CSS round().",
    strip: ["21st.dev and OrcDev feature links", "GitHub star fetch", "product copy"],
    image: "/sections/interior-plank-floor-hero.webp",
    card: "/sections/interior-plank-floor-hero.card.webp",
    imageWidth: 1200,
    imageHeight: 788,
    extracted: "plank-floor-hero",
  },
  {
    slug: "keyframery-live-board-hero",
    kind: "hero",
    name: "Hero with self-performing verb and a board of six live components",
    site: {
      name: "Keyframery",
      repo: "keyframery/keyframery",
      url: "https://keyframery.com",
      sha: "b30fb4d",
      licence: "MIT",
    },
    technique:
      "Centred headline over a three-layer backdrop: a 760px navy linear-gradient, a public-domain horizon photo masked in from the top (mask-image linear-gradient transparent to #000 at 22%), and a fade to the page colour #050608. The second headline line swaps one verb every 2200ms (slide, grow, unfold, rise, roll, drop); each verb has its own CSS keyframe chosen by a data-w attribute, and the inline-block slot transitions its width (500ms cubic-bezier(0.22,1,0.36,1)) to widths measured from hidden copies after document.fonts.ready, so the line re-centres. The real h1 is sr-only plain text; the animated copy is aria-hidden. Below, a glass-framed 3x2 grid (gap-px over a white/7% background for hairlines) renders six real library components, each auto-played by a script that dispatches synthetic click/pointer/key events and zoom-fitted to its 360px cell via ResizeObserver; a segmented control in the frame's title bar changes the motion style for the whole page.",
    whyItWorks:
      "The headline demonstrates the product's vocabulary of motion instead of describing it, and the board lets the visitor operate real components before scrolling, so the hero doubles as the demo.",
    specs: {
      layout:
        "max-w 1200px, centred column, pt 160px; board is a 28-36px radius frame with p-3 around a md:grid-cols-3 grid of 360px cells; logo row beneath",
      type: "Display font (measured Inter) 76px / 600 / -0.035em / leading 1.06, second line at white/75; body Geist 18px white/80; facts row 13px/500",
      colour:
        "page #050608; sky #000510 -> #011636 -> #012245; cells #0a0b0f with radial rgb(70 110 220 / .16) top glow; primary button white -> #d9d6cf gradient with inset top highlight; glass button rgb(30 40 70 / .55) + backdrop-blur 12px",
      motion:
        "verb in: 620ms cubic-bezier(0.22,1,0.36,1), per-verb transform/blur start state; verb out: 380ms cubic-bezier(0.4,0,1,1); slot width 500ms; board rises 24px over 900ms; rotation pauses off screen (IntersectionObserver) and is disabled under prefers-reduced-motion",
    },
    files: [
      {
        path: "site/components/landing/sections.tsx",
        lines: "37-97",
        url: "https://github.com/keyframery/keyframery/blob/b30fb4d/site/components/landing/sections.tsx#L37-L97",
      },
      {
        path: "site/components/landing/hero-title.tsx",
        lines: "1-111",
        url: "https://github.com/keyframery/keyframery/blob/b30fb4d/site/components/landing/hero-title.tsx#L1-L111",
      },
      {
        path: "site/components/landing/scenes.tsx",
        lines: "57-117",
        url: "https://github.com/keyframery/keyframery/blob/b30fb4d/site/components/landing/scenes.tsx#L57-L117",
      },
      {
        path: "site/components/demo.tsx",
        lines: "20-103",
        url: "https://github.com/keyframery/keyframery/blob/b30fb4d/site/components/demo.tsx#L20-L103",
      },
      {
        path: "src/lib/autoplay.ts",
        lines: "1-58",
        url: "https://github.com/keyframery/keyframery/blob/b30fb4d/src/lib/autoplay.ts#L1-L58",
      },
      {
        path: "app/globals.css",
        lines: "409-540",
        url: "https://github.com/keyframery/keyframery/blob/b30fb4d/app/globals.css#L409-L540",
      },
      {
        path: "app/globals.css",
        lines: "599-703",
        url: "https://github.com/keyframery/keyframery/blob/b30fb4d/app/globals.css#L599-L703",
      },
    ],
    deps: ["lucide-react", "next/image", "@ui-sdk/react (the demos)"],
    extractability: "moderate",
    extractabilityWhy:
      "The headline rotator and backdrop CSS lift out cleanly; the live board depends on the site's DemoFrame/autoplay system and the library's own component demos.",
    strip: [
      "Keyframery wordmark and copy",
      "NASA horizon photo (public domain, but replace for a different brand)",
      "'Works with' tool logos",
      "demo content inside the six components",
    ],
    image: "/sections/keyframery-live-board-hero.webp",
    card: "/sections/keyframery-live-board-hero.card.webp",
    imageWidth: 1200,
    imageHeight: 1403,
    extracted: null,
  },
  {
    slug: "liquid-glass-slide-hero",
    kind: "hero",
    name: "Minimal hero with WebGL glass slide-to-confirm that turns the page",
    site: {
      name: "Liquid Glass",
      repo: "bilalgursen/liquid-glass",
      url: "https://liquidglass.onemorethink.dev",
      sha: "d707245",
      licence: "MIT",
    },
    technique:
      "The hero is just a one-line h1, a subtitle and a GlassSlideToConfirm (size xl) whose thumb is a WebGL2 liquid-glass lens. A shared engine (one WebGL2 context for every glass surface, copied into each surface's own 2D canvas) refracts a Canvas2D snapshot of the DOM behind it (dom-snapshot paints backgrounds, borders, text, SVG and images), and spring physics stretch the thumb with drag speed while the label shimmers. pullPage() makes the page lean toward the slider as it is pulled; on confirm, sweepPage() preloads the docs route, uses the View Transitions API to hold the old page as a picture, and crosses it with a ring-shaped colour wave from the slider's centre (a port of glimm's band and Jakub Antalik's Distortion Waves) before revealing the new page. Without WebGL2, View Transitions or with reduced motion, it shows the check for 520ms and navigates. Text enters once per session with a rise-in keyframe (opacity, blur 10px, translateY 20%) staggered at 0.4/0.6/0.75s.",
    whyItWorks:
      "Making the single CTA the product demo, and having it physically carry the visitor into the docs, turns navigation into the proof of what the library does. Everything else on the screen is kept plain so the one glass element stands out.",
    specs: {
      layout:
        "Centered column between vertical frame rails, min-h max(560px, 100svh - band), pt-28/32 pb-20/24; slider max-w-sm with an invisible padding box (px-20 pb-28) so the leaning page does not clip the thumb's shadow",
      type: "Cal Sans 400, clamp(46px,7.2vw,104px), leading 1.0, tracking -0.015em, nowrap from sm; subtitle Geist 19px muted, max-w-[40ch]",
      colour:
        "Near-white page (bg-background), black heading, muted grey subtitle; neutral grey track; frosted white thumb at rest; colour only appears in the sweep wave",
      motion:
        "Entrance rise-in 1s cubic-bezier(0.25,0.1,0.25,1) once per session; thumb springs and squash; page lean while pulling; sweep gather 1500ms, snap 700ms, ripple run 900ms, wave ~2.7s with landing-turn overrides (edge 30, tones .15, linger .3, sink 1, beat 380ms)",
    },
    files: [
      {
        path: "src/routes/{-$locale}/index.tsx",
        lines: "83-149",
        url: "https://github.com/bilalgursen/liquid-glass/blob/d707245/src/routes/{-$locale}/index.tsx#L83-L149",
      },
      {
        path: "src/site/landing-turn.ts",
        lines: "1-17",
        url: "https://github.com/bilalgursen/liquid-glass/blob/d707245/src/site/landing-turn.ts#L1-L17",
      },
      {
        path: "src/components/liquid-glass/glass-slide-to-confirm.tsx",
        lines: "1-1091",
        url: "https://github.com/bilalgursen/liquid-glass/blob/d707245/src/components/liquid-glass/glass-slide-to-confirm.tsx#L1-L1091",
      },
      {
        path: "src/components/liquid-glass/glass-sweep.ts",
        lines: "1-1626",
        url: "https://github.com/bilalgursen/liquid-glass/blob/d707245/src/components/liquid-glass/glass-sweep.ts#L1-L1626",
      },
      {
        path: "src/components/liquid-glass/engine.ts",
        lines: "1-3195",
        url: "https://github.com/bilalgursen/liquid-glass/blob/d707245/src/components/liquid-glass/engine.ts#L1-L3195",
      },
      {
        path: "src/components/liquid-glass/dom-snapshot.ts",
        lines: "1-846",
        url: "https://github.com/bilalgursen/liquid-glass/blob/d707245/src/components/liquid-glass/dom-snapshot.ts#L1-L846",
      },
      {
        path: "src/styles.css",
        lines: "269-308",
        url: "https://github.com/bilalgursen/liquid-glass/blob/d707245/src/styles.css#L269-L308",
      },
    ],
    deps: ["@tanstack/react-router (navigation/preload in the hero)", "@hugeicons/react"],
    extractability: "hard",
    extractabilityWhy:
      "The effect spans several thousand lines of custom WebGL2 engine, DOM-to-canvas snapshotting and View Transitions choreography that the author asks to copy verbatim.",
    strip: [
      "LiquidGlass wordmark and nav",
      "headline copy",
      "Cal Sans font (replace if licensing differs)",
    ],
    image: "/sections/liquid-glass-slide-hero.webp",
    card: "/sections/liquid-glass-slide-hero.card.webp",
    imageWidth: 1200,
    imageHeight: 720,
    extracted: null,
  },
  {
    slug: "nuxt-code-tree-hero",
    kind: "hero",
    name: "Horizontal hero with right-bleeding tabbed code-tree card and copyable install command",
    site: {
      name: "Nuxt",
      repo: "nuxt/nuxt.com",
      url: "https://nuxt.com",
      sha: "c9e07cd",
      licence: "MIT",
    },
    technique:
      'Built from Nuxt UI\'s `UPageHero orientation="horizontal"`; the distinctive part is the code card. `UPageCard` is `lg:absolute right-0 lg:w-[calc(50%-2rem)] lg:max-w-[800px] lg:-mt-16` with only left corners rounded (`lg:rounded-l-[calc(var(--ui-radius)*4)]`), and the inner code-tree drops its right border and radius, so the card runs off the right edge of the viewport (above 2400px it switches back to a centred, fully rounded card). Inside, `UTabs` switches between five examples (Minimal, Routing, Data Fetching, Auto-Imports, API Routes) whose content is MDC markdown in content/index.yml rendered as `::code-tree` (file tree + Shiki-highlighted file) at a fixed `lg:h-[450px]`. The green top glow is a shared layout `HeroBackground` SVG: a 181px-tall vertical gradient of `currentColor` at 0.22 opacity plus a 2px top line whose horizontal gradient peaks at 39.5%, coloured by `text-primary`.',
    whyItWorks:
      "The code card takes the place of a product screenshot: the tabs let a visitor read actual Nuxt code for five features without leaving the hero, and the bleed off the right edge suggests the editor continues past the screen. The CTA group puts a docs link, a video and a copyable `npm create nuxt@latest` in order of commitment.",
    specs: {
      layout:
        "Two columns at lg (copy left, absolutely positioned card on right half); container py-24 sm:py-32 lg:py-40 with !pb-20; wrapper lg:min-h-[540px]; --ui-container 90rem; CTA buttons size xl in a flex-wrap row with the copy input full width below",
      type: "Title Outfit, text-5xl / sm:text-7xl (72px), weight forced to 500 via base layer, line-height 72px, tracking -1.8px; second line wrapped in text-primary; body Inter; badge font-semibold",
      colour:
        "Background neutral-950 (dark); primary green scale with #00DC82 (green-400) for the title accent and glow; card variant subtle on neutral-900 surfaces; code uses Shiki dark theme",
      motion:
        "Hero glow fades in on mount (opacity-0 -> page class, duration-1000 then 400ms) and pulses while the route loads; tab switching is instant; copy button swaps to a check icon and primary ring on copy",
    },
    files: [
      {
        path: "app/pages/index.vue:99-103,152-236",
        lines: null,
        url: "https://github.com/nuxt/nuxt.com/blob/c9e07cd/app/pages/index.vue:99-103,152-236",
      },
      {
        path: "content/index.yml",
        lines: "1-234",
        url: "https://github.com/nuxt/nuxt.com/blob/c9e07cd/content/index.yml#L1-L234",
      },
      {
        path: "app/layouts/default.vue",
        lines: "43-51",
        url: "https://github.com/nuxt/nuxt.com/blob/c9e07cd/app/layouts/default.vue#L43-L51",
      },
      {
        path: "app/components/HeroBackground.vue",
        lines: "1-34",
        url: "https://github.com/nuxt/nuxt.com/blob/c9e07cd/app/components/HeroBackground.vue#L1-L34",
      },
      {
        path: "app/components/UInputCopy.vue",
        lines: "1-59",
        url: "https://github.com/nuxt/nuxt.com/blob/c9e07cd/app/components/UInputCopy.vue#L1-L59",
      },
      {
        path: "app/assets/css/main.css",
        lines: "6-35",
        url: "https://github.com/nuxt/nuxt.com/blob/c9e07cd/app/assets/css/main.css#L6-L35",
      },
    ],
    deps: [
      "@nuxt/ui",
      "@nuxt/content (MDC code-tree / ProsePre rendering)",
      "@vueuse/core (useClipboard)",
      "shiki (via Nuxt UI prose)",
    ],
    extractability: "moderate",
    extractabilityWhy:
      "The layout is mostly Nuxt UI props and Tailwind classes, but the code card depends on Nuxt UI's UTabs/ProseCodeTree and MDC rendering of YAML content, and the glow lives in the app layout rather than the page.",
    strip: [
      "Nuxt name and 'Vue Framework' headline",
      "release badge (Nuxt 4.7)",
      "Fireship YouTube video embed",
      "Nuxt code samples",
      "Outfit/Inter are open fonts (keep or swap)",
    ],
    image: "/sections/nuxt-code-tree-hero.webp",
    card: "/sections/nuxt-code-tree-hero.card.webp",
    imageWidth: 1200,
    imageHeight: 650,
    extracted: null,
  },
  {
    slug: "opaline-glass-lens-hero",
    kind: "hero",
    name: "Centered hero over a video stage with a draggable refracting glass lens",
    site: {
      name: "Opaline",
      repo: "deepraj21/opaline",
      url: "https://opaline.buildlab.in",
      sha: "b40cc2a",
      licence: "MIT",
    },
    technique:
      "Above the stage is a standard centered hero: badge, two-line h1, subcopy and install bar. The interesting part is the 520px stage below it. It layers a looping muted video wallpaper, a 240px black 'Opaline' wordmark, and a draggable `GlassLens` (180px, `bezel = size*0.5`, dispersion 0.05) that refracts what is behind it. The refraction is real. `glass-refraction.ts` traces vertical rays through a squircle rim profile with Snell's law (IOR 1.5, thickness 1.4× bezel) and writes the per-pixel offset into an RG displacement-map PNG on a canvas (128 = no shift, scale = 2×max px). That map feeds an SVG `<filter>` of feGaussianBlur → feImage → feDisplacementMap applied as `backdrop-filter: url(#id)`. For chromatic dispersion it displaces three times at scale ×1, ×(1−d) and ×(1−2d), isolates R, G and B with feColorMatrix, and recombines them with `screen` blends. A second canvas map adds a specular rim lit from -60°. The lens drags with pointer capture, is clamped to its parent by a ResizeObserver, and scales to 1.05 on a cubic-bezier(0.34,1.56,0.64,1) overshoot while held. Non-Chromium browsers and prefers-reduced-transparency fall back to `blur(5px) saturate() brightness(1.04)`.",
    whyItWorks:
      "The headline says the components bend light, and the stage lets the visitor check that by dragging a lens over the wordmark and video. The copy above the stage stays small and neutral so the stage is the only loud element. The CTA buttons inside the stage are glass components themselves, so the call to action is also a sample of the product.",
    specs: {
      layout:
        "Centered column pt-32 sm:pt-40 inside max-w-6xl. Badge mb-7, h1 max-w-3xl, sub mt-6 max-w-lg, install bar mt-9 max-w-xl. Stage mt-16 h-[460px] sm:h-[520px] full width, rounded-[36px], 1px border, shadow 0 30px 80px -40px rgb(0 0 0/.45). Glass buttons pinned bottom-6.",
      type: "h1 44px → sm:text-7xl, leading 1.02, weight 600, tracking -0.045em, text-balance (Inter Variable). Sub 17px leading-relaxed muted. Stage wordmark text-[22vw] lg:240px bold, tracking -0.07em, #141418. Install bar font-mono 13px.",
      colour:
        "Off-white page, #141418 wordmark, video wallpaper with #0a0a0f fallback. Glass tint oklch(1 0 0/14%) (frosted 42%). Rim is a 4-layer inset box-shadow (85%/55%/40% white hairlines + 12px inner glow). Badge dot #34c759, prominent button blue.",
      motion:
        "Background video loop (toggle via pause button). Lens drag follows the pointer, scale 1.05 over 300ms cubic-bezier(0.34,1.56,0.64,1). Copy icon swaps check/copy with scale 0.5↔1 over 300ms. Displacement maps rebuild after 140ms debounce on resize and are double-buffered so the glass never flashes.",
    },
    files: [
      {
        path: "components/site/hero.tsx",
        lines: "14-94",
        url: "https://github.com/deepraj21/opaline/blob/b40cc2a/components/site/hero.tsx#L14-L94",
      },
      {
        path: "registry/opaline/ui/opaline/glass-lens.tsx",
        lines: "12-83",
        url: "https://github.com/deepraj21/opaline/blob/b40cc2a/registry/opaline/ui/opaline/glass-lens.tsx#L12-L83",
      },
      {
        path: "registry/opaline/ui/opaline/liquid-glass.tsx",
        lines: "162-437",
        url: "https://github.com/deepraj21/opaline/blob/b40cc2a/registry/opaline/ui/opaline/liquid-glass.tsx#L162-L437",
      },
      {
        path: "registry/opaline/lib/glass-refraction.ts",
        lines: "55-308",
        url: "https://github.com/deepraj21/opaline/blob/b40cc2a/registry/opaline/lib/glass-refraction.ts#L55-L308",
      },
      {
        path: "components/site/wallpaper.tsx",
        lines: "94-123",
        url: "https://github.com/deepraj21/opaline/blob/b40cc2a/components/site/wallpaper.tsx#L94-L123",
      },
      {
        path: "components/site/install-mode.tsx",
        lines: "17-138",
        url: "https://github.com/deepraj21/opaline/blob/b40cc2a/components/site/install-mode.tsx#L17-L138",
      },
      {
        path: "app/opaline.css",
        lines: "28-31",
        url: "https://github.com/deepraj21/opaline/blob/b40cc2a/app/opaline.css#L28-L31",
      },
    ],
    deps: [
      "radix-ui",
      "@hugeicons/react",
      "@hugeicons/core-free-icons",
      "@fontsource-variable/inter",
    ],
    extractability: "moderate",
    extractabilityWhy:
      "The glass engine (liquid-glass.tsx + glass-refraction.ts) is self-contained and shadcn-installable. The hero also uses GlassButton/GlassBadge, the install-mode context, opaline.css tokens and the hero.mp4/hero-fallback.png assets, and real refraction only works in Chromium.",
    strip: [
      "Opaline wordmark text and product copy",
      "hero.mp4 video and hero-fallback.png",
      "shadcn directory badge link",
      "@opaline registry install command",
    ],
    image: "/sections/opaline-glass-lens-hero.webp",
    card: "/sections/opaline-glass-lens-hero.card.webp",
    imageWidth: 1200,
    imageHeight: 958,
    extracted: null,
  },
  {
    slug: "payload-components-pinout-hero",
    kind: "hero",
    name: "Datasheet hero: pinout wiring diagram and live component wall",
    site: {
      name: "Payload Components",
      repo: "Ducksss/payload-components",
      url: "https://www.payload-components.xyz",
      sha: "fba1bcf",
      licence: "MIT",
    },
    technique:
      "The hero illustration is a server-rendered SVG drawn like an IC datasheet: the block's five real fields enter as pins on the left and five traces run from the output pins to pads labelled with the files an install writes. Each trace is three stacked paths with `pathLength={100}` (a thin base, a thick wire with `stroke-dasharray: 100 100` animated from offset 100 to 0, and a short bright dash that runs ahead of it), staggered by a `--pin` index (240ms + 170ms each); pads then pop with a scale-1.35 overshoot and labels darken. Hover uses `.pinout:has(.pinout-net:hover) .pinout-net:not(:hover) { opacity: .25 }` to isolate one connection with no JavaScript. Below it, three rows of real catalogue components drift past: each is laid out at a fixed 1280px width and shrunk with `transform: scale(0.3)` (0.2578 and 0.1805 at smaller breakpoints, chosen so 1280 maps to integer card widths) inside fixed-height frames; rows hold their children twice and a Motion value advanced in `useAnimationFrame` moves the track between 0 and -50%, paused when off screen, on hover, or under reduced motion.",
    whyItWorks:
      "The product's claim is that install wires a block into specific files, and the drawing shows exactly those fields and files; the wall then proves the catalogue exists by rendering it instead of screenshotting it.",
    specs: {
      layout:
        "36px document strip (label left, part/rev/licence right) over a two-column grid `minmax(0,36rem) / 1fr` with headline, lede, install field and three text links left and the 788x486 SVG right; full-bleed wall beneath, rotated -2deg and scaled 1.04, masked on left/right/bottom edges",
      type: "Archivo at weight 800 and font-stretch 68%, clamp(3.25rem, 14.6vw, 5.5rem), line-height 0.92, tracking -0.02em; lede 18px relaxed; strip labels mono 11px uppercase tracking 0.08em; wall captions mono 9px",
      colour:
        "white page, near-black text, deep green brand used for the copy button, traces and pads (values are CSS tokens: --trace, --wire, --success, --brand); dot pattern at 28px pitch faded by a radial mask",
      motion:
        "copy rises 16px without any opacity change (kept at full opacity so it counts for LCP), delays 0/60/110/150ms; traces draw 560ms cubic-bezier(0.55,0,0.3,1) staggered 170ms; pad pop 300ms cubic-bezier(0.3,1.5,0.5,1); wall rows enter 700ms with 110ms stagger, then drift at about 1% of track per second (~48px/s) in alternating directions; a one-shot green sweep crosses the wall's left quarter over 1.5s",
    },
    files: [
      {
        path: "src/components/site/sections/HeroSection.tsx",
        lines: "33-138",
        url: "https://github.com/Ducksss/payload-components/blob/fba1bcf/src/components/site/sections/HeroSection.tsx#L33-L138",
      },
      {
        path: "src/components/site/graphics/DatasheetPinout.tsx",
        lines: "22-140",
        url: "https://github.com/Ducksss/payload-components/blob/fba1bcf/src/components/site/graphics/DatasheetPinout.tsx#L22-L140",
      },
      {
        path: "src/components/site/graphics/ComponentWall.tsx",
        lines: "56-209",
        url: "https://github.com/Ducksss/payload-components/blob/fba1bcf/src/components/site/graphics/ComponentWall.tsx#L56-L209",
      },
      {
        path: "src/components/site/graphics/WallBand.tsx",
        lines: "33-78",
        url: "https://github.com/Ducksss/payload-components/blob/fba1bcf/src/components/site/graphics/WallBand.tsx#L33-L78",
      },
      {
        path: "src/app/globals.css",
        lines: "286-330",
        url: "https://github.com/Ducksss/payload-components/blob/fba1bcf/src/app/globals.css#L286-L330",
      },
      {
        path: "src/app/globals.css",
        lines: "405-460",
        url: "https://github.com/Ducksss/payload-components/blob/fba1bcf/src/app/globals.css#L405-L460",
      },
      {
        path: "src/app/globals.css",
        lines: "790-870",
        url: "https://github.com/Ducksss/payload-components/blob/fba1bcf/src/app/globals.css#L790-L870",
      },
      {
        path: "src/app/globals.css",
        lines: "1110-1163",
        url: "https://github.com/Ducksss/payload-components/blob/fba1bcf/src/app/globals.css#L1110-L1163",
      },
    ],
    deps: ["motion", "next-intl", "lucide-react"],
    extractability: "moderate",
    extractabilityWhy:
      "The pinout SVG and its CSS lift out cleanly (data comes from one small lib/datasheet object), while the wall needs 18 demo components from the site's registry and the scoped preview tokens.",
    strip: [
      "Payload Components name, logo and part numbers",
      "field and file labels in the diagram",
      "catalogue demo components and their placeholder copy",
      "install command",
      "Archivo if not licensed for your use (it is an open font, but it is the brand face here)",
    ],
    image: "/sections/payload-components-pinout-hero.webp",
    card: "/sections/payload-components-pinout-hero.card.webp",
    imageWidth: 1200,
    imageHeight: 1257,
    extracted: null,
  },
  {
    slug: "payload-split-hero",
    kind: "hero",
    name: "Split hero with copy-command button stack and staggered app-screenshot pair over looping glass video",
    site: {
      name: "Payload",
      repo: "payloadcms/website",
      url: "https://payloadcms.com",
      sha: "b84732f",
      licence: "MIT",
    },
    technique:
      "A 16-column CSS grid (`.grid`, `--column: calc((100vw - 2*--gutter-h)/16)`) puts the copy in `cols-4` and the graphic in `cols-8 start-8`; the h1 is set to `width: 150%` with `text-wrap: balance` so the headline runs past its 4-column cell into the gap. The CTAs are not buttons but full-width bordered rows stacked in a `<ul>`: a `CommandLine` row (`$ npx create-payload-app`, writes to the clipboard and swaps to 'Copied to clipboard' for 1000ms) and a link row with an arrow icon. `MediaStack` absolutely positions two screenshots at `--column*11` wide inside a `--column*14 x --column*8` box (one top-right z1, one bottom-left z0), each in a 0.25rem glass frame (`rgba(255,255,255,.1)` bg, `backdrop-filter: blur(2rem)`, `box-shadow: 0 3rem 4rem 1rem rgba(0,0,0,.5)`) and fading up 4rem with offset timings (2s at 0.5s delay, 3s at 1s delay). Behind everything a `position: fixed` autoplaying muted video is darkened by a tiled `crt.gif` with `mix-blend-mode: multiply` and an `inset 0 100px 120px 100px` black box-shadow vignette, while the 5 vertical grid lines fade in from the top via per-line `linear-gradient(to bottom, transparent 80-200px, border-color 240px)`.",
    whyItWorks:
      "The visible 4-column rule lines double as the layout: headline, description and the two stacked CTA rows all sit inside the first column band, so the left side reads as one tidy rail against the busy right half. Leading with the install command as a primary CTA tells a developer audience the product is something they run, not something they request access to.",
    specs: {
      layout:
        "16-col grid inside --gutter-h (calc(50vw - 40rem), 8rem/4rem/2rem/1rem at breakpoints); copy cols-4, graphic cols-8 start-8; min-height 75vh, align-items center; collapses to 8 cols at mid-break with buttons going side by side",
      type: "Untitled Sans (licensed). h1 64px/64px weight 500, letter-spacing -0.05em (-3.2px); body 16px/22.4px; command row in monospace",
      colour:
        "Black base (--color-base-1000 #000), white text, grid lines rgba(255,255,255,0.125); screenshot frames rgba(255,255,255,0.1) with inner #141414; video supplies the blue/amber diagonal glow",
      motion:
        "Background video fades in 2s ease-in-out; screenshot A fadeIn translateY(4rem)->0 2s cubic-bezier(0,0.2,0.2,1) delay 0.5s, screenshot B 3s delay 1s; optional announcement pill has a conic-gradient border spinning 10s linear infinite",
    },
    files: [
      {
        path: "src/components/Hero/HomeNew/index.tsx",
        lines: "21-121",
        url: "https://github.com/payloadcms/website/blob/b84732f/src/components/Hero/HomeNew/index.tsx#L21-L121",
      },
      {
        path: "src/components/Hero/HomeNew/index.module.scss:40-81,165-199,212-256",
        lines: null,
        url: "https://github.com/payloadcms/website/blob/b84732f/src/components/Hero/HomeNew/index.module.scss:40-81,165-199,212-256",
      },
      {
        path: "src/components/MediaStack/index.tsx",
        lines: "1-25",
        url: "https://github.com/payloadcms/website/blob/b84732f/src/components/MediaStack/index.tsx#L1-L25",
      },
      {
        path: "src/components/MediaStack/index.module.scss",
        lines: "1-73",
        url: "https://github.com/payloadcms/website/blob/b84732f/src/components/MediaStack/index.module.scss#L1-L73",
      },
      {
        path: "src/components/BackgroundGradient/index.tsx",
        lines: "1-25",
        url: "https://github.com/payloadcms/website/blob/b84732f/src/components/BackgroundGradient/index.tsx#L1-L25",
      },
      {
        path: "src/components/BackgroundGradient/index.module.scss",
        lines: "1-53",
        url: "https://github.com/payloadcms/website/blob/b84732f/src/components/BackgroundGradient/index.module.scss#L1-L53",
      },
      {
        path: "src/components/BackgroundGrid/index.tsx",
        lines: "1-50",
        url: "https://github.com/payloadcms/website/blob/b84732f/src/components/BackgroundGrid/index.tsx#L1-L50",
      },
      {
        path: "src/components/BackgroundGrid/index.module.scss",
        lines: "1-54",
        url: "https://github.com/payloadcms/website/blob/b84732f/src/components/BackgroundGrid/index.module.scss#L1-L54",
      },
      {
        path: "src/components/CommandLine/index.tsx",
        lines: "1-64",
        url: "https://github.com/payloadcms/website/blob/b84732f/src/components/CommandLine/index.tsx#L1-L64",
      },
      {
        path: "src/css/grid.scss",
        lines: "1-36",
        url: "https://github.com/payloadcms/website/blob/b84732f/src/css/grid.scss#L1-L36",
      },
      {
        path: "src/css/app.scss",
        lines: "44-51",
        url: "https://github.com/payloadcms/website/blob/b84732f/src/css/app.scss#L44-L51",
      },
    ],
    deps: ["next (next/image via Media)", "sass"],
    extractability: "moderate",
    extractabilityWhy:
      "Built on the site's 16-column grid, --column/--gutter-h variables, Button/CMSLink components and theme CSS variables, with headline, buttons and screenshots supplied by CMS fields and a remote video URL.",
    strip: [
      "Payload product screenshots (admin panel, code editor)",
      "glass-animation video on Vercel blob storage",
      "crt.gif texture",
      "Untitled Sans font (licensed)",
      "headline/description copy",
      "create-payload-app command",
      "customer logo showcase below the fold of the hero",
    ],
    image: "/sections/payload-split-hero.webp",
    card: "/sections/payload-split-hero.card.webp",
    imageWidth: 1200,
    imageHeight: 936,
    extracted: null,
  },
  {
    slug: "radix-theme-curtain-hero",
    kind: "hero",
    name: "Serif-headline hero beside a scaled live app dashboard, with a diagonal clip-path 'curtain' between six themes",
    site: {
      name: "Radix",
      repo: "radix-ui/website",
      url: "https://www.radix-ui.com",
      sha: "402e749",
      licence: "MIT",
    },
    technique:
      "The hero is rendered six times, once per `MagicCurtain.Item`, each in a different Radix `<Theme>` (indigo, cyan, teal, red, each in light and inverted appearance) with a different example app. Only the visible item and the outgoing one are mounted. Switching sets the old item to `data-visibility=animating-out`, which positions it absolutely on top (z-index 1) and runs a `clip-path: polygon(0 0, 105% 0, 100% 100%, 0 100%)` → `polygon(0 0, -5% 0, 0 100%, 0 100%)` keyframe over 800ms ease-in-out. The slanted edge wipes it away to reveal the new theme underneath. The reverse polygon is used when moving backwards, chosen by a `~` sibling selector. On `animationend`, `ReactDOM.flushSync` hides the old item so React 18 batching doesn't flash a frame, and clicks made mid-animation are queued. The visible controls are a mirror: real NavigationMenu triggers (with hover image previews) are positioned absolutely over the in-hero dash indicators, measured via getBoundingClientRect. The showcase is a full Radix Themes dashboard at a fixed 1760px base width, scaled with `transform: scale(var(--themes-hero-showcase-scale))` (10/16 to 18/16 across breakpoints). The background is a 2560×1920 SVG of large blob paths filled with radial gradients whose stop colors are CSS variables (`--color-background-image-accent-1..7`), so one SVG takes on each theme's palette.",
    whyItWorks:
      "The dashboard is a real UI built with the library, and the theme wipe shows that changing accent and appearance restyles everything, which is the product's core claim. The large serif headline sets the marketing copy apart from the dense sans-serif app UI next to it.",
    specs: {
      layout:
        "At ≥1280px: a fixed 560px left column (copy, a code block, two equal flex-grow buttons) vertically centered, and a right showcase of 1760px × scale with absolutely positioned cards; below 1280px it stacks and the showcase becomes a horizontal scroll-snap strip. Controls are fixed bottom-left on large displays",
      type: "Adobe Text Pro serif, Radix size 9 × font-size-adjust 1.3, line-height 0.9, weight regular; body Untitled Sans at Radix size 5, gray; code in the Radix code block",
      colour:
        "Per theme: indigo/slate (violet-6, purple-9, blue-5, crimson-a5) on a near-white base; the SVG is at opacity 0.5; primary button is high-contrast gray (near-black); secondary is a soft accent tint",
      motion:
        "Clip-path curtain wipe at 800ms (600ms below 1280px) ease-in-out; falls back to an opacity fade at 1/4 duration under reduced motion or with Firefox at high pixel counts; the control indicator color transitions over 200ms (30ms when highlighted); the preview popover slides with transform 250ms ease-out",
    },
    files: [
      {
        path: "app/(default)/page.client.tsx",
        lines: "17-206",
        url: "https://github.com/radix-ui/website/blob/402e749/app/(default)/page.client.tsx#L17-L206",
      },
      {
        path: "app/(default)/page.client.tsx",
        lines: "207-317",
        url: "https://github.com/radix-ui/website/blob/402e749/app/(default)/page.client.tsx#L207-L317",
      },
      {
        path: "app/(default)/page.client.tsx",
        lines: "319-564",
        url: "https://github.com/radix-ui/website/blob/402e749/app/(default)/page.client.tsx#L319-L564",
      },
      {
        path: "components/magic-curtain.tsx",
        lines: "1-427",
        url: "https://github.com/radix-ui/website/blob/402e749/components/magic-curtain.tsx#L1-L427",
      },
      {
        path: "components/magic-curtain.module.css",
        lines: "1-273",
        url: "https://github.com/radix-ui/website/blob/402e749/components/magic-curtain.module.css#L1-L273",
      },
      {
        path: "components/themes-hero-layout.tsx",
        lines: "1-52",
        url: "https://github.com/radix-ui/website/blob/402e749/components/themes-hero-layout.tsx#L1-L52",
      },
      {
        path: "components/themes-hero-layout.module.css",
        lines: "1-272",
        url: "https://github.com/radix-ui/website/blob/402e749/components/themes-hero-layout.module.css#L1-L272",
      },
      {
        path: "components/serif-heading.tsx",
        lines: "1-18",
        url: "https://github.com/radix-ui/website/blob/402e749/components/serif-heading.tsx#L1-L18",
      },
      {
        path: "components/example-themes-dashboard.tsx",
        lines: null,
        url: "https://github.com/radix-ui/website/blob/402e749/components/example-themes-dashboard.tsx",
      },
    ],
    deps: [
      "@radix-ui/themes",
      "radix-ui (NavigationMenu, internal Context)",
      "@radix-ui/react-icons",
      "next-themes",
      "lodash.debounce",
    ],
    extractability: "hard",
    extractabilityWhy:
      "The curtain mechanism is portable, but the section is built entirely on Radix Themes (Theme, tokens, Card overrides), three 1000+ line example apps, a licensed serif font and remote preview images.",
    strip: [
      "Radix and WorkOS marks",
      "Adobe Text Pro and Untitled Sans (licensed fonts)",
      "Avatar photos and people's names in the example dashboard",
      "workos.imgix.net preview thumbnails",
      "Example card data (card numbers, invoice amounts)",
    ],
    image: "/sections/radix-theme-curtain-hero.webp",
    card: "/sections/radix-theme-curtain-hero.card.webp",
    imageWidth: 1200,
    imageHeight: 750,
    extracted: null,
  },
  {
    slug: "react-email-ribbon-hero",
    kind: "hero",
    name: "Dark hero with a draggable WebGL tower of email-template ribbons",
    site: {
      name: "React Email",
      repo: "resend/react-email",
      url: "https://react.email",
      sha: "1952515",
      licence: "MIT",
    },
    technique:
      "The right side is a full-viewport react-three-fiber `<Canvas>` (alpha, dpr [1,2]) with a narrow 7° FOV camera at z=70, which flattens the perspective. Ten email screenshots are drawn side by side onto one 2D canvas and turned into a `CanvasTexture` with RepeatWrapping. That texture is mapped onto 12 open-ended `cylinderGeometry(radius 4, height 2, 100 segments)` rings, stacked 3.5 units apart, each rotated a further 90° in Y and tilted 0.25 in Z. A `MeshBasicMaterial` subclass patches the fragment shader in `onBeforeCompile` so back faces (`!gl_FrontFacing`) are mixed 86% toward black, which gives the inside of each ring depth. Every frame the texture offset advances (`delta * 0.001`). Pointer-drag on the group sets rotation with momentum (velocity ×60, damped ×0.95 per frame). Three stacked gradients sit on top: a radial vignette from center-right, a 175° fade to black, and a top fade. They blend the canvas into the black page so the left-hand copy stays readable. The headline gets a one-shot shine: a `::before` duplicates the text with a 45° white band (`bg-clip-text`, background-size 225%) and animates background-position 0→110% over 1.5s.",
    whyItWorks:
      "The tower is built from real email layouts, so the hero visual is the product output instead of abstract 3D. The heavy vignette keeps the left column at plain white-on-black contrast.",
    specs: {
      layout:
        "Copy is left-aligned in a w-176 column inside max-w-7xl, with height calc(100dvh − 11.5rem); the WebGL layer is absolute at 100dvw × 100dvh behind it and hidden below lg",
      type: "Inter 500, 68px/64px, tracking -0.05em (40/48 on mobile), text-white/80; body text-lg/xl; the install command is in a mono code chip (Commit Mono)",
      colour:
        "#000 page; heading rgba(255,255,255,0.8); the blue in the tower comes from the screenshot texture assets; a primary white button with black text and a dark bordered code chip",
      motion:
        "The headline shine plays once (1.5s ease-in-out); the ribbon texture scrolls slowly and constantly; drag-to-spin with inertial damping of 0.95 per frame",
    },
    files: [
      {
        path: "apps/web/src/components/sections/hero.tsx",
        lines: "1-84",
        url: "https://github.com/resend/react-email/blob/1952515/apps/web/src/components/sections/hero.tsx#L1-L84",
      },
      {
        path: "apps/web/src/webgl/tower.tsx",
        lines: "1-145",
        url: "https://github.com/resend/react-email/blob/1952515/apps/web/src/webgl/tower.tsx#L1-L145",
      },
      {
        path: "apps/web/src/webgl/Billboard.tsx",
        lines: "1-68",
        url: "https://github.com/resend/react-email/blob/1952515/apps/web/src/webgl/Billboard.tsx#L1-L68",
      },
      {
        path: "apps/web/src/webgl/materials/MeshImageMaterial.ts",
        lines: "1-29",
        url: "https://github.com/resend/react-email/blob/1952515/apps/web/src/webgl/materials/MeshImageMaterial.ts#L1-L29",
      },
      {
        path: "apps/web/src/webgl/View.tsx",
        lines: "1-34",
        url: "https://github.com/resend/react-email/blob/1952515/apps/web/src/webgl/View.tsx#L1-L34",
      },
      {
        path: "apps/web/src/webgl/getCanvasTexture.js",
        lines: "1-145",
        url: "https://github.com/resend/react-email/blob/1952515/apps/web/src/webgl/getCanvasTexture.js#L1-L145",
      },
      {
        path: "apps/web/src/hooks/useCollageTexture.ts",
        lines: null,
        url: "https://github.com/resend/react-email/blob/1952515/apps/web/src/hooks/useCollageTexture.ts",
      },
      {
        path: "apps/web/tailwind.config.js",
        lines: "106-118",
        url: "https://github.com/resend/react-email/blob/1952515/apps/web/tailwind.config.js#L106-L118",
      },
    ],
    deps: ["three", "@react-three/fiber", "@react-three/drei"],
    extractability: "moderate",
    extractabilityWhy:
      "The WebGL code is self-contained and small, but it depends on the `/static/components/*.jpeg` texture images, a `/static/bg.png` glow overlay, and the site's Heading/Text/Button/Code primitives and Tailwind shine keyframes.",
    strip: [
      "React Email logo",
      "Email screenshot textures (they contain names and a portrait, e.g. 'Steve Jobs')",
      "Headline and product copy",
      "bg.png glow asset",
    ],
    image: "/sections/react-email-ribbon-hero.webp",
    card: "/sections/react-email-ribbon-hero.card.webp",
    imageWidth: 1200,
    imageHeight: 597,
    extracted: null,
  },
  {
    slug: "turborepo-speed-gauge-hero",
    kind: "hero",
    name: "Split hero with a spring-driven SVG speed gauge",
    site: {
      name: "Turborepo",
      repo: "vercel/turborepo",
      url: "https://turborepo.dev",
      sha: "3af5e97",
      licence: "MIT",
    },
    technique:
      'A 12-column grid: copy in 7 columns (H1, one paragraph, a tabbed command prompt switching `npm i turbo` and `npx skills add vercel/turborepo`), a 500px inline SVG gauge in 5. The gauge is a 220-degree arc (`viewBox 0 0 480 340`, radius 206) drawn as one path with `pathLength="100"`, so progress is simply `stroke-dasharray="{p} {100-p}"`. Seven segments are cut out by a luminance mask of black radial lines rather than drawn separately; a blue-to-red linear gradient in user space colours the stroke, a blurred copy underneath gives a glow, a radial alpha mask fades an inner sector fill toward the centre, and a vertical gradient mask fades both arc ends. A hand-written spring (`acceleration = displacement * 520 - velocity * 22`, stepped in requestAnimationFrame with dt capped at 1/30s) moves the value from a resting 80.952 to 98 on hover (tap toggles under 768px), and the needle group rotates by `progress * 2.2` degrees with a blurred offset copy as its shadow.',
    whyItWorks:
      "The product's promise is speed, and a gauge that jumps and overshoots when touched says that with one object instead of a diagram. Everything else in the hero is deliberately plain so the gauge is the only thing that moves.",
    specs: {
      layout:
        "`grid-cols-12`, items centre, `lg:py-40`, inside a 1448px page container with 16/24px gutters. Copy col-span-7 with right padding 64px and H1 max-width 700px; gauge col-span-5, max-width 500px, aspect 24/17. On mobile the gauge is ordered first with min-height 224px.",
      type: "Geist Sans. H1 `text-heading-64`: 64px, weight 450, tracking -3.84px, leading 64px (48 and 40px at smaller breakpoints). Body 18px/28px in gray-900. Command in Geist Mono inside a pill.",
      colour:
        "Background the Geist page background (#fafafa in the capture); gauge gradient #0196FF to #FF1E56; unfilled arc `--ds-gray-alpha-300`; needle and hub from gray-700/800/1000 gradients with a white 16% highlight; ticks multiply-blended in light mode.",
      motion:
        "Hover in: spring to 98; hover out: spring back to 80.952 (stiffness 520, damping 22, visibly underdamped). Arc fill, inner sector and needle all follow the same value. Jumps straight to target under prefers-reduced-motion. No entrance animation.",
    },
    files: [
      {
        path: "apps/docs/app/[lang]/(home)/page.tsx",
        lines: "141-182",
        url: "https://github.com/vercel/turborepo/blob/3af5e97/apps/docs/app/[lang]/(home)/page.tsx#L141-L182",
      },
      {
        path: "apps/docs/app/[lang]/(home)/graphics/remote-cache-gauge.tsx",
        lines: "1-408",
        url: "https://github.com/vercel/turborepo/blob/3af5e97/apps/docs/app/[lang]/(home)/graphics/remote-cache-gauge.tsx#L1-L408",
      },
    ],
    deps: ["@vercel/geistdocs (CommandPrompt components, Geist type and colour tokens)"],
    extractability: "moderate",
    extractabilityWhy:
      "The gauge is one dependency-free client file that only needs the `--ds-gray-*` variables defined, but the command prompt and the `text-heading-*` utilities come from Vercel's Geist docs package.",
    strip: [
      "Turborepo copy and install commands",
      "Geist design tokens and the `@vercel/geistdocs` command prompt (replace with your own)",
      "The blue-to-red gradient is closely tied to the Turborepo brand",
    ],
    image: "/sections/turborepo-speed-gauge-hero.webp",
    card: "/sections/turborepo-speed-gauge-hero.card.webp",
    imageWidth: 1200,
    imageHeight: 562,
    extracted: null,
  },
  {
    slug: "astryx-live-preview-bento",
    kind: "bento",
    name: "Three-column feature bento with build-frozen live previews",
    site: {
      name: "Astryx",
      repo: "meta/astryx",
      url: "https://astryx.atmeta.com",
      sha: "63b4f0f",
      licence: "MIT",
    },
    technique:
      "A 3-column CSS grid (min-height 720px) of flex columns: the heading plus a themes card, two stacked cards, and one tall templates card; on mobile each column wrapper becomes `display: contents` so the cards fall into a single stack without reordering markup. Cards hold real UI instead of images. The components card renders live badges, a checkbox, a switch, buttons and a search field. The themes card shows a storefront template that was rendered to static HTML at build time and injected with `dangerouslySetInnerHTML` (the client bundle receives an empty map so the markup is not shipped twice). The templates card lays seven lazy iframes of statically built template pages in staggered rows that bleed past the card (rows at 150% and 225% width with negative margins); each iframe is laid out at 1100px wide and shrunk with `transform: scale(tan(atan2(100cqw, 1100px)))`, which turns a container-query length into a unitless ratio in pure CSS.",
    whyItWorks:
      "Previews are the actual templates and components, so they stay correct when the system changes and follow light/dark mode, yet cost almost nothing at runtime because they are frozen at build. Placing the section heading inside the first grid column makes the bento read as one block rather than a title above a grid.",
    specs: {
      layout:
        "Grid `minmax(0,1fr)` x3, gap `--spacing-8` (20px `--spacing-5` on mobile), max-width from the shared content token. Cards are transparent-variant with padding `--spacing-10`; media is pushed to the bottom with `margin-top: auto`. Template tiles use aspect-ratio 16/11.5, a 1px border and a medium shadow; a container query at 400px switches the staggered rows to an even 3-column grid.",
      type: "Figtree. Section heading `display-2`, measured 35px/600 with 44px leading, three lines broken by `<br>`. Card titles are level-2 headings; body 14px/20px; 'Explore' link without underline.",
      colour:
        "Card background `--astryx-marketing-feature-card-bg: light-dark(#e6f0ff, #1a2333)` on the white surface; primary ink near-black; the frozen store preview keeps its own Butter theme (blue accent, yellow, cream swatches).",
      motion:
        "none. The crop shows the template tiles blank because the iframes are `loading=lazy` and had not loaded at capture time.",
    },
    files: [
      {
        path: "apps/docsite/src/app/(site)/_landing/FeaturesShowcase.tsx",
        lines: "17-653",
        url: "https://github.com/meta/astryx/blob/63b4f0f/apps/docsite/src/app/(site)/_landing/FeaturesShowcase.tsx#L17-L653",
      },
      {
        path: "apps/docsite/src/app/(site)/_landing/TemplatesPreview.tsx",
        lines: "1-203",
        url: "https://github.com/meta/astryx/blob/63b4f0f/apps/docsite/src/app/(site)/_landing/TemplatesPreview.tsx#L1-L203",
      },
      {
        path: "apps/docsite/src/app/(site)/_landing/FrozenPreview.tsx",
        lines: "1-81",
        url: "https://github.com/meta/astryx/blob/63b4f0f/apps/docsite/src/app/(site)/_landing/FrozenPreview.tsx#L1-L81",
      },
      {
        path: "apps/docsite/src/app/(site)/_landing/ThemesPreview.tsx",
        lines: "1-202",
        url: "https://github.com/meta/astryx/blob/63b4f0f/apps/docsite/src/app/(site)/_landing/ThemesPreview.tsx#L1-L202",
      },
      {
        path: "apps/docsite/src/app/(site)/_landing/ComponentsPreview.tsx",
        lines: "1-95",
        url: "https://github.com/meta/astryx/blob/63b4f0f/apps/docsite/src/app/(site)/_landing/ComponentsPreview.tsx#L1-L95",
      },
      {
        path: "apps/docsite/src/app/(site)/_landing/CliPreview.tsx",
        lines: "1-69",
        url: "https://github.com/meta/astryx/blob/63b4f0f/apps/docsite/src/app/(site)/_landing/CliPreview.tsx#L1-L69",
      },
      {
        path: "apps/docsite/src/app/(site)/page.tsx",
        lines: "1-35",
        url: "https://github.com/meta/astryx/blob/63b4f0f/apps/docsite/src/app/(site)/page.tsx#L1-L35",
      },
      {
        path: "apps/docsite/src/app/globals.css",
        lines: "42-51",
        url: "https://github.com/meta/astryx/blob/63b4f0f/apps/docsite/src/app/globals.css#L42-L51",
      },
    ],
    deps: ["@stylexjs/stylex", "@astryxdesign/core"],
    extractability: "hard",
    extractabilityWhy:
      "Layout is written in StyleX against the design system's Card, Layout and Text primitives, and two of the four previews depend on a build script that renders templates to static HTML.",
    strip: [
      "Astryx product copy and component count",
      "Butter theme storefront content and food photos",
      "Template preview pages",
      "Script-style 'Aa' glyph component",
    ],
    image: "/sections/astryx-live-preview-bento.webp",
    card: "/sections/astryx-live-preview-bento.card.webp",
    imageWidth: 1200,
    imageHeight: 637,
    extracted: null,
  },
  {
    slug: "ericwu-glass-bento",
    kind: "bento",
    name: "Draggable glass bento with cursor spotlight and spring FLIP re-pack",
    site: {
      name: "Eric Wu",
      repo: "itsEricWu/ericwu.me",
      url: "https://ericwu.me",
      sha: "2275b3d",
      licence: "MIT",
    },
    technique:
      "The grid is a container-query square grid: grid-auto-rows = (100cqi - (cols-1)*gap)/cols, with 2/2/2/3/4 columns across five tiers. Positions are computed in JS by a first-fit packer that matches `grid-auto-flow: row dense` (so SSR output is identical) and written per tier as --c0..4/--r0..4/--w0..4/--h0..4 custom properties, which media queries map to grid-column/grid-row; DOM order never changes. Dragging (mouse after 6px, touch after a 380ms hold) glues the card under the pointer with translate3d, snaps its top-left to the nearest cell, and re-packs the others around it with `placeAt`; every layout change runs a FLIP via el.animate on the `translate` property with a spring-derived CSS linear() easing (glide: stiffness 240, damping 25). One pointermove listener on the wrapper lights only cards within 280px: it sets --mx/--my, and ::before/::after draw a 380px radial wash and a 240px rim highlight masked to a 1px ring via mask-composite exclude. Cards are backdrop-filter blur + saturate(1.8) glass with a separate .card-rim gradient ring and a one-time glint sweep on entrance, staggered by --i * 45ms.",
    whyItWorks:
      "The bento is both a portfolio and a toy: cards are rearrangeable like home-screen widgets with physically consistent motion, and the light-following rim makes the glass material readable without heavy shadows.",
    specs: {
      layout:
        "square cells sized from container width; gap 10/14/18px; 4 columns at >=1024px; hero card 2x2, project cards 2x1, live widgets (sky clock, cobe globe, photo deck) 1x1 or 2x2; filter tabs (All/About/Work/Blog) dim non-matching cards and re-order matches first",
      type: "hero 'Hey, I'm Eric.' in Fraunces with SOFT axis and a variable-weight wave plus liquid-glass lens (hero-title.tsx); card titles serif; UI text system -apple-system 16px",
      colour:
        "light: three large radial 'aurora' pools (--aurora-a/b/c) behind a canvas of Mount Rainier contour lines; cards translucent glass; ghost slot tinted with --glacier at 7%",
      motion:
        "card entrance 'condense' 0.8s with 45ms stagger and rim glint 1.4s; FLIP re-pack and drop with spring linear() easings; pressed scale 0.985, lifted scale 1.03 with blur removed; spotlight opacity 0.4s; edge auto-scroll while dragging; reduced motion skips FLIP",
    },
    files: [
      {
        path: "components/bento/bento-grid.tsx",
        lines: "1-633",
        url: "https://github.com/itsEricWu/ericwu.me/blob/2275b3d/components/bento/bento-grid.tsx#L1-L633",
      },
      {
        path: "lib/bento-layout.ts",
        lines: "1-139",
        url: "https://github.com/itsEricWu/ericwu.me/blob/2275b3d/lib/bento-layout.ts#L1-L139",
      },
      {
        path: "lib/motion.ts",
        lines: "1-83",
        url: "https://github.com/itsEricWu/ericwu.me/blob/2275b3d/lib/motion.ts#L1-L83",
      },
      {
        path: "styles/globals.css",
        lines: "411-690",
        url: "https://github.com/itsEricWu/ericwu.me/blob/2275b3d/styles/globals.css#L411-L690",
      },
      {
        path: "components/backdrop/backdrop.tsx",
        lines: "1-19",
        url: "https://github.com/itsEricWu/ericwu.me/blob/2275b3d/components/backdrop/backdrop.tsx#L1-L19",
      },
      {
        path: "components/backdrop/topo-canvas.tsx",
        lines: "1-173",
        url: "https://github.com/itsEricWu/ericwu.me/blob/2275b3d/components/backdrop/topo-canvas.tsx#L1-L173",
      },
      {
        path: "components/cards/hero-title.tsx",
        lines: "1-621",
        url: "https://github.com/itsEricWu/ericwu.me/blob/2275b3d/components/cards/hero-title.tsx#L1-L621",
      },
      {
        path: "components/cards/sky.tsx",
        lines: "1-620",
        url: "https://github.com/itsEricWu/ericwu.me/blob/2275b3d/components/cards/sky.tsx#L1-L620",
      },
      {
        path: "components/cards/globe.tsx",
        lines: "1-284",
        url: "https://github.com/itsEricWu/ericwu.me/blob/2275b3d/components/cards/globe.tsx#L1-L284",
      },
    ],
    deps: ["cobe", "next-themes", "three", "@react-three/fiber", "@react-three/drei"],
    extractability: "moderate",
    extractabilityWhy:
      "BentoGrid, bento-layout and the card CSS are self-contained, but the individual cards (liquid-glass hero, sky, globe, tech sphere) are large, bespoke components with their own dependencies.",
    strip: [
      "person's name, avatar, location and biography",
      "employer and product names (AWS, FinOps Agent, Q artifacts)",
      "project screenshots (SecondSelf, PackBook, other apps)",
      "personal photos in the photo deck",
      "Rainier contour data and skyline",
      "travel route markers",
    ],
    image: "/sections/ericwu-glass-bento.webp",
    card: "/sections/ericwu-glass-bento.card.webp",
    imageWidth: 1200,
    imageHeight: 1140,
    extracted: null,
  },
  {
    slug: "glassyui-lens-bento",
    kind: "bento",
    name: "Feature bento with a draggable refracting lens and live preference tiles",
    site: {
      name: "Glassy UI",
      repo: "alexburlis/glassyui",
      url: "https://glassyui.com",
      sha: "afe6760",
      licence: "MIT",
    },
    technique:
      "A 6-column CSS grid (gap 20px, max 1200px) holds five tiles: a lens tile spanning columns 1-4 and two rows, two stacked tiles in columns 5-6, and a 3/3 split below. The lens tile renders its scene twice: `GlassLens` (168px, zoom 1.75) shows a magnified copy whose rim is bent by a generated SVG filter (`feImage` displacement map into `feDisplacementMap`, with per-channel offsets for colour fringing), draggable by pointer and movable with arrow keys (10px steps, 50px large). The other tiles are wired to real state: two switches call `setPreferences({reduceTransparency, reduceMotion})` and change the whole page, and the keyboard tile listens for keydown inside itself and lights the matching `<kbd>` keycap via `data-pressed` while a Radix segmented control takes the actual focus. The file list tile is fed from the server with the files the dock component installs.",
    whyItWorks:
      "Each tile proves its own sentence with a control rather than an icon: the lens refracts, the switches turn the glass solid, the keycaps respond to the keys named in the copy. The largest tile goes to the one effect that needs room to be dragged.",
    specs: {
      layout:
        "`grid-template-columns: repeat(6, minmax(0,1fr))`, gap 20px, max-width 1200px. Tiles: padding 32px, radius 28px, flex column gap 12px. Lens tile has padding 0 with copy inset 32px and a flex:1 stage of min-height 340px. Collapses to fewer columns at the breakpoints at globals.css:1750 and 1769.",
      type: "Section H2 as in the page (system display, 56px/600); tile h3 28px/600/1.14/0.007em; tile body in --site-text-2, max 460px; lens caption 'Look closer.' clamp(3rem, 6vw, 5rem)/800/-0.04em white; keycaps 17px/500; file list monospace.",
      colour:
        "Tiles #fff on page #faf9f7 (dark: #2c2c2e on #1c1c1e); body #66666a; lens stage = wallpaper under a 24px grid of rgb(255 255 255 / 0.14) 1px lines; keycaps linear-gradient(#fff, #f2f2f4) with 1px rgb(0 0 0 / 0.08) ring (dark: #2c2c2e to #1c1c1e); pressed key ring 2px #005ec6; green dot badges.",
      motion:
        "Tiles rise 28px on a `view()` scroll timeline (`site-lift`, entry 0% to 80%, cubic-bezier(0.32, 0.72, 0, 1)), gated on `@supports (animation-timeline: view())` and reduced motion. Keycap press: translate 0 1px + ring, 120ms ease. Lens follows the pointer directly.",
    },
    files: [
      {
        path: "src/app/page.tsx",
        lines: "176-188",
        url: "https://github.com/alexburlis/glassyui/blob/afe6760/src/app/page.tsx#L176-L188",
      },
      {
        path: "src/components/site/feature-bento.tsx",
        lines: "1-150",
        url: "https://github.com/alexburlis/glassyui/blob/afe6760/src/components/site/feature-bento.tsx#L1-L150",
      },
      {
        path: "src/app/globals.css",
        lines: "1525-1800",
        url: "https://github.com/alexburlis/glassyui/blob/afe6760/src/app/globals.css#L1525-L1800",
      },
      {
        path: "src/app/globals.css",
        lines: "5466-5483",
        url: "https://github.com/alexburlis/glassyui/blob/afe6760/src/app/globals.css#L5466-L5483",
      },
      {
        path: "src/components/liquid/lens.tsx",
        lines: "1-220",
        url: "https://github.com/alexburlis/glassyui/blob/afe6760/src/components/liquid/lens.tsx#L1-L220",
      },
      {
        path: "src/components/liquid/internal/use-refraction-filter.tsx",
        lines: "560-830",
        url: "https://github.com/alexburlis/glassyui/blob/afe6760/src/components/liquid/internal/use-refraction-filter.tsx#L560-L830",
      },
    ],
    deps: ["@radix-ui/react-switch", "@radix-ui/react-tabs", "clsx"],
    extractability: "moderate",
    extractabilityWhy:
      "The grid, keycap and switch tiles are plain CSS and a few lines of state, but the lens depends on the library's SVG refraction-filter hook and the switches on its preferences provider.",
    strip: [
      "Wallpaper artwork behind the lens",
      "Product copy and the Glassy UI file list",
      "Browser-name badges if the claim does not apply",
    ],
    image: "/sections/glassyui-lens-bento.webp",
    card: "/sections/glassyui-lens-bento.card.webp",
    imageWidth: 1200,
    imageHeight: 1106,
    extracted: null,
  },
  {
    slug: "hextaui-live-demo-bento",
    kind: "bento",
    name: "Bento of live component demos in nested-radius tiles, followed by two-column prose",
    site: {
      name: "HextaUI",
      repo: "preetsuthar17/hextaui",
      url: "https://hextaui.com",
      sha: "6896c83",
      licence: "MIT",
    },
    technique:
      "The grid is `grid-cols-2 lg:grid-cols-4 gap-3`. Each tile is a `col-span-2` `<li>`, and the Questionnaire tile takes `lg:row-span-2` with a flex-1 panel, which gives a 2x2 + 1x1 + 1x1 + 2x1 + 2x1 bento with no explicit areas. Each `.preview-tile` is a muted shell with 4px padding and radius `--radius-2xl`. Its inner `.preview-panel` uses `radius-2xl − 4px` so the corners stay concentric. The panel's border is an `::after` with `box-shadow: inset 0 0 0 var(--hairline)`, where the hairline is resolution-aware (0.25–1px depending on DPR), and the caption link sits in the shell below. Each demo is a real, interactive component imported with `React.lazy`. It mounts only when `useInViewOnce` fires, which is an IntersectionObserver queue that mounts one tile per `requestIdleCallback` inside `startTransition`. The tile then fades in (animate-in fade-in 300ms).",
    whyItWorks:
      "Live, stateful demos (a toggle that fails and flips back, an OTP that only accepts 123456) back up the claim about error and empty states better than a list of features would. The bento's single tall tile keeps the grid from reading as a uniform card wall. The following prose block covers the details without stacking more cards.",
    specs: {
      layout:
        "max-w-5xl band with py-20/28 and a border-top; left-aligned head (eyebrow, h2, lede max-w-xl); 4-col bento of mostly h-56 tiles with one tall tile; then a 2-col prose grid with gap-x-12 gap-y-5",
      type: "Eyebrow 14px at weight 500 in the brand-strong color; h2 Inter 600, 40px/1.1, tracking -0.035em; lede 16px/24px muted; prose 14px/24px muted; captions 14px at weight 500 muted",
      colour:
        "Tile shell var(--muted) (light grey), panel var(--background) white, hairline var(--border); the eyebrow is the orange brand-strong color",
      motion:
        "Each tile mounts lazily when it enters view and fades in over 300ms (motion-safe only); caption color transitions over 150ms on hover. Each demo animates on its own",
    },
    files: [
      {
        path: "components/site/home-sections.tsx",
        lines: "102-154",
        url: "https://github.com/preetsuthar17/hextaui/blob/6896c83/components/site/home-sections.tsx#L102-L154",
      },
      {
        path: "components/site/home-sections.tsx",
        lines: "283-361",
        url: "https://github.com/preetsuthar17/hextaui/blob/6896c83/components/site/home-sections.tsx#L283-L361",
      },
      {
        path: "components/site/home-preview.tsx",
        lines: "12-79",
        url: "https://github.com/preetsuthar17/hextaui/blob/6896c83/components/site/home-preview.tsx#L12-L79",
      },
      {
        path: "components/site/home-preview.tsx",
        lines: "129-183",
        url: "https://github.com/preetsuthar17/hextaui/blob/6896c83/components/site/home-preview.tsx#L129-L183",
      },
      {
        path: "components/site/use-in-view-once.ts",
        lines: "1-79",
        url: "https://github.com/preetsuthar17/hextaui/blob/6896c83/components/site/use-in-view-once.ts#L1-L79",
      },
      {
        path: "app/globals.css",
        lines: "667-717",
        url: "https://github.com/preetsuthar17/hextaui/blob/6896c83/app/globals.css#L667-L717",
      },
    ],
    deps: ["@base-ui/react (the underlying demo components)"],
    extractability: "moderate",
    extractabilityWhy:
      "The tile/panel CSS and grid spans are self-contained, but each tile lazy-imports a demo from the library's own component set (`components/examples/*`, `components/ui/*`), and the copy goes through the i18n `T`/`t` helpers.",
    strip: [
      "HextaUI product copy and GitHub link",
      "Demo-specific copy (questionnaire answers, toggle labels)",
    ],
    image: "/sections/hextaui-live-demo-bento.webp",
    card: "/sections/hextaui-live-demo-bento.card.webp",
    imageWidth: 1200,
    imageHeight: 1408,
    extracted: null,
  },
  {
    slug: "react-spectrum-adaptivity-bento",
    kind: "bento",
    name: "Adaptivity bento: six live demos of the same app under different conditions",
    site: {
      name: "React Spectrum",
      repo: "adobe/react-spectrum",
      url: "https://react-spectrum.adobe.com",
      sha: "9e1fb0a",
      licence: "Apache-2.0",
    },
    technique:
      "Six translucent cards on a 6-column grid (spans 4+2, 3+3, 2+4 at xl) each embed a working copy of the same sample app wrapped in a different environment. Dark mode stacks a dark-scheme copy under a light-scheme copy whose wrapper has overflow: clip and a percentage width; a draggable role=separator handle (react-aria useMove, arrow keys move 20px) sets that width, and the clipped copy is sized 100cqw x 100cqh so it does not reflow as it is cropped. Internationalisation wraps the app in a Provider with locale ar-AE so it mirrors. Reduce motion portals real toasts into the card and toggles a forced reduced-motion flag. High contrast sets system-colour stand-ins as --hcm-* custom properties on a subtree. Font size binds a Slider to a --rem custom property on the demo container so all rem-based sizes scale.",
    whyItWorks:
      "Each claim (dark mode, RTL, reduced motion, high contrast, font scaling) is shown by changing one input on the same real app, so the visitor verifies it instead of reading it.",
    specs: {
      layout:
        "section padding-y 64px, max-width 1600px; grid repeat(6, 1fr) gap 16px; cards padding 32px, radius xl, header row of 3D icon + title + description, demo below at 300-350px tall",
      type: "h2 Adobe Clean Spectrum VF 45px / 800 / leading 52px white; section body 22px/33px white; card title heading token, description body-lg",
      colour:
        "page background: bg.svg over linear-gradient(0deg, #7154fa, #eb1000); cards layer-2 at 80% opacity with elevated shadow; divider handle pink-700",
      motion:
        "drag-driven only (width follows the pointer with no easing); toasts animate with the library's own motion unless the switch forces reduced motion",
    },
    files: [
      {
        path: "packages/dev/s2-docs/pages/s2/home/Home.tsx",
        lines: "55-71",
        url: "https://github.com/adobe/react-spectrum/blob/9e1fb0a/packages/dev/s2-docs/pages/s2/home/Home.tsx#L55-L71",
      },
      {
        path: "packages/dev/s2-docs/pages/s2/home/Home.tsx",
        lines: "244-315",
        url: "https://github.com/adobe/react-spectrum/blob/9e1fb0a/packages/dev/s2-docs/pages/s2/home/Home.tsx#L244-L315",
      },
      {
        path: "packages/dev/s2-docs/pages/s2/home/Home.tsx",
        lines: "628-679",
        url: "https://github.com/adobe/react-spectrum/blob/9e1fb0a/packages/dev/s2-docs/pages/s2/home/Home.tsx#L628-L679",
      },
      {
        path: "packages/dev/s2-docs/pages/s2/home/DarkMode.tsx",
        lines: "1-149",
        url: "https://github.com/adobe/react-spectrum/blob/9e1fb0a/packages/dev/s2-docs/pages/s2/home/DarkMode.tsx#L1-L149",
      },
      {
        path: "packages/dev/s2-docs/pages/s2/home/ReduceMotion.tsx",
        lines: "1-66",
        url: "https://github.com/adobe/react-spectrum/blob/9e1fb0a/packages/dev/s2-docs/pages/s2/home/ReduceMotion.tsx#L1-L66",
      },
      {
        path: "packages/dev/s2-docs/pages/s2/home/HCM.tsx",
        lines: "1-61",
        url: "https://github.com/adobe/react-spectrum/blob/9e1fb0a/packages/dev/s2-docs/pages/s2/home/HCM.tsx#L1-L61",
      },
      {
        path: "packages/dev/s2-docs/pages/s2/home/Rems.tsx",
        lines: "1-48",
        url: "https://github.com/adobe/react-spectrum/blob/9e1fb0a/packages/dev/s2-docs/pages/s2/home/Rems.tsx#L1-L48",
      },
      {
        path: "packages/dev/s2-docs/pages/s2/home/Mobile.tsx",
        lines: "1-360",
        url: "https://github.com/adobe/react-spectrum/blob/9e1fb0a/packages/dev/s2-docs/pages/s2/home/Mobile.tsx#L1-L360",
      },
      {
        path: "packages/dev/s2-docs/pages/s2/home/ExampleApp.tsx",
        lines: "1-482",
        url: "https://github.com/adobe/react-spectrum/blob/9e1fb0a/packages/dev/s2-docs/pages/s2/home/ExampleApp.tsx#L1-L482",
      },
      {
        path: "packages/dev/s2-docs/pages/s2/home/ExampleApp2.tsx",
        lines: "1-731",
        url: "https://github.com/adobe/react-spectrum/blob/9e1fb0a/packages/dev/s2-docs/pages/s2/home/ExampleApp2.tsx#L1-L731",
      },
    ],
    deps: ["@react-spectrum/s2 (components and the build-time style macro)", "react-aria"],
    extractability: "hard",
    extractabilityWhy:
      "Everything is styled with the Spectrum 2 style macro and built from S2 components; the ideas port (clipped twin for before/after, scoped --rem, locale provider) but the code does not.",
    strip: [
      "Adobe logo and Adobe Clean typeface (proprietary)",
      "Spectrum 3D illustrations",
      "avatar photo",
      "copy",
    ],
    image: "/sections/react-spectrum-adaptivity-bento.webp",
    card: "/sections/react-spectrum-adaptivity-bento.card.webp",
    imageWidth: 1200,
    imageHeight: 1648,
    extracted: null,
  },
  {
    slug: "spell-ui-shader-bento-hero",
    kind: "bento",
    name: "Centered hero over a live-component bento with shader tiles",
    site: {
      name: "Spell UI",
      repo: "xxtomm/spell-ui",
      url: "https://spell.sh",
      sha: "a6441b7",
      licence: "MIT",
    },
    technique:
      "A short centered hero (BlurReveal headline that staggers letters in at 0.03/speed s with a blur via motion/react, two RichButtons) sits above a grid-flow-dense bento: lg:grid-cols-4, a 2x2 Light Rays tile, a 2-row Perspective Book tile pinned to column 4, row 2, a 2-wide Animated Gradient tile and four 1x1 tiles with live demos. Light Rays is a three.js full-screen quad whose fragment shader sums two ray sources at y -0.4/-0.5 using sin/cos of the pixel angle with seeds plus time, mixing #2060DF and white. Animated Gradient is a raw WebGL2 shader with presets (Prism) and light-theme colours from next-themes. Perspective Book rotates its cover rotateY(-20deg) and scales 1.066 inside perspective 900px on hover, with a rotated spine face. Both shader tiles overlay a two-line label: sans semibold plus serif italic.",
    whyItWorks:
      "Putting the two shader backgrounds in the largest tiles gives the grid strong focal points, and the sans-plus-italic-serif label pairing keeps them from reading as plain demos.",
    specs: {
      layout:
        "Hero max-w-[700px], gap-6; bento max-w-[1400px], gap-4, rounded-2xl bordered tiles with shadow-inner, min-h 300/400px for big tiles and 200/240px for small; tile name bottom-left text-sm muted",
      type: "Headline Geist 500, 3xl/4xl/5xl, letter-spacing -0.02em; body base/lg muted; tile labels 4xl/5xl semibold tracking-tighter plus serif italic medium",
      colour: "bg oklch(0.1149 0 0); rays #2060DF and #ffffff; blue RichButton; neutral borders",
      motion:
        "BlurReveal on load; rays animate (speed 10) continuously; gradient shader loops; book tilts over 300ms ease-out on hover; buttons scale 0.97 on press",
    },
    files: [
      {
        path: "components/hero.tsx",
        lines: "14-112",
        url: "https://github.com/xxtomm/spell-ui/blob/a6441b7/components/hero.tsx#L14-L112",
      },
      {
        path: "registry/spell-ui/light-rays.tsx",
        lines: "44-401",
        url: "https://github.com/xxtomm/spell-ui/blob/a6441b7/registry/spell-ui/light-rays.tsx#L44-L401",
      },
      {
        path: "registry/spell-ui/animated-gradient.tsx",
        lines: "1-600",
        url: "https://github.com/xxtomm/spell-ui/blob/a6441b7/registry/spell-ui/animated-gradient.tsx#L1-L600",
      },
      {
        path: "registry/spell-ui/perspective-book.tsx",
        lines: "1-153",
        url: "https://github.com/xxtomm/spell-ui/blob/a6441b7/registry/spell-ui/perspective-book.tsx#L1-L153",
      },
      {
        path: "registry/spell-ui/blur-reveal.tsx",
        lines: "1-115",
        url: "https://github.com/xxtomm/spell-ui/blob/a6441b7/registry/spell-ui/blur-reveal.tsx#L1-L115",
      },
    ],
    deps: ["three", "motion", "next-themes", "lucide-react"],
    extractability: "moderate",
    extractabilityWhy:
      "Grid and tiles are plain Tailwind, and each tile component is a single registry file, but the shader tiles pull in three.js and raw WebGL2.",
    strip: [
      "Spell UI logo and copy",
      "Spotify card album art and track/artist",
      "signature 'Spell Studio' text",
      "sponsor slots and the Carbon ad",
    ],
    image: "/sections/spell-ui-shader-bento-hero.webp",
    card: "/sections/spell-ui-shader-bento-hero.card.webp",
    imageWidth: 1200,
    imageHeight: 1432,
    extracted: null,
  },
  {
    slug: "startup-page-widget-bento",
    kind: "bento",
    name: "Widget dashboard with joinable cards and sampled seam gradients",
    site: {
      name: "Startup Page",
      repo: "timh-dev/startup-page",
      url: "https://box-start-page.vercel.app",
      sha: "01352d6",
      licence: "MIT",
    },
    technique:
      "Widgets sit on a free-placement cell grid (default 7 columns, pages of 4 rows, sizes small 1x1 to feature 3x2) and are absolutely positioned with transform translate(x*cell, rowTop(y)). Two touching cards can be 'joined': joins.ts finds shared seams, union-finds them into groups, and traces the union of the card rects plus gap-bridge rects into one rectilinear outline whose corners are rounded with quadratic curves (convex outward, concave filleted, short bridge edges sharing the radius). That path becomes both an SVG mask (data-URI) on each card and a clipPath for an SVG fill layer under the cards; the gap is filled with 8 strips per seam, each a linearGradient between colours sampled from the two cards' facing edges (edgeColor.ts draws the on-screen img/video/canvas region into a 4x4 canvas, honouring object-fit, and averages it), blurred with feGaussianBlur and resampled every 2.5s. Cards of the same media type can instead merge into one photo/video spanning the group ('window' mode keeps gaps).",
    whyItWorks:
      "Joining lets a user turn a uniform tile grid into compound shapes, and sampling real edge colours makes the bridge look like the two cards are one surface rather than two boxes with a filled gap.",
    specs: {
      layout:
        "square cells, paged rows with up/down page dots at right; tiles small/wide/tall/large/feature; drop targets and ghost while editing",
      type: "Inter Variable 600 ~15px for widget text; section labels uppercase tracked small caps style; clock large numerals",
      colour:
        "warm beige background (theme palettes in src/lib/theme-palettes.ts); cards var(--card); join shadow drop-shadow(0 1px 1.5px rgb(0 0 0/0.08)) drop-shadow(0 10px 24px rgb(0 0 0/0.1))",
      motion:
        "edge colours resampled every 2.5s; live widgets (Windy iframe, solar-graph canvas, WebGL globe, video) animate on their own; drag/resize previews in edit mode",
    },
    files: [
      {
        path: "src/features/dashboard/layout/joins.ts",
        lines: "1-237",
        url: "https://github.com/timh-dev/startup-page/blob/01352d6/src/features/dashboard/layout/joins.ts#L1-L237",
      },
      {
        path: "src/features/dashboard/layout/edgeColor.ts",
        lines: "1-103",
        url: "https://github.com/timh-dev/startup-page/blob/01352d6/src/features/dashboard/layout/edgeColor.ts#L1-L103",
      },
      {
        path: "src/features/dashboard/layout/grid.ts",
        lines: "1-229",
        url: "https://github.com/timh-dev/startup-page/blob/01352d6/src/features/dashboard/layout/grid.ts#L1-L229",
      },
      {
        path: "src/features/dashboard/pages.tsx",
        lines: "55-58",
        url: "https://github.com/timh-dev/startup-page/blob/01352d6/src/features/dashboard/pages.tsx#L55-L58",
      },
      {
        path: "src/features/dashboard/pages.tsx",
        lines: "102-105",
        url: "https://github.com/timh-dev/startup-page/blob/01352d6/src/features/dashboard/pages.tsx#L102-L105",
      },
      {
        path: "src/features/dashboard/pages.tsx",
        lines: "240-330",
        url: "https://github.com/timh-dev/startup-page/blob/01352d6/src/features/dashboard/pages.tsx#L240-L330",
      },
      {
        path: "src/features/dashboard/pages.tsx",
        lines: "840-900",
        url: "https://github.com/timh-dev/startup-page/blob/01352d6/src/features/dashboard/pages.tsx#L840-L900",
      },
      {
        path: "src/assets/styles/design-system.css",
        lines: "1602-1613",
        url: "https://github.com/timh-dev/startup-page/blob/01352d6/src/assets/styles/design-system.css#L1602-L1613",
      },
    ],
    deps: ["react-icons", "kbar", "zustand", "react-router-dom"],
    extractability: "hard",
    extractabilityWhy:
      "The join geometry and edge sampler are pure modules, but rendering is woven through a 1,100-line dashboard page tied to settings stores, edit mode and the widget registry; this is an app, not a landing section.",
    strip: [
      "all photos and Unsplash imagery",
      "Windy embed",
      "bookmark names and favicons",
      "location and city names",
      "weather API prompts",
    ],
    image: "/sections/startup-page-widget-bento.webp",
    card: "/sections/startup-page-widget-bento.card.webp",
    imageWidth: 1200,
    imageHeight: 750,
    extracted: null,
  },
  {
    slug: "supabase-product-bento",
    kind: "bento",
    name: "Product bento with hover-activated micro-visuals",
    site: {
      name: "Supabase",
      repo: "supabase/supabase",
      url: "https://supabase.com",
      sha: "db0dee4",
      licence: "Apache-2.0",
    },
    technique:
      "A 12-column grid (`md:grid-cols-12`, Database `xl:col-span-6`, every other card `xl:col-span-3`, fixed `sm:h-[400px]`) of link cards. Each card puts an absolutely positioned visual behind z-10 copy, and the visuals stay idle until the card's `group` is hovered. Storage and Data APIs are CSS marquees (`animate-marquee` 35s linear, `marquee-reverse` 30s) held at `animation-play-state: paused` by a `.pause` utility and started by `group-hover:run`. Database and Vector move an SVG `radialGradient` stroke (brand green to `--foreground-lighter`) to follow the window `mousemove` position. Realtime moves two fake collaborator cursors in the opposite direction to the pointer (`transform 0.75s/1s ease-out`) and pins a brand-green 'typing' pill to the real cursor. Edge Functions runs typed.js to swap 'deploy' for 'serve' after a 200ms intent delay. Each card body sits in a 1px gradient-border `Panel` (outer `p-px bg-linear-to-b from-border`, inner `bg-surface-75`).",
    whyItWorks:
      "Seven products share one card shell and type scale, so the grid reads as a single platform. Each card gets a small mechanical demo that only plays on hover, so the resting page stays calm and the motion appears where the visitor is pointing. The muted closing line 'Use one or all…' sums up the grid without adding another card.",
    specs: {
      layout:
        "SectionContainer grid: 1 col → sm 2 → md 12 cols; gap-4 (xl:gap-3, 2xl:gap-6). Row 1: Database 6 + Auth 3 + Functions 3; row 2: Storage, Realtime, Vector, Data APIs at 3 each. Cards are 400px tall, p-4 sm:py-6, radius var(--radius-xl).",
      type: "Card title 16px/24px Manrope 600 (font-heading via base h2 rule); body 14px/20px Inter 450 in foreground-lighter, with key phrases in <strong> reset to font-normal + text-foreground for an inline two-tone. Footer line text-xl sm:text-2xl, tracking -.01rem.",
      colour:
        "Light theme: surface-75 card on near-white, 1px border gradient from --border to --border/50, copy foreground-lighter, accents hsl(var(--brand-default)) green. Dark-mode variants are separate SVG/PNG assets.",
      motion:
        "Storage/Data APIs: translateX marquee 35s/30s linear infinite, paused until hover. Realtime: cursor follow with 0.75s and 1s ease-out transitions, typing dots pulse 600ms cubic-bezier(0.4,0,0.6,1) with 200ms/400ms stagger. Database/Vector: gradient stroke tracks the pointer. Functions: typed.js typeSpeed 40, backSpeed 30. Auth: crossfade to an 'active' SVG on hover. Realtime is skipped under prefers-reduced-motion.",
    },
    files: [
      {
        path: "apps/www/components/Products/index.tsx",
        lines: "34-218",
        url: "https://github.com/supabase/supabase/blob/db0dee4/apps/www/components/Products/index.tsx#L34-L218",
      },
      {
        path: "apps/www/components/Products/ProductCard.tsx",
        lines: "11-116",
        url: "https://github.com/supabase/supabase/blob/db0dee4/apps/www/components/Products/ProductCard.tsx#L11-L116",
      },
      {
        path: "apps/www/components/Panel/Panel.tsx",
        lines: "22-111",
        url: "https://github.com/supabase/supabase/blob/db0dee4/apps/www/components/Panel/Panel.tsx#L22-L111",
      },
      {
        path: "apps/www/components/Products/DatabaseVisual.tsx",
        lines: "11-146",
        url: "https://github.com/supabase/supabase/blob/db0dee4/apps/www/components/Products/DatabaseVisual.tsx#L11-L146",
      },
      {
        path: "apps/www/components/Products/RealtimeVisual.tsx",
        lines: "10-185",
        url: "https://github.com/supabase/supabase/blob/db0dee4/apps/www/components/Products/RealtimeVisual.tsx#L10-L185",
      },
      {
        path: "apps/www/components/Products/StorageVisual.tsx",
        lines: "9-43",
        url: "https://github.com/supabase/supabase/blob/db0dee4/apps/www/components/Products/StorageVisual.tsx#L9-L43",
      },
      {
        path: "apps/www/components/Products/DataAPIsVisual.tsx",
        lines: "10-58",
        url: "https://github.com/supabase/supabase/blob/db0dee4/apps/www/components/Products/DataAPIsVisual.tsx#L10-L58",
      },
      {
        path: "apps/www/components/Products/FunctionsVisual.tsx",
        lines: "12-118",
        url: "https://github.com/supabase/supabase/blob/db0dee4/apps/www/components/Products/FunctionsVisual.tsx#L12-L118",
      },
      {
        path: "apps/www/components/Products/AuthVisual.tsx",
        lines: "9-58",
        url: "https://github.com/supabase/supabase/blob/db0dee4/apps/www/components/Products/AuthVisual.tsx#L9-L58",
      },
      {
        path: "apps/www/styles/globals.css",
        lines: "238-255",
        url: "https://github.com/supabase/supabase/blob/db0dee4/apps/www/styles/globals.css#L238-L255",
      },
      {
        path: "apps/www/styles/globals.css",
        lines: "307-314",
        url: "https://github.com/supabase/supabase/blob/db0dee4/apps/www/styles/globals.css#L307-L314",
      },
    ],
    deps: ["motion", "typed.js", "lucide-react", "next/image"],
    extractability: "hard",
    extractabilityWhy:
      "Four of the seven visuals are pre-drawn light/dark SVG or PNG assets under /images/index/products, and the code relies on Supabase theme tokens (surface-75, foreground-lighter, brand-default), `common`/`ui` workspace helpers and product data from shared-data.",
    strip: [
      "Supabase product names and copy",
      "Postgres elephant artwork (database-light/dark.png)",
      "OpenAI and Hugging Face logos",
      "fake user emails in auth.svg",
      "Supabase brand green",
      "Manrope/Inter are open fonts, but the heading/body pairing is part of the Supabase identity",
    ],
    image: "/sections/supabase-product-bento.webp",
    card: "/sections/supabase-product-bento.card.webp",
    imageWidth: 1200,
    imageHeight: 791,
    extracted: null,
  },
  {
    slug: "tween-ui-miniature-bento",
    kind: "bento",
    name: "Component bento with looping CSS miniatures",
    site: {
      name: "Tween UI",
      repo: "StaticMania/tween-ui",
      url: "https://tween-ui.staticmania.com",
      sha: "74be54d",
      licence: "MIT",
    },
    technique:
      "Eight catalogue cards sit on a 12-column grid with hand-assigned spans (6/3/3, 4/8, 3/3/6). Instead of mounting the real components, each card's 208px stage shows a purpose-built miniature made of a few divs driven by a looping CSS keyframe: e.g. the button's lime pill animates `left` and `width` through expand-and-park states (3.2s), the logo orbit is a dashed ring spinning 9s linear with children running the same keyframe in reverse to stay upright. All miniatures share the library's easing token (cubic-bezier(0.32, 0.72, 0, 1)) and are declared as Tailwind `--animate-preview-*` theme values, with `motion-reduce:animate-none`. Titles and descriptions come from the registry so the grid cannot drift from the docs.",
    whyItWorks:
      "Abstract loops show what each component does without loading GSAP-driven components eight times on the landing page, and uneven spans stop the catalogue reading as a uniform tile wall.",
    specs: {
      layout:
        "container; header row with title left and button right; grid gap 20px; each card = 208px stage with bottom border + text block with a 32px round arrow chip",
      type: "Outfit; h2 56px/1.02, 500, -0.035em; card title 16px 500; description 14px relaxed",
      colour:
        "stage bg muted/30 with masked 16px dot grid; miniatures in teal #045f64, lime #c6f56f and soft teal #9fd4d6",
      motion:
        "per-card infinite CSS loops between 3.2s and 9s (pill, label, tabs, roll, flip, spin, pop, caption, open, morph, fan); section reveal is a GSAP stagger on scroll; card hover lifts 2px over 500ms",
    },
    files: [
      {
        path: "apps/docs/components/landing/showcase.tsx",
        lines: "9-94",
        url: "https://github.com/StaticMania/tween-ui/blob/74be54d/apps/docs/components/landing/showcase.tsx#L9-L94",
      },
      {
        path: "apps/docs/components/landing/showcase-previews.tsx",
        lines: "1-33",
        url: "https://github.com/StaticMania/tween-ui/blob/74be54d/apps/docs/components/landing/showcase-previews.tsx#L1-L33",
      },
      {
        path: "apps/docs/components/landing/previews/icon-trail-preview.tsx",
        lines: "1-14",
        url: "https://github.com/StaticMania/tween-ui/blob/74be54d/apps/docs/components/landing/previews/icon-trail-preview.tsx#L1-L14",
      },
      {
        path: "apps/docs/components/landing/previews/logo-orbit-preview.tsx",
        lines: "1-27",
        url: "https://github.com/StaticMania/tween-ui/blob/74be54d/apps/docs/components/landing/previews/logo-orbit-preview.tsx#L1-L27",
      },
      {
        path: "apps/docs/app/globals.css",
        lines: "14-60",
        url: "https://github.com/StaticMania/tween-ui/blob/74be54d/apps/docs/app/globals.css#L14-L60",
      },
    ],
    deps: ["gsap", "@gsap/react", "lucide-react"],
    extractability: "moderate",
    extractabilityWhy:
      "Card shell and keyframes are portable, but entries are looked up in the site's registry and each miniature is specific to one Tween UI component.",
    strip: [
      "component names and descriptions",
      "brand teal/lime palette",
      "eyebrow pill",
      "IconTrailButton",
    ],
    image: "/sections/tween-ui-miniature-bento.webp",
    card: "/sections/tween-ui-miniature-bento.card.webp",
    imageWidth: 1200,
    imageHeight: 1352,
    extracted: null,
  },
  {
    slug: "flightcn-example-explorer",
    kind: "features",
    name: "Example explorer: map preview, grouped selector and matching code panel",
    site: {
      name: "flightcn",
      repo: "ridemountainpig/flightcn",
      url: "https://flightcn.yencheng.dev",
      sha: "5428a36",
      licence: "MIT",
    },
    technique:
      "One bordered tray (rounded-2xl, p-3, bg slate-100/60) contains a grid `xl:grid-cols-[minmax(0,1fr)_minmax(0,19rem)]` with three cells: a 608px-tall MapLibre preview, a scrollable selector of 13 examples grouped under Routes/Tracking/Networks/Trails, and a full-width details card with a Shiki-highlighted snippet. A single `selectedExampleId` state drives all three: `renderExample(id, animated)` is a switch that returns the actual registry components (routes, tracker, network, range rings, altitude-coloured trail, flow of 30 aircraft), while the config row supplies map centre, zoom, projection (globe for one example) and the code string. Animated examples get a play/stop button over the map; a `useResponsiveZoom` hook adjusts zoom by window width. Selector buttons use `aria-pressed` and an orange-50 fill with a dot that turns orange-600.",
    whyItWorks:
      "Thirteen capabilities are shown in the space of one, and the code under the map is always the code for what is on screen, so browsing doubles as documentation. Grouping the list by task rather than by component name lets a visitor find their own use case.",
    specs: {
      layout:
        "Section header (kicker, H2, one line) then tray. Grid gap 16px; map cell h-72/h-96/h-120/h-152 by breakpoint; selector 19rem wide and the same 608px height with internal scroll at xl; details card spans both columns. On narrow screens order is map, selector, details.",
      type: "Geist. H2 clamp(28px, 3vw, 42px)/500/-0.045em/1.15. Selector label 14px/500 with 12px sublabel; group headings 10px/600 uppercase tracking-widest; details title 18-20px/600; code 11-12px mono.",
      colour:
        "Background #fafaf8; tray border #dfe3db; cards white at 92% with `border-black/8`; map placeholder #ececeb; active item bg #fcf4eb, border #f0cda6, dot #c65d24; code block bg #1d241c.",
      motion:
        "Selector items transition colours only. Map content animates per example (aircraft along arcs 5000-12000ms, flow particles), all switched off by prefers-reduced-motion or the stop button. No section entrance animation.",
    },
    files: [
      {
        path: "src/components/home/showcase-section.tsx",
        lines: "137-542",
        url: "https://github.com/ridemountainpig/flightcn/blob/5428a36/src/components/home/showcase-section.tsx#L137-L542",
      },
      {
        path: "src/components/home/home-config.ts",
        lines: "1-549",
        url: "https://github.com/ridemountainpig/flightcn/blob/5428a36/src/components/home/home-config.ts#L1-L549",
      },
      {
        path: "src/components/ui/shiki-code-block.tsx",
        lines: null,
        url: "https://github.com/ridemountainpig/flightcn/blob/5428a36/src/components/ui/shiki-code-block.tsx",
      },
      {
        path: "src/lib/map-responsive-zoom.ts",
        lines: "31-45",
        url: "https://github.com/ridemountainpig/flightcn/blob/5428a36/src/lib/map-responsive-zoom.ts#L31-L45",
      },
      {
        path: "src/app/globals.css",
        lines: "252-274",
        url: "https://github.com/ridemountainpig/flightcn/blob/5428a36/src/app/globals.css#L252-L274",
      },
    ],
    deps: [
      "maplibre-gl",
      "shiki",
      "framer-motion",
      "lucide-react",
      "@turf/great-circle",
      "@turf/bearing",
      "d3-geo",
    ],
    extractability: "moderate",
    extractabilityWhy:
      "The three-pane shell is generic and about 250 lines, but every example renders components from the 2,100-line flight registry and the satellite registry.",
    strip: [
      "Flight and satellite example content and copy",
      "ISS/asteroid SVG icons in public/showcase",
      "CARTO basemap styles",
      "Airline codes and flight numbers in the examples",
    ],
    image: "/sections/flightcn-example-explorer.webp",
    card: "/sections/flightcn-example-explorer.card.webp",
    imageWidth: 1200,
    imageHeight: 997,
    extracted: null,
  },
  {
    slug: "honestui-retheme-grid",
    kind: "features",
    name: "Live retheme panel over a grid of real components",
    site: {
      name: "Honest UI",
      repo: "honestui/honestui",
      url: "https://honestui.com",
      sha: "89235f05d558b8bb236fcce0663137b5cc0d747d",
      licence: "MIT",
    },
    technique:
      "A ThemeScope provider at page root re-declares the design-token layer on a wrapper div via data-accent-color, data-gray-color, data-density, data-theme and inline --hui-radius-1..6 variables (radius scale [6,10,12,16,20,28] times a slider multiplier). The control bar uses visually hidden radio inputs inside labelled segments, a Slider (0-2, step 0.05) and a dark-mode Switch (next-themes); once anything differs from default it prints the exact root attributes as JSX with a copy button. Below, a 3-column grid of real cards (sign-up form, area chart, members, notifications, storage, checklist) reads the same tokens, with flex columns whose last child grows so all three bottoms align at any density. The whole section is a 32px-radius rounded panel with the halftone Tide wave behind the intro.",
    whyItWorks:
      "Because the scope wraps the entire page, choosing an accent recolours this grid and every other section at once, which proves the token claim better than isolated swatches; the generated code closes the loop.",
    specs: {
      layout:
        "Rounded container width calc(100% - 2*clamp(8px,1.7vw,24px)), margin-top 200px, inner padding 104px 0 96px; theme bar card (radius 20px, shadow 0 20px 56px -12px rgb(0 0 0/.3)); 3-col specimens grid gap 20px.",
      type: "Intro Geist 54px weight 470, tracking -0.04em, white h2 over the sea with quieter second line; card titles ~24px.",
      colour:
        "Accent default #2563ff (Indigo token), Orange oklch(0.6908 0.1909 45.02), Mint oklch(0.8696 0.0999 177.98); neutrals Gray/Mauve/Slate/Sage token sets.",
      motion:
        "Halftone WebGL wave behind the heading (same Tide as hero); copy confirmation resets after 1800ms; otherwise token changes apply instantly.",
    },
    files: [
      {
        path: "components/landing/retheme.tsx",
        lines: "1-353",
        url: "https://github.com/honestui/honestui/blob/89235f05d558b8bb236fcce0663137b5cc0d747d/components/landing/retheme.tsx#L1-L353",
      },
      {
        path: "components/landing/theme-scope.tsx",
        lines: "1-116",
        url: "https://github.com/honestui/honestui/blob/89235f05d558b8bb236fcce0663137b5cc0d747d/components/landing/theme-scope.tsx#L1-L116",
      },
      {
        path: "components/landing/landing.module.css",
        lines: "2431-2640",
        url: "https://github.com/honestui/honestui/blob/89235f05d558b8bb236fcce0663137b5cc0d747d/components/landing/landing.module.css#L2431-L2640",
      },
      {
        path: "app/page.tsx",
        lines: "30-32",
        url: "https://github.com/honestui/honestui/blob/89235f05d558b8bb236fcce0663137b5cc0d747d/app/page.tsx#L30-L32",
      },
    ],
    deps: [
      "next-themes",
      "@base-ui/react",
      "honestui (local UI components)",
      "echarts (area chart, via landing-area-chart)",
    ],
    extractability: "moderate",
    extractabilityWhy:
      "The scope/attribute pattern is small and clean, but it only works on top of the library's token CSS (data-accent-color selectors, density.css).",
    strip: ["Sample people names and data", "GitHub icon"],
    image: "/sections/honestui-retheme-grid.webp",
    card: "/sections/honestui-retheme-grid.card.webp",
    imageWidth: 1200,
    imageHeight: 944,
    extracted: null,
  },
  {
    slug: "hyper-elements-agent-loop",
    kind: "features",
    name: "Four-step agent loop pipeline with return path",
    site: {
      name: "Hyper Elements",
      repo: "hyper-elements/hyper-elements",
      url: "https://hyperelements.dev",
      sha: "6ce30bb5d8907aab2ebe455f483ad7a575a54ae9",
      licence: "MIT",
    },
    technique:
      "An ordered list in a 4-column grid (gap 28px); each step has a numbered 34px badge, title and subtitle above a dark #0e0e0e card holding real artifacts: JSX with the offending prop marked, four client screenshots with warning captions, validate()/lint/spam-score output with a meter, and a red/green diff with pass chips. A ::after '→' sits between columns. A script steps an .on class through the four nodes every 1400ms (only while 30% visible) which inverts the number badge and adds a 2px ring box-shadow to the card; a fifth tick adds .returning to the loop, brightening an SVG return path (rounded rectangle path under the cards, non-scaling stroke, dash 10 24 flowing -34 over 1.6s) back to step one.",
    whyItWorks:
      "Showing every stage's real output side by side, with a light that walks the sequence and then travels the return line, conveys an iterative loop better than a static four-icon diagram.",
    specs: {
      layout:
        "Centred heading + subtitle, 4 equal columns, cards min-height 248px with 16px padding, return SVG 48px tall inset 12.5% each side, centred label below.",
      type: "Geist 600, 46px, tracking -0.04em section title; step h3 18px weight 650; captions 13px; card text Geist Mono 11.5-12px.",
      colour:
        "Cards #0e0e0e with #a1a1a1/#ededed code; warning amber #f5b971 (mark bg rgba(245,185,113,.14), dashed underline); errors red, diff adds green.",
      motion:
        "Active-step highlight every 1400ms (0.3s transitions); return path dash flow 1.6s linear infinite; section .reveal fade/translateY(10px) 0.6s; all disabled under reduced motion.",
    },
    files: [
      {
        path: "apps/website/src/components/AgentLoop.astro",
        lines: "1-194",
        url: "https://github.com/hyper-elements/hyper-elements/blob/6ce30bb5d8907aab2ebe455f483ad7a575a54ae9/apps/website/src/components/AgentLoop.astro#L1-L194",
      },
      {
        path: "apps/website/src/pages/index.astro",
        lines: "84-91",
        url: "https://github.com/hyper-elements/hyper-elements/blob/6ce30bb5d8907aab2ebe455f483ad7a575a54ae9/apps/website/src/pages/index.astro#L84-L91",
      },
      {
        path: "apps/website/src/styles/global.css",
        lines: "310-313",
        url: "https://github.com/hyper-elements/hyper-elements/blob/6ce30bb5d8907aab2ebe455f483ad7a575a54ae9/apps/website/src/styles/global.css#L310-L313",
      },
    ],
    deps: [],
    extractability: "clean",
    extractabilityWhy:
      "Single Astro file with static markup, ~20 lines of vanilla JS and scoped CSS; only the client screenshots are external images.",
    strip: [
      "Email client screenshots (/generated/clients/*.png)",
      "product-specific JSX, lint rule names and copy",
    ],
    image: "/sections/hyper-elements-agent-loop.webp",
    card: "/sections/hyper-elements-agent-loop.card.webp",
    imageWidth: 1200,
    imageHeight: 792,
    extracted: "agent-loop-pipeline",
  },
  {
    slug: "keyframery-motion-picker",
    kind: "features",
    name: "Motion style picker that retimes the whole page",
    site: {
      name: "Keyframery",
      repo: "keyframery/keyframery",
      url: "https://keyframery.com",
      sha: "b30fb4d",
      licence: "MIT",
    },
    technique:
      "Two-column panel: copy, a five-option radiogroup (first option spans both columns via sm:first:col-span-2) and a copyable code line on the left; two live component demos on the right. Choosing an option writes data-motion on <html> (persisted in localStorage). Every duration in the library is written calc(Nms * var(--kf-speed, 1)) and every easing reads --ease-spring / --ease-pop, which the five [data-motion] selectors redefine: speed 0.6 to 1.35 and spring curves expressed as CSS linear() point lists, with --kf-flourish switching overshoot effects off for the default. The picker cards themselves use the same tokens, so they respond in the style just chosen.",
    whyItWorks:
      "The control is the claim: one attribute changes how every component on the page moves, and the visitor proves it by pressing a card and then using the demos beside it.",
    specs: {
      layout:
        "panel max-w 1400px, radius 36px, py 112px; inner grid lg:grid-cols-[1.05fr_1fr] gap 64px; picker grid sm:grid-cols-2 gap 12px; demos stacked at 290px each",
      type: "h2 display 52px / 600 / -0.035em / leading 1.05; body 17px; card title 15px/600, pace label mono 11px white/45",
      colour:
        "panel #0e0f13 glass; selected card white/7% with ring #8098ff/60 and #8098ff dot; idle white/2% ring white/10; one blurred (80px) three-colour radial orb at 35% opacity bottom-left; demo wells #0a0b0f",
      motion:
        "card press scale 0.98 over calc(200ms * --kf-speed) with --ease-pop; all demo motion driven by the selected style's tokens; transitions removed under prefers-reduced-motion",
    },
    files: [
      {
        path: "site/components/landing/sections.tsx",
        lines: "228-262",
        url: "https://github.com/keyframery/keyframery/blob/b30fb4d/site/components/landing/sections.tsx#L228-L262",
      },
      {
        path: "site/components/landing/scenes.tsx",
        lines: "160-205",
        url: "https://github.com/keyframery/keyframery/blob/b30fb4d/site/components/landing/scenes.tsx#L160-L205",
      },
      {
        path: "src/index.css",
        lines: "98-143",
        url: "https://github.com/keyframery/keyframery/blob/b30fb4d/src/index.css#L98-L143",
      },
      {
        path: "src/components/primitives/preferences.tsx",
        lines: "1-61",
        url: "https://github.com/keyframery/keyframery/blob/b30fb4d/src/components/primitives/preferences.tsx#L1-L61",
      },
      {
        path: "site/components/demo.tsx",
        lines: "20-103",
        url: "https://github.com/keyframery/keyframery/blob/b30fb4d/site/components/demo.tsx#L20-L103",
      },
    ],
    deps: ["@ui-sdk/react (preference store and demos)"],
    extractability: "moderate",
    extractabilityWhy:
      "The token scheme (speed multiplier + swappable linear() easings on a root attribute) is portable CSS, but the picker is wired to the library's preference store and the demos are library components.",
    strip: ["copy", "the slider and switch demo content"],
    image: "/sections/keyframery-motion-picker.webp",
    card: "/sections/keyframery-motion-picker.card.webp",
    imageWidth: 1200,
    imageHeight: 775,
    extracted: null,
  },
  {
    slug: "payload-feature-accordion",
    kind: "features",
    name: "Single-open feature accordion driving a crossfading product render in a crosshair-marked frame",
    site: {
      name: "Payload",
      repo: "payloadcms/website",
      url: "https://payloadcms.com",
      sha: "b84732f",
      licence: "MIT",
    },
    technique:
      "Desktop and mobile are separate components toggled by CSS at mid-break. On desktop the accordion (`@faceless-ui/collapsibles`, `allowMultiple={false}`, 500ms ease-in-out) sits in `cols-4`, and every item's media is rendered at once as `position: absolute; top: 50%; translateY(-50%)` layers whose inline opacity is 1 only for the active index (0.5s ease-in-out crossfade). A ResizeObserver on the active media sets the backing panel's height to `mediaHeight + 8rem`, so the scanline panel (with four 1rem crosshair icons at its corners, offset -0.5rem) always frames the current image. The active row gets a 2px white left bar via `::before` opacity, a rotated chevron and `pointer-events: none`; the heading is split into words that framer-motion slides up from `y: 150%, rotate: 10` with a 0.075s stagger over 1.125s when scrolled into view.",
    whyItWorks:
      "Only one description is ever open, so the left column stays short while the large render on the right carries the visual weight. The crosshair corners and scanline fill tie the image to the page's visible grid, so a floating 3D render looks placed on the grid instead of pasted in.",
    specs: {
      layout:
        "Content cols-4 (start-1 or start-13 depending on 'alignment'); media panel start-9 cols-8 (or 6/12 for inset/wide); media absolutely centred vertically; toggler padding 1.5rem; intro padding-bottom 3.5rem",
      type: "Leader h6 mixin 13px, letter-spacing 0.25em, uppercase, #4d90b2; heading h3 mixin 2rem/1 weight 500, -0.05em; toggler titles weight 500; description 16px/150%",
      colour:
        "Black background; inactive titles rgba(255,255,255,0.5), active #fff; dividers rgba(255,255,255,0.125); active bar 2px #fff; crosshairs at opacity 0.5",
      motion:
        "Media crossfade opacity 0.5s ease-in-out; collapsible height 500ms ease-in-out; chevron rotate 0.3s; left bar opacity 0.3s; heading word reveal y 150%->0 and rotate 10->0, 1.125s cubic-bezier(0.165,0.84,0.44,1), stagger 0.075s, triggered by useInView; link arrow translateX(10px) on hover",
    },
    files: [
      {
        path: "src/components/blocks/MediaContentAccordion/index.tsx",
        lines: "18-47",
        url: "https://github.com/payloadcms/website/blob/b84732f/src/components/blocks/MediaContentAccordion/index.tsx#L18-L47",
      },
      {
        path: "src/components/blocks/MediaContentAccordion/index.module.scss",
        lines: "1-22",
        url: "https://github.com/payloadcms/website/blob/b84732f/src/components/blocks/MediaContentAccordion/index.module.scss#L1-L22",
      },
      {
        path: "src/components/blocks/MediaContentAccordion/Desktop/index.tsx",
        lines: "27-428",
        url: "https://github.com/payloadcms/website/blob/b84732f/src/components/blocks/MediaContentAccordion/Desktop/index.tsx#L27-L428",
      },
      {
        path: "src/components/blocks/MediaContentAccordion/Desktop/index.module.scss",
        lines: "1-337",
        url: "https://github.com/payloadcms/website/blob/b84732f/src/components/blocks/MediaContentAccordion/Desktop/index.module.scss#L1-L337",
      },
      {
        path: "src/components/SplitAnimate/index.tsx",
        lines: "15-74",
        url: "https://github.com/payloadcms/website/blob/b84732f/src/components/SplitAnimate/index.tsx#L15-L74",
      },
      {
        path: "src/components/SplitAnimate/index.module.scss",
        lines: null,
        url: "https://github.com/payloadcms/website/blob/b84732f/src/components/SplitAnimate/index.module.scss",
      },
      {
        path: "src/components/BackgroundScanline/index.tsx",
        lines: "17-69",
        url: "https://github.com/payloadcms/website/blob/b84732f/src/components/BackgroundScanline/index.tsx#L17-L69",
      },
    ],
    deps: ["@faceless-ui/collapsibles", "framer-motion", "next (next/image)", "sass"],
    extractability: "moderate",
    extractabilityWhy:
      "The logic is self-contained, but the desktop file duplicates the markup for both alignments, depends on the grid classes, theme mixins and data-theme selectors, and needs a separate mobile component.",
    strip: [
      "3D laptop render with Payload admin UI",
      "folder-tree overlay image",
      "feature labels/descriptions",
      "scanline texture and gradient JPG",
      "Untitled Sans font (licensed)",
    ],
    image: "/sections/payload-feature-accordion.webp",
    card: "/sections/payload-feature-accordion.card.webp",
    imageWidth: 1200,
    imageHeight: 730,
    extracted: null,
  },
  {
    slug: "payload-hover-use-cases",
    kind: "features",
    name: "Hover-driven use-case list with directional two-layer screenshot swap",
    site: {
      name: "Payload",
      repo: "payloadcms/website",
      url: "https://payloadcms.com",
      sha: "b84732f",
      licence: "MIT",
    },
    technique:
      "`Highlights` keeps one `active` index set by `onMouseOver` on each row and gives every row one of three classes: `beforeActive`, `activeHighlight` or `afterActive`. Each row contains its link text plus two absolutely positioned image layers (`highlightMediaTop` z2, `highlightMediaBottom` z1) that sit over the right 12 columns (`left: --column*8`). The class decides the image transform: rows above the active one push their images up (top layer -6rem, bottom layer -4rem), rows below push them down (+6rem/+4rem), and the active row brings them to 0 with opacity 1 over 0.9s. Because the two layers move different distances, the swap has a small parallax, and the direction follows the pointer. Inactive labels sit at opacity 0.5, and an arrow icon fades to 0.5 on hover.",
    whyItWorks:
      "The list of large h2-sized labels works as both the navigation and the headline, so the section needs no separate title or tab bar, and the dimmed inactive items show the whole range of use cases at once. Tying the image motion direction to list order makes the switch feel spatial instead of a crossfade.",
    specs: {
      layout:
        "Text in cols-8 (vertically centred, gap 2rem); media layers absolute at left --column*8, width --column*12, full height; wrapper min-height 80vh, padding-block 8rem; scanline texture fills the right margin (gutter + 4 columns); on small screens media moves above the list (padding-top 500px)",
      type: "Intro line large-body 24px/1.2, letter-spacing -0.04em; items h2 mixin 2.5rem (3rem at large-break), line-height 1, weight 500, letter-spacing -0.05em",
      colour:
        "Black block background, white text, inactive items at opacity 0.5; diagonal scanline PNG at opacity 0.1 on dark; grid lines rgba(255,255,255,0.125)",
      motion:
        "Row opacity 0.9s ease; images opacity + translateY 0.9s ease, top layer ±6rem, bottom layer ±4rem, direction set by position relative to the active row; arrow opacity 0.6s ease with 0.1s delay",
    },
    files: [
      {
        path: "src/components/blocks/HoverHighlights/index.tsx",
        lines: "19-74",
        url: "https://github.com/payloadcms/website/blob/b84732f/src/components/blocks/HoverHighlights/index.tsx#L19-L74",
      },
      {
        path: "src/components/blocks/HoverHighlights/Highlights/index.tsx",
        lines: "11-64",
        url: "https://github.com/payloadcms/website/blob/b84732f/src/components/blocks/HoverHighlights/Highlights/index.tsx#L11-L64",
      },
      {
        path: "src/components/blocks/HoverHighlights/index.module.scss",
        lines: "1-219",
        url: "https://github.com/payloadcms/website/blob/b84732f/src/components/blocks/HoverHighlights/index.module.scss#L1-L219",
      },
      {
        path: "src/components/BackgroundScanline/index.tsx",
        lines: "17-69",
        url: "https://github.com/payloadcms/website/blob/b84732f/src/components/BackgroundScanline/index.tsx#L17-L69",
      },
      {
        path: "src/components/BackgroundScanline/index.module.scss",
        lines: "41-61",
        url: "https://github.com/payloadcms/website/blob/b84732f/src/components/BackgroundScanline/index.module.scss#L41-L61",
      },
    ],
    deps: ["next (next/image via Media)", "sass"],
    extractability: "clean",
    extractabilityWhy:
      "The state machine is one useState plus three CSS classes; only the --column grid variables, type mixins and CMS-fed images need replacing.",
    strip: [
      "Payload admin/live-preview screenshots",
      "use-case labels and copy",
      "scanline-light.png texture",
    ],
    image: "/sections/payload-hover-use-cases.webp",
    card: "/sections/payload-hover-use-cases.card.webp",
    imageWidth: 1200,
    imageHeight: 603,
    extracted: "hover-highlight-list",
  },
  {
    slug: "react-email-tool-window-tabs",
    kind: "features",
    name: "Feature list driving a mock tool window with linter/compatibility/spam tabs",
    site: {
      name: "React Email",
      repo: "resend/react-email",
      url: "https://react.email",
      sha: "1952515",
      licence: "MIT",
    },
    technique:
      'On the left are three `<button>`s with `data-active`. The active one gets a Framer Motion `layoutId="background"` card (`bg-[#17171799]`, inset ring #ffffff1a plus a #ffffff26 top highlight, spring 0.3s with no bounce) that slides between items. On the right is a fake devtools window: a black header with traffic lights, then a fixed 600×740 iframe of a sample email (static `srcDoc`) translated -76% up inside a 260px grey viewport with fake resize handles, which reads as a cropped preview canvas. Under it, a Radix Tabs strip shares state with the left buttons and has its own `layoutId` underline in cyan-11. Result rows use `data-status` with `group-data-[status=warning]/result:text-orange-300` and `error:text-red-400`. The Spam tab swaps in a layered blurred green check badge with a 10/10 score. A wallpaper image behind the window shows through on the left edge.',
    whyItWorks:
      "Each feature description is tied to a concrete UI state (warning rows, a score), so clicking a list item demonstrates the tool rather than just highlighting text. The sliding card and sliding underline keep both controls visibly in sync.",
    specs: {
      layout:
        "Centered heading block, then a flex row: a shrink-0 left list (max-w-md items with p-6) and a grow right window, gap-x-32 at lg; the window comes first when stacked on mobile",
      type: "h2 Inter 500, 35px/42px; item titles text-xl at weight 500, white/80→white when active; descriptions text-lg; tab labels 14px",
      colour:
        "Black background; active card #17171799 with inset rings at white/10 and white/15; window border slate-4; tab accent cyan-11; warnings orange-300; errors red-400; preview area gray-200",
      motion:
        "Shared-layout springs: the left card at 0.3s and the tab underline at 0.3s, both bounce 0; text color transitions on hover and active",
    },
    files: [
      {
        path: "apps/web/src/components/sections/tools/index.tsx",
        lines: "1-35",
        url: "https://github.com/resend/react-email/blob/1952515/apps/web/src/components/sections/tools/index.tsx#L1-L35",
      },
      {
        path: "apps/web/src/components/sections/tools/interactive-demo.tsx",
        lines: "41-291",
        url: "https://github.com/resend/react-email/blob/1952515/apps/web/src/components/sections/tools/interactive-demo.tsx#L41-L291",
      },
      {
        path: "apps/web/src/components/sections/tools/interactive-demo.tsx",
        lines: "293-348",
        url: "https://github.com/resend/react-email/blob/1952515/apps/web/src/components/sections/tools/interactive-demo.tsx#L293-L348",
      },
    ],
    deps: ["@radix-ui/react-tabs", "framer-motion", "classnames"],
    extractability: "clean",
    extractabilityWhy:
      "One self-contained client component; the only couplings are the Heading/Text primitives, the Radix Colors slate/cyan Tailwind scale and two images (resend-wallpaper.jpg, bg.png).",
    strip: [
      "AWS sample email in the iframe srcDoc (logo, trademark text)",
      "resend-wallpaper.jpg",
      "Feature copy",
    ],
    image: "/sections/react-email-tool-window-tabs.webp",
    card: "/sections/react-email-tool-window-tabs.card.webp",
    imageWidth: 1200,
    imageHeight: 664,
    extracted: "tool-window-tabs",
  },
  {
    slug: "honestui-example-carousel",
    kind: "showcase",
    name: "Example-app carousel with draggable source split and dotted name reel",
    site: {
      name: "Honest UI",
      repo: "honestui/honestui",
      url: "https://honestui.com",
      sha: "89235f05d558b8bb236fcce0663137b5cc0d747d",
      licence: "MIT",
    },
    technique:
      "Each slide is a Base UI Tabs.Panel kept mounted; a critically damped spring (STIFFNESS 120, DAMPING 2*sqrt(120)) produces a float position, and draw() writes --d/--near/--away per slide so CSS does translate: calc(var(--d)*(100% + gap)), scale 1-0.1*away and a ::after page-colour veil at away*0.5 (instead of opacity, so the wave doesn't show through). On the front slide a role=slider divider sets --split, and an absolutely positioned dark code panel uses inset: 0 0 0 var(--split) over the screenshot; --split is a registered <percentage> so it eases 700ms. Under the window a reel of app names is one endless line: each Tab word is masked with a tiled radial-gradient (5px cell) whose dot radius shrinks with --away, so off-front names read as halftone and the front name as solid ink; resting the mouse 450ms swaps the screenshot for a live iframe of the app.",
    whyItWorks:
      "Screenshot, real source and a running app occupy the same frame, so the visitor can compare the UI to the code that produced it without leaving the hero area; the halftone reel reuses the page's dot motif as the active-state signal.",
    specs: {
      layout:
        "Stage grid where all slides share grid-area 1/1 and are translated; neighbours peek at the viewport edges. Intro row (title left, hint right), then a 60-148px reel, then a caption + prev/next/Run here/Open live app bar.",
      type: "Reel words clamp(60px,10vw,148px), weight 470, tracking -0.06em; intro Geist 20px/500; code Geist Mono 12px/20px.",
      colour:
        "Page near-white with #2563ff accent; source panel uses the dark theme class; primary pill button #2563ff.",
      motion:
        "Spring-driven carousel (drag with velocity carry, keyboard via tabs); --split 700ms cubic-bezier(.16,1,.3,1); reel dot radius interpolates with --away; live app starts after 450ms pointer dwell on >=1024px mouse.",
    },
    files: [
      {
        path: "components/landing/showcase.tsx",
        lines: "1-335",
        url: "https://github.com/honestui/honestui/blob/89235f05d558b8bb236fcce0663137b5cc0d747d/components/landing/showcase.tsx#L1-L335",
      },
      {
        path: "components/landing/use-carousel.ts",
        lines: "1-208",
        url: "https://github.com/honestui/honestui/blob/89235f05d558b8bb236fcce0663137b5cc0d747d/components/landing/use-carousel.ts#L1-L208",
      },
      {
        path: "components/landing/live-app.tsx",
        lines: "1-90",
        url: "https://github.com/honestui/honestui/blob/89235f05d558b8bb236fcce0663137b5cc0d747d/components/landing/live-app.tsx#L1-L90",
      },
      {
        path: "components/landing/landing.module.css",
        lines: "1431-1470",
        url: "https://github.com/honestui/honestui/blob/89235f05d558b8bb236fcce0663137b5cc0d747d/components/landing/landing.module.css#L1431-L1470",
      },
      {
        path: "components/landing/landing.module.css",
        lines: "1501-1610",
        url: "https://github.com/honestui/honestui/blob/89235f05d558b8bb236fcce0663137b5cc0d747d/components/landing/landing.module.css#L1501-L1610",
      },
      {
        path: "components/landing/landing.module.css",
        lines: "1683-1725",
        url: "https://github.com/honestui/honestui/blob/89235f05d558b8bb236fcce0663137b5cc0d747d/components/landing/landing.module.css#L1683-L1725",
      },
    ],
    deps: ["@base-ui/react", "next/image"],
    extractability: "moderate",
    extractabilityWhy:
      "The carousel, spring and mask-based reel are self-contained, but the source panel depends on build-time packed, pre-highlighted code from sources.ts.",
    strip: [
      "Example app screenshots (/landing/*.webp)",
      "example app names and descriptions",
      "app source code shown in the split",
    ],
    image: "/sections/honestui-example-carousel.webp",
    card: "/sections/honestui-example-carousel.card.webp",
    imageWidth: 1200,
    imageHeight: 933,
    extracted: null,
  },
  {
    slug: "klar-closeup-carousel",
    kind: "showcase",
    name: "Close-up carousel cropped from single 2x captures",
    site: {
      name: "Klar",
      repo: "klar-run/klar",
      url: "https://klar.run",
      sha: "dff08d8",
      licence: "MIT",
    },
    technique:
      "Each card shows a rectangle `[x, y, w, h]` (fractions of the source image) of one 2x chart screenshot. `PlateCrop` sets the box aspect ratio to `(w * imageRatio) / h` and positions the full image absolutely with `width: 100/w %`, `left: -x/w * 100%`, `top: -y/h * 100%`, so one captured file serves any crop with no extra assets and no layout shift (the box is pre-filled with the plate's surface colour). The rail is a native `overflow-x-auto` flex row with `snap-x snap-mandatory`; cards are `width: min(86vw, calc(var(--h) * aspect))` with a fixed 420px height, so widths vary by crop. Rail padding and `scroll-padding-inline` are `max(24px, calc((100vw - 1320px)/2 + 24px))`, which lines the first card up with the page container while later cards bleed to the viewport edge; the arrow buttons call `scrollBy` by one card width + 24px.",
    whyItWorks:
      "Zooming into label placement and hairlines is the proof for 'hand-built SVG', and fixed-height variable-width cards let each crop keep its natural shape instead of being forced into a uniform tile.",
    specs: {
      layout:
        "full-bleed dark band (py 144px); header is a 1.1fr/1fr grid with title left and paragraph bottom-right; arrows right-aligned above the rail; 24px gaps; closing row with border-top, title and button",
      type: "eyebrow ui-monospace 12.5px; h2 Schibsted Grotesk 76px/0.98, 600, -0.045em; card title 22px 600 -0.03em; note Inter 14.5px at white/50",
      colour:
        "background #0d0e10; cards ring-1 white/10, radius 18px; plate surfaces #ffffff / #16171a; 8px accent dot per collection",
      motion: "native smooth scroll-snap; card image lifts -4px over 500ms on hover; no autoplay",
    },
    files: [
      {
        path: "src/pages/landing/CloseUps.tsx",
        lines: "10-116",
        url: "https://github.com/klar-run/klar/blob/dff08d8/src/pages/landing/CloseUps.tsx#L10-L116",
      },
      {
        path: "src/pages/landing/plates.tsx",
        lines: "52-80",
        url: "https://github.com/klar-run/klar/blob/dff08d8/src/pages/landing/plates.tsx#L52-L80",
      },
      {
        path: "src/pages/landing/shared.tsx",
        lines: "244-279",
        url: "https://github.com/klar-run/klar/blob/dff08d8/src/pages/landing/shared.tsx#L244-L279",
      },
    ],
    deps: ["lucide-react", "react-router"],
    extractability: "moderate",
    extractabilityWhy:
      "The crop maths and rail are a few lines, but the images and their ratios come from the site's captured-plate catalogue (ratio(), plate(), useCatalog).",
    strip: [
      "chart screenshots",
      "chart names and notes",
      "collection labels and accents",
      "CTA copy",
    ],
    image: "/sections/klar-closeup-carousel.webp",
    card: "/sections/klar-closeup-carousel.card.webp",
    imageWidth: 1200,
    imageHeight: 1077,
    extracted: null,
  },
  {
    slug: "nuxt-showcase-carousel",
    kind: "showcase",
    name: "Centred-slide looping showcase carousel framed by vertical rule lines",
    site: {
      name: "Nuxt",
      repo: "nuxt/nuxt.com",
      url: "https://nuxt.com",
      sha: "c9e07cd",
      licence: "MIT",
    },
    technique:
      "A centred `UPageSection` (headline 'Showcase', title capped at `max-w-2xl`) above a Nuxt UI `UCarousel` (Embla) with `loop`, `dots`, `wheel-gestures`, `autoplay: { delay: 3000 }` and items at `basis-full sm:basis-1/2`; Embla's centred alignment leaves the active card in the middle with half of each neighbour clipped by the section's `overflow-hidden`. Each slide is a `UPageCard variant=\"subtle\"` linking out (`target=_blank`) with the site name and a 646x363 webp screenshot (`aspect-video`, border, lg radius); an arrow-up-right icon fades in on hover. The framing comes from the section's own `border-x border-t` plus an `aria-hidden` absolute div with `border-x` inset to the container gutter (`mx-4 sm:mx-6 lg:mx-8`), giving two pairs of vertical rules. The page fetches the showcase YAML server-side and keeps only the first 10 sites' name and url, and the carousel is only made active once mounted, to avoid a hydration mismatch from Embla's inline transforms.",
    whyItWorks:
      "Recognisable brands at large screenshot size are the proof, and autoplay with loop keeps them cycling without the visitor having to act. Clipping the side slides signals more content and keeps one site in focus at a time.",
    specs: {
      layout:
        "Centred header (headline, title max-w-2xl, one neutral md button); carousel full container width, slides 100% / 50% from sm, container py-2; dots under; arrows only at 2xl",
      type: "Headline Inter in primary green; title Outfit 48px weight 500, tracking -1.2px; card titles Inter medium",
      colour:
        "Background neutral-950; cards subtle variant (neutral-900 surface with ring); rules use border-default; headline #00DC82; active dot white, inactive neutral grey",
      motion:
        "Embla autoplay every 3000ms, looping; wheel/trackpad gestures scroll it; hover arrow opacity 150ms ease-in-out",
    },
    files: [
      {
        path: "app/pages/index.vue:22-26,146-147,542-604",
        lines: null,
        url: "https://github.com/nuxt/nuxt.com/blob/c9e07cd/app/pages/index.vue:22-26,146-147,542-604",
      },
      {
        path: "app/utils/showcase.ts",
        lines: "1-13",
        url: "https://github.com/nuxt/nuxt.com/blob/c9e07cd/app/utils/showcase.ts#L1-L13",
      },
      {
        path: "content/showcase.yml",
        lines: "20-98",
        url: "https://github.com/nuxt/nuxt.com/blob/c9e07cd/content/showcase.yml#L20-L98",
      },
    ],
    deps: [
      "@nuxt/ui (UCarousel)",
      "embla-carousel-vue",
      "embla-carousel-autoplay",
      "embla-carousel-wheel-gestures",
      "@nuxt/image",
      "scule",
    ],
    extractability: "clean",
    extractabilityWhy:
      "It is a configured Nuxt UI carousel plus one border div; in another stack it maps directly to Embla with the same options.",
    strip: [
      "customer website screenshots (Louis Vuitton, Nintendo, Aldi, NASA JPL, etc.)",
      "customer names",
      "Showcase copy",
    ],
    image: "/sections/nuxt-showcase-carousel.webp",
    card: "/sections/nuxt-showcase-carousel.card.webp",
    imageWidth: 1200,
    imageHeight: 808,
    extracted: "showcase-carousel",
  },
  {
    slug: "opaline-live-demo-gallery",
    kind: "showcase",
    name: "Dense live-demo gallery of wallpapered tiles",
    site: {
      name: "Opaline",
      repo: "deepraj21/opaline",
      url: "https://opaline.buildlab.in",
      sha: "b40cc2a",
      licence: "MIT",
    },
    technique:
      "`grid grid-flow-dense grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4` of tiles. A per-component meta map (`demoMeta`) gives each tile a footprint (`wide` → md:col-span-2, `tall` → md:row-span-2) and a wallpaper, and `grid-flow-dense` backfills the holes those spans leave. Each tile is a 28px-radius card with an inner p-2 'stage' (radius 23px, so the curves stay concentric) that renders the actual interactive component over its wallpaper, not a screenshot. Wallpapers are mostly CSS (stacked radial gradients, an SVG wave data-URI, a conic-gradient grid), with some JPG/PNG images, and are dimmed with `dark:brightness-[0.8]`. Each glass demo needs a busy backdrop to show its refraction. The footer row holds the title link (arrow nudges +0.5/−0.5 on hover) and a mono install chip that copies `@opaline/<name>` or the direct-URL command, depending on a localStorage-backed mode shared with the hero.",
    whyItWorks:
      "Each tile shows the working component in place, and each one gets a backdrop busy enough for the refraction to be visible. Mixed wide/tall/standard footprints give the 49-item grid a rhythm without a separate layout per item. Keeping the install command next to each title makes every tile both a demo and a way to install it.",
    specs: {
      layout:
        "Section mt-28 in max-w-6xl. Intro block mb-8 gap-2. Grid 1/2/3 columns, gap-4, dense flow. Tile: border rounded-[28px] bg-card shadow 0 1px 2px rgb(0 0 0/.03). Stage min-h-[280px] p-8, @container. Footer py-2.5 pl-5 pr-3.",
      type: "Eyebrow 13px medium muted ('49 components'). h2 text-3xl sm:text-4xl semibold tracking -0.035em text-balance. Intro 15px leading-relaxed muted max-w-xl. Tile title 14px medium tracking -0.01em, truncate. Chip mono 11px.",
      colour:
        "Neutral card on off-white page. Saturated wallpapers per tile (e.g. aurora radial #ff8ac2/#7aa8ff/#ffc46b/#8f7bff, bloom #ff4d8d/#ffb800/#00c2ff, ocean #38bdf8→#2563eb→#1e1b4b). Stage without a wallpaper gets a 16px dot grid in var(--border).",
      motion:
        "Comes from each live demo (glass refraction, sliders, dock). Tile chrome: arrow translate on hover over 200ms, copy/check swap 300ms.",
    },
    files: [
      {
        path: "app/page.tsx",
        lines: "9-23",
        url: "https://github.com/deepraj21/opaline/blob/b40cc2a/app/page.tsx#L9-L23",
      },
      {
        path: "components/site/grid.tsx",
        lines: "4-12",
        url: "https://github.com/deepraj21/opaline/blob/b40cc2a/components/site/grid.tsx#L4-L12",
      },
      {
        path: "components/site/tile.tsx",
        lines: "12-74",
        url: "https://github.com/deepraj21/opaline/blob/b40cc2a/components/site/tile.tsx#L12-L74",
      },
      {
        path: "components/demos/meta.ts",
        lines: "1-40",
        url: "https://github.com/deepraj21/opaline/blob/b40cc2a/components/demos/meta.ts#L1-L40",
      },
      {
        path: "components/site/wallpaper.tsx",
        lines: "43-144",
        url: "https://github.com/deepraj21/opaline/blob/b40cc2a/components/site/wallpaper.tsx#L43-L144",
      },
      {
        path: "components/site/install-mode.tsx",
        lines: "78-98",
        url: "https://github.com/deepraj21/opaline/blob/b40cc2a/components/site/install-mode.tsx#L78-L98",
      },
    ],
    deps: ["@hugeicons/react", "@hugeicons/core-free-icons"],
    extractability: "moderate",
    extractabilityWhy:
      "The tile and dense-grid pattern takes about 80 lines, but each tile renders a registry demo (`components/demos/*`) built on the Opaline glass engine, and several wallpapers are site image assets.",
    strip: [
      "Opaline component names and registry install commands",
      "wallpaper images (sunset.jpg, stripes.jpg, ice.jpg, dunes.jpg, dusk.png, grid.png, dots.jpg)",
      "third-party app icons inside the dock demo (Finder, Safari, Brave, VS Code, etc.)",
    ],
    image: "/sections/opaline-live-demo-gallery.webp",
    card: "/sections/opaline-live-demo-gallery.card.webp",
    imageWidth: 1200,
    imageHeight: 1500,
    extracted: null,
  },
  {
    slug: "republic-ui-timeline-scrubber",
    kind: "showcase",
    name: "Timeline scrubber: ruler-driven image wipe with odometer readout",
    site: {
      name: "Republic UI",
      repo: "rm-sjent/republic-ui",
      url: "https://www.republicmarketing.co.uk/ui",
      sha: "0ce86e9",
      licence: "MIT",
    },
    technique:
      'A single card with a wide image (aspect 16/7 on desktop, 4/5 on mobile) and a ruler below it that is the control: a `role="slider"` track with 45 tick marks (every fourth taller), twelve month labels and a 3px black handle bound to a motion value. Pointer down captures the pointer, moves the handle 1:1 and switches to the nearest stop as it is crossed; on release the handle animates to the stop (0.7s). Arrow, Home and End keys step between stops. Each change mounts a new `motion.img` keyed by src that wipes in with `clip-path: inset()` from the side matching travel direction while scaling 1.06 to 1, over a retained copy of the previous image so there is never a blank frame; all images are preloaded with `<link rel=preload>`. The title swaps with a masked vertical slide, and the value is an odometer: each digit is a column of 0-9 translated by `-digit * lineHeight`, with the minus sign animating its width from 0 to 0.6em.',
    whyItWorks:
      "The ruler makes the ordering of the content (months) the navigation itself, so position on the control always means something. Direction-aware wipes and rolling digits make each step read as movement along a scale rather than a slide change.",
    specs: {
      layout:
        "Card: white, 1px border black/8%, radius 12px, padding 16/24px. Image radius 10px with a top-and-bottom black gradient overlay; label top-left, title bottom-left, value and caption bottom-right (insets 20-28px). Ruler: 48px tall track with 28px top padding; labels at `left: month/11 * 100%`; months without a stop are dimmer and hidden on mobile.",
      type: "Geist. Title clamp(26px, 3vw, 44px)/400/-0.03em/1.05, white. Value 44px (32px mobile), tabular-nums, line-height 1.1. Label 15px at 85% white; caption 13px; month labels 13px.",
      colour:
        "Card #fff; ticks black at 35% and 15%; active month black, other stops black/55%, non-stops black/25%; handle #000; image overlay `from-black/45 via-transparent to-black/20`.",
      motion:
        "Image wipe 0.9s cubic-bezier(0.42, 0, 0, 1) with scale 1.06 to 1. Title in 0.7s (same ease, 0.15s delay) from y 105%, out 0.3s to -105%. Digits 1s cubic-bezier(0.16, 1, 0.3, 1); minus sign 0.6s. Handle snap 0.7s. Month label colour 500ms. The component does not check prefers-reduced-motion.",
    },
    files: [
      {
        path: "registry/republic/timeline-scrubber.tsx",
        lines: "1-263",
        url: "https://github.com/rm-sjent/republic-ui/blob/0ce86e9/registry/republic/timeline-scrubber.tsx#L1-L263",
      },
      {
        path: "src/App.tsx",
        lines: "100-110",
        url: "https://github.com/rm-sjent/republic-ui/blob/0ce86e9/src/App.tsx#L100-L110",
      },
      {
        path: "src/demos/data.ts",
        lines: null,
        url: "https://github.com/rm-sjent/republic-ui/blob/0ce86e9/src/demos/data.ts",
      },
    ],
    deps: ["motion", "clsx", "tailwind-merge"],
    extractability: "clean",
    extractabilityWhy:
      "One self-contained 263-line file with typed props (`stops`, `heading`) and no project imports.",
    strip: [
      "The lake photographs in the demo data",
      "Demo titles and temperature values",
      "Geist font if not licensed for the target project (it is OFL)",
    ],
    image: "/sections/republic-ui-timeline-scrubber.webp",
    card: "/sections/republic-ui-timeline-scrubber.card.webp",
    imageWidth: 1200,
    imageHeight: 643,
    extracted: null,
  },
  {
    slug: "snapcn-step-carousel",
    kind: "showcase",
    name: "Scroll-snap step carousel with HTML-drawn product stills",
    site: {
      name: "snapcn",
      repo: "shadcn-labs/snapcn",
      url: "https://snapcn.dev",
      sha: "050a8fa",
      licence: "MIT",
    },
    technique:
      "Five `<li>` cards in a `<ul>` that is a native horizontal scroller: `snap-x snap-mandatory`, gap 8px, hidden scrollbar, card widths 85% on mobile, `calc((100% - 0.5rem)/2)` at sm and `calc((100% - 1rem)/3)` at lg. The only JavaScript is two arrow buttons that call `scrollBy({ left: dir * (card.offsetWidth + 8), behavior: 'smooth' })`; the cards themselves are server-rendered children. Each card has a 320px picture area over a title and two lines of copy, and every picture is built from divs and one inline SVG rather than an image: a prompt box with the install command, a props panel with a slider and swatches, a two-row timeline with percentage-positioned clips and a playhead, and a spring curve path with damping/stiffness labels.",
    whyItWorks:
      "Drawing the stills in markup keeps them sharp, theme-aware and a few hundred bytes each, and they show the actual objects a user will touch (command, props, timeline, spring). Native scroll-snap gives touch, trackpad and keyboard scrolling for free, so the buttons are only a convenience.",
    specs: {
      layout:
        "Full-width `.section` container (px 16/24, up to min(3.5vw, 4rem) at xl). Heading and lead left-aligned, arrows right-aligned above the row with 16px gap below. Cards: flat `bg-muted`, radius 5px, picture area h-72/h-80 centred with px-32, text block px-32 pt-24 pb-32. Inner panels use explicit radii of 16-18px, a 1px border at 60% and `shadow-[0_1px_2px_rgba(0,0,0,0.04)]`.",
      type: "Geist. H2 clamp(2rem, 3.6vw, 2.75rem)/400/-0.03em/1.1. Card title 1.75rem/500/-0.02em. Body at 70% opacity of current colour, max 34ch, relaxed leading. Mono 13px inside the panels.",
      colour:
        "Page #faf9f6; cards #f2f0eb; ink #141414; primary #1d6bff; orange accent #E4823F; swatches #E4823F, #2F6FE0, #292327. Dark theme: #0a0a0b page, #1b1b1f cards.",
      motion:
        "Header and row use `FadeUp`: one IntersectionObserver (threshold 0.2) flips a class, transitioning opacity, a 24px translate and an 8px blur over 200ms ease-out, the row delayed 80ms. Carousel movement is native smooth scrolling. Reduced motion shows content in place.",
    },
    files: [
      {
        path: "app/(home)/components/sections/what-you-get.tsx",
        lines: "1-227",
        url: "https://github.com/shadcn-labs/snapcn/blob/050a8fa/app/(home)/components/sections/what-you-get.tsx#L1-L227",
      },
      {
        path: "app/(home)/components/sections/card-carousel.tsx",
        lines: "1-50",
        url: "https://github.com/shadcn-labs/snapcn/blob/050a8fa/app/(home)/components/sections/card-carousel.tsx#L1-L50",
      },
      {
        path: "app/(home)/components/sections/agents-visual.tsx",
        lines: "1-21",
        url: "https://github.com/shadcn-labs/snapcn/blob/050a8fa/app/(home)/components/sections/agents-visual.tsx#L1-L21",
      },
      {
        path: "app/(home)/components/fade-up.tsx",
        lines: "1-58",
        url: "https://github.com/shadcn-labs/snapcn/blob/050a8fa/app/(home)/components/fade-up.tsx#L1-L58",
      },
      {
        path: "app/globals.css",
        lines: "330-332",
        url: "https://github.com/shadcn-labs/snapcn/blob/050a8fa/app/globals.css#L330-L332",
      },
    ],
    deps: ["lucide-react"],
    extractability: "clean",
    extractabilityWhy:
      "Three small files with Tailwind classes and theme tokens; the fifth card's `AgentsVisual` and the `GALLERY_COUNT` constant are the only outside references.",
    strip: [
      "snapcn and Remotion product copy",
      "'@snapcn' registry name and install command",
      "Agent/tool logos in the fifth card's visual",
    ],
    image: "/sections/snapcn-step-carousel.webp",
    card: "/sections/snapcn-step-carousel.card.webp",
    imageWidth: 1200,
    imageHeight: 674,
    extracted: null,
  },
  {
    slug: "cligentic-agent-terminal",
    kind: "code",
    name: "Two-stream agent loop terminal",
    site: {
      name: "Cligentic",
      repo: "Railly/cligentic",
      url: "https://cligentic.railly.dev",
      sha: "ae44399",
      licence: "MIT",
    },
    technique:
      "A ~220-line dependency-free terminal component takes `steps` of `{ command, output: [{ text, type }] }` and replays them once an IntersectionObserver reports 30% visibility: an async loop types each command character by character (35ms), then appends output lines every 80ms and pauses 900ms before the next step, with a `cancelled` flag and timeout cleared on unmount. Output lines are typed `output`, `muted`, `accent` or `empty`, which is how stdout JSON renders grey and stderr next-step hints render in the accent colour. The body is capped at 320px and pinned to the bottom by setting `scrollTop = scrollHeight` after every line, so long transcripts scroll like a real terminal. A static code card below shows the consuming loop.",
    whyItWorks:
      "The product's convention is 'data on stdout, guidance on stderr', and colouring the two streams differently in a replayed session teaches it faster than the paragraph above does.",
    specs: {
      layout:
        "section with kicker, title and description left-aligned; terminal and code card centred at max-w-3xl, 32px apart; terminal has a title bar with three neutral dots and a centred label",
      type: "title Inter 48px/1.05, 700, tracking -0.02em; kicker mono 10-11px uppercase in accent; terminal mono 13px relaxed; code card mono 12px",
      colour:
        "background #000000; panels #0a0a0a; borders #1a1a1a; accent #ff6b1a for prompts, cursor and stderr lines; stdout #8a8a8a; labels #4a4a4a",
      motion:
        "typing 35ms/char, 80ms/line, 900ms between steps, plays once per mount; block cursor blink 1.2s step-end (visible 70% of the cycle); auto-scroll to bottom on each line",
    },
    files: [
      {
        path: "site/app/sections/agent-demo.tsx",
        lines: "4-83",
        url: "https://github.com/Railly/cligentic/blob/ae44399/site/app/sections/agent-demo.tsx#L4-L83",
      },
      {
        path: "site/app/components/terminal-demo.tsx",
        lines: "5-223",
        url: "https://github.com/Railly/cligentic/blob/ae44399/site/app/components/terminal-demo.tsx#L5-L223",
      },
    ],
    deps: [],
    extractability: "clean",
    extractabilityWhy:
      "One self-contained client component driven by a plain data array, plus six colour variables.",
    strip: [
      "demo commands, tickers and JSON payloads",
      "section copy",
      "orange accent if off-brand",
    ],
    image: "/sections/cligentic-agent-terminal.webp",
    card: "/sections/cligentic-agent-terminal.card.webp",
    imageWidth: 1200,
    imageHeight: 913,
    extracted: null,
  },
  {
    slug: "honestui-live-source-demo",
    kind: "code",
    name: "Live component with toggled edits wired to its source file",
    site: {
      name: "Honest UI",
      repo: "honestui/honestui",
      url: "https://honestui.com",
      sha: "89235f05d558b8bb236fcce0663137b5cc0d747d",
      licence: "MIT",
    },
    technique:
      "Tabs set in headline-size type (non-selected tabs drawn in dots) pick a component; each panel is a two-column grid: a live preview (real Button/Dialog/Slider/Switch/Table) with Switch rows below, and the component's source in a Base UI ScrollArea. Each Switch adds a Tailwind arbitrary-variant class to the preview (e.g. [&_[data-slot=button]]:rounded-full) and highlights the matching edit in the file, scrolling it to a whole 22px line. An SVG overlay draws a dotted cubic bezier (stroke-dasharray 0 8, round caps, 4px) from the preview's right edge to each edited line, re-measured by rAF for 700ms after any scroll/resize/click. A ::before 'flood' masks a sea gradient through three dot-pattern layers with radial-gradient(circle at -10px -30px) whose radius grows by 40px per active edit, and a keyed .ring span replays a dotted ripple keyframe on every toggle.",
    whyItWorks:
      "It turns 'you own the code' into a cause-and-effect demo: flipping a plain-language switch changes the component and visibly points at the exact class string that changed.",
    specs: {
      layout:
        "Intro (h2 + two-sentence muted p, 64px below), tab row justify-between, 2-col panel (preview | code card with install command footer), then a 3-col notes grid (gap 40px, margin-top 72px) each topped by a repeat-x dotted rule.",
      type: "Intro Geist 54px weight 470, tracking -0.04em, line-height 1.1, second sentence in tertiary grey; notes h3 clamp(20px,1.9vw,26px) medium; code Geist Mono.",
      colour:
        "#2563ff for dots, wires and highlighted class chip; neutral page background; code card white with light borders.",
      motion:
        "Wires follow for 700ms; ring keyframe animates --reach 0.2->1.25 and fades; smooth scroll of code viewport (instant under reduced motion); float-up/wire animations noted in measurements.",
    },
    files: [
      {
        path: "components/landing/landing-page.tsx",
        lines: "82-117",
        url: "https://github.com/honestui/honestui/blob/89235f05d558b8bb236fcce0663137b5cc0d747d/components/landing/landing-page.tsx#L82-L117",
      },
      {
        path: "components/landing/source-viewer.tsx",
        lines: "1-322",
        url: "https://github.com/honestui/honestui/blob/89235f05d558b8bb236fcce0663137b5cc0d747d/components/landing/source-viewer.tsx#L1-L322",
      },
      {
        path: "components/landing/edits.ts",
        lines: "1-84",
        url: "https://github.com/honestui/honestui/blob/89235f05d558b8bb236fcce0663137b5cc0d747d/components/landing/edits.ts#L1-L84",
      },
      {
        path: "components/landing/landing.module.css",
        lines: "1846-1880",
        url: "https://github.com/honestui/honestui/blob/89235f05d558b8bb236fcce0663137b5cc0d747d/components/landing/landing.module.css#L1846-L1880",
      },
      {
        path: "components/landing/landing.module.css",
        lines: "1931-2040",
        url: "https://github.com/honestui/honestui/blob/89235f05d558b8bb236fcce0663137b5cc0d747d/components/landing/landing.module.css#L1931-L2040",
      },
      {
        path: "components/landing/landing.module.css",
        lines: "2335-2350",
        url: "https://github.com/honestui/honestui/blob/89235f05d558b8bb236fcce0663137b5cc0d747d/components/landing/landing.module.css#L2335-L2350",
      },
    ],
    deps: ["@base-ui/react", "honestui (local UI components)"],
    extractability: "moderate",
    extractabilityWhy:
      "The wire overlay, switches and flood mask are small and portable, but the highlighted code HTML with fold/edit markers is generated server-side in sources.ts.",
    strip: ["Honest UI component source and install command", "Honest UI copy"],
    image: "/sections/honestui-live-source-demo.webp",
    card: "/sections/honestui-live-source-demo.card.webp",
    imageWidth: 1200,
    imageHeight: 1257,
    extracted: null,
  },
  {
    slug: "klar-code-live-output",
    kind: "code",
    name: "Code beside live output, tabbed by component",
    site: {
      name: "Klar",
      repo: "klar-run/klar",
      url: "https://klar.run",
      sha: "dff08d8",
      licence: "MIT",
    },
    technique:
      "A `role=\"tablist\"` row of five pills selects an example; the panel below is a two-column grid (`0.85fr / 1.25fr`) with a dark code pane on the left and the actual rendered chart on the right. The code string is highlighted by a 20-line regex tokenizer (comments, JSX tags, `import`/`from`, prop names before `=`, strings, numbers) that returns coloured spans, so no syntax-highlighting package ships. Each example's view is its own `React.lazy` chunk, mounted only when the section is within 700px of the viewport and keyed by example id so switching tabs remounts it with a fade; the right pane's theme (light or dark) and accent are set per example through the theme scope.",
    whyItWorks:
      "The snippet is short enough to read in full and the thing next to it is literally what that snippet renders, so the claim 'one component with typed props' is checked by the reader on the spot.",
    specs: {
      layout:
        "1320px container; header grid; pill tabs (40px high, 8px gap); panel radius 22px with ring-1 black/10; code pane vertically centred with a footer row (collection dot + link); preview pane fixed 430px high",
      type: "h2 Schibsted Grotesk 76px/0.98, 600, -0.045em; tabs and code in ui-monospace 13px, code leading 1.75",
      colour:
        "code pane #0d0e10 with white/80 text; tokens: tags #7aa2ff, keywords and props #c792ea, strings #a5e07a, numbers #ffb86b, comments white/32; active tab #121316 on white text, inactive black/5",
      motion:
        "tab change remounts the preview with the site's `anim-fade` class; chart draw-in animations belong to the chart components; arrow icon nudges 2px on link hover",
    },
    files: [
      {
        path: "src/pages/landing/Kit.tsx",
        lines: "10-110",
        url: "https://github.com/klar-run/klar/blob/dff08d8/src/pages/landing/Kit.tsx#L10-L110",
      },
      {
        path: "src/pages/landing/Kit.tsx",
        lines: "112-200",
        url: "https://github.com/klar-run/klar/blob/dff08d8/src/pages/landing/Kit.tsx#L112-L200",
      },
      {
        path: "src/pages/landing/live/KitCandlestick.tsx",
        lines: "1-6",
        url: "https://github.com/klar-run/klar/blob/dff08d8/src/pages/landing/live/KitCandlestick.tsx#L1-L6",
      },
    ],
    deps: ["lucide-react", "react-router"],
    extractability: "moderate",
    extractabilityWhy:
      "Tabs, grid and the regex highlighter copy straight across; the lazy views are thin wrappers around Klar's chart components and need your own.",
    strip: [
      "Klar chart components and sample data",
      "component names in tabs and snippets",
      "copy",
    ],
    image: "/sections/klar-code-live-output.webp",
    card: "/sections/klar-code-live-output.card.webp",
    imageWidth: 1200,
    imageHeight: 782,
    extracted: null,
  },
  {
    slug: "react-email-code-split",
    kind: "code",
    name: "Split code-and-rendered-email window with a Tailwind/CSS segmented toggle",
    site: {
      name: "React Email",
      repo: "resend/react-email",
      url: "https://react.email",
      sha: "1952515",
      licence: "MIT",
    },
    technique:
      "A Radix Tabs root drives two things: a segmented control and the left half of a window frame. The selected pill is a Framer Motion `layoutId=\"activeTab\"` div (zinc-800→zinc-950 gradient, spring with duration 0.2 and bounce 0) that slides between triggers. The window is a `rounded-[20px]` zinc-800 bordered box: traffic-light dots, a centered filename and a copy button sit in a 56px header. A 384px-wide cyan hairline (`via-cyan-12/50`) is drawn on the top border. The left pane is a `prism-react-renderer` code block in a 600px scroller. Three intersected mask gradients (`mask-composite: intersect`) fade 4% at the top and bottom and 4% at the left and right. Pointer events are disabled while the page is scrolling, so the inner scroller doesn't catch the wheel. The right pane is an iframe whose `srcDoc` is produced client-side by `render(<WelcomeEmail />)` from `@react-email/render`, so the preview is the library's real output. Note that the preview always shows the Tailwind version; only the code changes with the tab.",
    whyItWorks:
      "Putting the source next to its compiled output in one window frame is a direct proof of the product. The toggle shows that the same email can be written either way without asking the reader to compare two separate code blocks.",
    specs: {
      layout:
        "Centered head (h2, lede), then a centered toggle, then a max-w-6xl window split 50/50 at md (grid-cols-4, 2+2) with a vertical zinc-800 divider; stacks on mobile with a 400px code pane",
      type: "h2 Inter 500, 35px/42px, tracking -0.025em, white/80; lede opacity-70; toggle labels 18px; code 13px Commit Mono #EDEDEF",
      colour:
        "Black background; border zinc-800; active pill a zinc-800→zinc-950 gradient; toggle track inset rings at white/10 and white/15; top-edge accent cyan-12 at 50%",
      motion:
        "The active-tab pill slides via a shared layoutId spring (0.2s, no bounce); everything else is static",
    },
    files: [
      {
        path: "apps/web/src/components/sections/playground/index.tsx",
        lines: "1-105",
        url: "https://github.com/resend/react-email/blob/1952515/apps/web/src/components/sections/playground/index.tsx#L1-L105",
      },
      {
        path: "apps/web/src/components/sections/playground/code-preview.tsx",
        lines: "1-132",
        url: "https://github.com/resend/react-email/blob/1952515/apps/web/src/components/sections/playground/code-preview.tsx#L1-L132",
      },
      {
        path: "apps/web/src/components/sections/playground/code-example.tsx",
        lines: "1-72",
        url: "https://github.com/resend/react-email/blob/1952515/apps/web/src/components/sections/playground/code-example.tsx#L1-L72",
      },
      {
        path: "apps/web/src/components/sections/playground/utils.ts",
        lines: "1-121",
        url: "https://github.com/resend/react-email/blob/1952515/apps/web/src/components/sections/playground/utils.ts#L1-L121",
      },
      {
        path: "apps/web/src/utils/use-scroll.ts",
        lines: null,
        url: "https://github.com/resend/react-email/blob/1952515/apps/web/src/utils/use-scroll.ts",
      },
      {
        path: "apps/web/src/components/code-block.tsx",
        lines: null,
        url: "https://github.com/resend/react-email/blob/1952515/apps/web/src/components/code-block.tsx",
      },
    ],
    deps: [
      "@radix-ui/react-tabs",
      "framer-motion",
      "prism-react-renderer",
      "@react-email/render",
      "react-email (only for the rendered example)",
      "classnames",
    ],
    extractability: "moderate",
    extractabilityWhy:
      "The window frame, masks and layoutId toggle are generic, but the live preview depends on the react-email renderer, and the code block, copy button, icon and Radix slate/cyan color scale come from the site's own components and Tailwind config.",
    strip: [
      "Example email content ('Helix', 'Nicole', logo URL)",
      "Section copy",
      "bg.png glow overlay",
    ],
    image: "/sections/react-email-code-split.webp",
    card: "/sections/react-email-code-split.card.webp",
    imageWidth: 1200,
    imageHeight: 767,
    extracted: null,
  },
  {
    slug: "react-spectrum-style-bento",
    kind: "code",
    name: "Style-system bento: tokens shown as live controls beside the code they generate",
    site: {
      name: "React Spectrum",
      repo: "adobe/react-spectrum",
      url: "https://react-spectrum.adobe.com",
      sha: "9e1fb0a",
      licence: "Apache-2.0",
    },
    technique:
      "Same 6-column card grid as the section above, with six cells. Colours renders 14 Spectrum colour scales as a swatch matrix. Typography is a mock comment thread whose elements are annotated with arrows pointing to the style({font: ...}) call that produced them. Object styles has four toggle-button groups (background, radius, shadow, border width) that restyle a sample box and rewrite the code snippet printed inside it. States and variants pairs a picker and checkbox with a real button and a hand-tokenised code block; hover and press on the button are tracked (onHoverChange / onPressChange) so the matching branch of the code can be emphasised. Responsive design reuses the drag handle from the dark-mode cell to resize the sample app under a ruler whose ticks are positioned in rem at the system's breakpoints (480, 640, 768, 1024, 1280px).",
    whyItWorks:
      "Token names, the code that uses them and the rendered result sit in the same card and change together, which teaches the API faster than a static snippet.",
    specs: {
      layout:
        "grid repeat(6, 1fr) gap 16px; spans 2+2+2, 3+3, 6 at xl; responsive cell 500px tall with a 32px ruler above",
      type: "h2 Adobe Clean Spectrum VF 45px / 800 white; body 22px with bold key phrases; code in the code-sm token",
      colour:
        "continues the purple end of the page gradient (#7154fa); cards layer-2/80; ruler cinnamon-300 fill with cinnamon-700 ticks; handle pink-700",
      motion:
        "interaction-driven only: drag to resize, toggles restyle the box; button uses the system default transition",
    },
    files: [
      {
        path: "packages/dev/s2-docs/pages/s2/home/Home.tsx",
        lines: "368-490",
        url: "https://github.com/adobe/react-spectrum/blob/9e1fb0a/packages/dev/s2-docs/pages/s2/home/Home.tsx#L368-L490",
      },
      {
        path: "packages/dev/s2-docs/pages/s2/home/Home.tsx",
        lines: "681-715",
        url: "https://github.com/adobe/react-spectrum/blob/9e1fb0a/packages/dev/s2-docs/pages/s2/home/Home.tsx#L681-L715",
      },
      {
        path: "packages/dev/s2-docs/pages/s2/home/Colors.tsx",
        lines: "1-62",
        url: "https://github.com/adobe/react-spectrum/blob/9e1fb0a/packages/dev/s2-docs/pages/s2/home/Colors.tsx#L1-L62",
      },
      {
        path: "packages/dev/s2-docs/pages/s2/home/Typography.tsx",
        lines: "1-166",
        url: "https://github.com/adobe/react-spectrum/blob/9e1fb0a/packages/dev/s2-docs/pages/s2/home/Typography.tsx#L1-L166",
      },
      {
        path: "packages/dev/s2-docs/pages/s2/home/ObjectStyles.tsx",
        lines: "1-194",
        url: "https://github.com/adobe/react-spectrum/blob/9e1fb0a/packages/dev/s2-docs/pages/s2/home/ObjectStyles.tsx#L1-L194",
      },
      {
        path: "packages/dev/s2-docs/pages/s2/home/States.tsx",
        lines: "1-243",
        url: "https://github.com/adobe/react-spectrum/blob/9e1fb0a/packages/dev/s2-docs/pages/s2/home/States.tsx#L1-L243",
      },
      {
        path: "packages/dev/s2-docs/pages/s2/home/Responsive.tsx",
        lines: "1-126",
        url: "https://github.com/adobe/react-spectrum/blob/9e1fb0a/packages/dev/s2-docs/pages/s2/home/Responsive.tsx#L1-L126",
      },
      {
        path: "packages/dev/s2-docs/pages/s2/home/DarkMode.tsx",
        lines: "55-149",
        url: "https://github.com/adobe/react-spectrum/blob/9e1fb0a/packages/dev/s2-docs/pages/s2/home/DarkMode.tsx#L55-L149",
      },
    ],
    deps: ["@react-spectrum/s2", "react-aria", "react-aria-components"],
    extractability: "hard",
    extractabilityWhy:
      "Built entirely on the S2 style macro and S2 components, and the demos illustrate that same macro, so only the layout ideas transfer.",
    strip: [
      "Adobe logo and Adobe Clean typeface",
      "Spectrum 3D illustrations",
      "avatar photos (loaded from untitledui.com) and sample photography",
      "copy",
    ],
    image: "/sections/react-spectrum-style-bento.webp",
    card: "/sections/react-spectrum-style-bento.card.webp",
    imageWidth: 1200,
    imageHeight: 2019,
    extracted: null,
  },
  {
    slug: "biome-formatter-benchmark",
    kind: "demo",
    name: "Formatter input/output panes with real-time benchmark bars",
    site: {
      name: "Biome",
      repo: "biomejs/website",
      url: "https://biomejs.dev",
      sha: "98373f5",
      licence: "MIT",
    },
    technique:
      "Written directly in the homepage MDX: a three-column CSS grid (`repeat(3, 22.4rem)`, 1px gaps over a grey background to draw the dividers) with unformatted code, formatted output, and a performance column. The two code panes are Markdown files imported as components, so Starlight's code renderer highlights them at build time. The performance column is a React island hydrated with `client:visible`: each bar gets a `duration` in seconds (Biome 0.4, Prettier 10) and a `setInterval` every 100ms grows its width toward `duration / maxDuration * 100%` in proportion to elapsed wall-clock time, so the Biome bar finishes in under half a second while the Prettier bar takes a full ten seconds to fill.",
    whyItWorks:
      "The visitor waits through the slower tool's ten seconds, which makes '~25x' felt rather than read; hydrating on visibility means the race starts when it scrolls into view.",
    specs: {
      layout:
        "centred h2 and two paragraphs, then a fit-content 3-column grid with rounded top corners (1rem); each column has a 2.5rem header row (CODE / OUTPUT / PERFORMANCE); collapses to a single column below 960px",
      type: "Geist via Starlight theme; desktop h2 3.7rem centred; column headers bold; '~25x' figure 2.5rem; body 16px/28px",
      colour:
        "Starlight grey scale tokens (--sl-color-gray-5/6/7) for borders and pane headers; bars MediumSeaGreen (Biome) and IndianRed (Prettier) on a grey track",
      motion:
        "bar widths step every 100ms for 0.4s and 10s respectively, once, on first visibility; no easing",
    },
    files: [
      {
        path: "src/content/docs/en/index.mdx",
        lines: "65-119",
        url: "https://github.com/biomejs/website/blob/98373f5/src/content/docs/en/index.mdx#L65-L119",
      },
      {
        path: "src/playground/components/Progress.tsx",
        lines: "1-93",
        url: "https://github.com/biomejs/website/blob/98373f5/src/playground/components/Progress.tsx#L1-L93",
      },
      {
        path: "src/styles/_performance.css",
        lines: "3-151",
        url: "https://github.com/biomejs/website/blob/98373f5/src/styles/_performance.css#L3-L151",
      },
      {
        path: "src/styles/_progress.css",
        lines: "8-65",
        url: "https://github.com/biomejs/website/blob/98373f5/src/styles/_progress.css#L8-L65",
      },
    ],
    deps: ["@astrojs/starlight", "@astrojs/react"],
    extractability: "moderate",
    extractabilityWhy:
      "The bar component is standalone React, but the panes and layout are loose MDX plus global CSS tied to Starlight's tokens and code renderer.",
    strip: ["Biome and Prettier names and benchmark figures", "sample code", "links"],
    image: "/sections/biome-formatter-benchmark.webp",
    card: "/sections/biome-formatter-benchmark.card.webp",
    imageWidth: 1200,
    imageHeight: 699,
    extracted: null,
  },
  {
    slug: "cloudlet-phone-compare",
    kind: "demo",
    name: "Side-by-side phone comparison driven by one row of buttons",
    site: {
      name: "Cloudlet",
      repo: "Meerzus/cloudlet",
      url: "https://cloudlet.dev",
      sha: "297e57d",
      licence: "MIT",
    },
    technique:
      "Two identical CSS phone shells stand side by side under four buttons (Send one, Send three, Update, Take back). The left phone renders a deliberately plain toast stack in React; the right phone is an `<iframe>` of the site's own `/toaster/frame` route (402x874), so the real component's fixed-position host measures a true phone viewport. Each button plays a scripted step (for example three `show` events at 0, 260 and 520ms) through one `playStep` call that applies every event to both targets on the same clock: directly to the plain stack, and via an origin-checked `postMessage` protocol to the iframe. The iframe loads when the section comes within 10% of the viewport; presses made before it reports `ready` are queued. The first step plays by itself once 60% of the phones are visible. Phones are laid out at their native 433.66x905.34px and fitted with a `--kt-scale` custom property computed from a ResizeObserver (at most 72% of window height, cap 760px); wheel events inside the iframe are forwarded so page scrolling is not trapped.",
    whyItWorks:
      "Feeding both phones the same events at the same instant isolates the one variable the product is selling, the motion, and lets the visitor run the test themselves. A deliberately generic baseline is a fairer and clearer argument than a claim in copy.",
    specs: {
      layout:
        "Grid max 72rem; at 64rem and up `minmax(0, 0.8fr) minmax(0, 1.2fr)` with areas intro/compare and outro/compare, column gap clamp(2.5rem, 5vw, 5rem). Compare column: centred button row (gap 0.5rem), then two figures with caption above each phone, 24px apart. Below 40rem the phones stack and each shows only its lower part with a top fade mask.",
      type: "Inter. Eyebrow 14px/600; H2 clamp(2rem, 1.3rem + 2.6vw, 3.25rem)/600/-0.04em/1.05, second sentence kept on its own line with `display: inline-block`; lede 1.0625rem/1.55; captions 0.875rem/600 with a 0.8125rem note.",
      colour:
        "Sits on the site's sky (blue, about #2a85d0 in the capture); controls are pale blue pills; phone screens show a grey skeleton UI; phone shadow `0 40px 70px -24px rgb(10 30 70 / 0.38)`; plain toast icons oklch(0.62 0.17 145) and oklch(0.58 0.16 252).",
      motion:
        "Plain stack: toasts fade in and out (`kt-plain-out` 300ms ease), spinner 900ms linear. Right phone: the real Toaster's own motion inside the iframe. Iframe fades in over 320ms on load. Reduced-motion state is forwarded to the iframe by message.",
    },
    files: [
      {
        path: "apps/site/src/components/kit/toaster-scene.tsx",
        lines: "1-38",
        url: "https://github.com/Meerzus/cloudlet/blob/297e57d/apps/site/src/components/kit/toaster-scene.tsx#L1-L38",
      },
      {
        path: "apps/site/src/components/kit/toaster-compare.tsx",
        lines: "1-325",
        url: "https://github.com/Meerzus/cloudlet/blob/297e57d/apps/site/src/components/kit/toaster-compare.tsx#L1-L325",
      },
      {
        path: "apps/site/src/components/kit/plain-stack.tsx",
        lines: "1-132",
        url: "https://github.com/Meerzus/cloudlet/blob/297e57d/apps/site/src/components/kit/plain-stack.tsx#L1-L132",
      },
      {
        path: "apps/site/src/lib/compare-scene.ts",
        lines: "1-140",
        url: "https://github.com/Meerzus/cloudlet/blob/297e57d/apps/site/src/lib/compare-scene.ts#L1-L140",
      },
      {
        path: "apps/site/src/lib/frame-protocol.ts",
        lines: null,
        url: "https://github.com/Meerzus/cloudlet/blob/297e57d/apps/site/src/lib/frame-protocol.ts",
      },
      {
        path: "apps/site/src/components/kit/kit.css",
        lines: "352-386",
        url: "https://github.com/Meerzus/cloudlet/blob/297e57d/apps/site/src/components/kit/kit.css#L352-L386",
      },
      {
        path: "apps/site/src/components/kit/kit.css",
        lines: "543-650",
        url: "https://github.com/Meerzus/cloudlet/blob/297e57d/apps/site/src/components/kit/kit.css#L543-L650",
      },
      {
        path: "apps/site/src/components/hero/device-shell.tsx",
        lines: null,
        url: "https://github.com/Meerzus/cloudlet/blob/297e57d/apps/site/src/components/hero/device-shell.tsx",
      },
      {
        path: "apps/site/src/components/frame/frame-skeleton.tsx",
        lines: null,
        url: "https://github.com/Meerzus/cloudlet/blob/297e57d/apps/site/src/components/frame/frame-skeleton.tsx",
      },
    ],
    deps: ["@cloudlet/toast", "lucide-react", "lenis (optional, for forwarded wheel smoothing)"],
    extractability: "hard",
    extractabilityWhy:
      "It needs a second route to host inside the iframe, the message protocol, the CSS device shell and skeleton screen, and the toast package being compared.",
    strip: [
      "Cloudlet Toaster copy and toast messages",
      "'@cloudlet/toaster' install command",
      "Sky background and cloud artwork",
      "Device shell styling if it resembles a specific phone too closely",
    ],
    image: "/sections/cloudlet-phone-compare.webp",
    card: "/sections/cloudlet-phone-compare.card.webp",
    imageWidth: 1200,
    imageHeight: 805,
    extracted: null,
  },
  {
    slug: "ethereum-wallet-simulator",
    kind: "demo",
    name: "Step-through wallet simulator in a phone frame",
    site: {
      name: "ethereum.org",
      repo: "ethereum/ethereum-org-website",
      url: "https://ethereum.org",
      sha: "a2a30a330c9734ffbbd46a66ee68afc819c3f2ef",
      licence: "MIT",
    },
    technique:
      "SimulatorSection holds a single step state and passes a nav object (progressStepper/regressStepper) to an Explanation column (step badge '1/7', heading, rich-text description, back button) and a Phone frame (322px wide, h-[600px], rounded-3xl with 5px border plus a separate blurred 40%-black ellipse as its drop shadow). The SendReceive screen switches between WalletHome, ReceiveEther, ReceivedEther, SendEther (amount picker), SendFromContacts, SendSummary and Success by step index, computing balances from a live ETH price and gas price hook with fallbacks. A ClickAnimation component appears after a delay and loops a 'click!' label and arrow (y 0/-20/0, arrow scaleY 1/1.25/1 over 2.5s, repeat Infinity) next to the button the user should press.",
    whyItWorks:
      "Letting visitors press the actual Receive/Send buttons in a mock wallet teaches the flow by doing it, and the bouncing 'click!' hint removes ambiguity about what to press next.",
    specs: {
      layout:
        "Centred header (tag, h2, subtitle), then a max-w 1000px flex row: explanation flex-1 left, 322px phone right; stacks on mobile; 'Try more guides' link below.",
      type: "Inter 900 60px title (leading 75px); step heading up to text-4xl; body Inter 16-20px.",
      colour:
        "Primary purple for active action and hints; phone border body-medium grey; disabled action grey.",
      motion:
        "ClickAnimation loop 2.5s with times [0,.25,.5]; screen swaps per step; ProgressCta can animate; section lazy-loaded with ssr:false and a skeleton.",
    },
    files: [
      {
        path: "src/components/Homepage/SimulatorSection/index.tsx",
        lines: "1-68",
        url: "https://github.com/ethereum/ethereum-org-website/blob/a2a30a330c9734ffbbd46a66ee68afc819c3f2ef/src/components/Homepage/SimulatorSection/index.tsx#L1-L68",
      },
      {
        path: "src/components/Simulator/Phone.tsx",
        lines: "1-12",
        url: "https://github.com/ethereum/ethereum-org-website/blob/a2a30a330c9734ffbbd46a66ee68afc819c3f2ef/src/components/Simulator/Phone.tsx#L1-L12",
      },
      {
        path: "src/components/Simulator/Template.tsx",
        lines: "1-10",
        url: "https://github.com/ethereum/ethereum-org-website/blob/a2a30a330c9734ffbbd46a66ee68afc819c3f2ef/src/components/Simulator/Template.tsx#L1-L10",
      },
      {
        path: "src/components/Simulator/Explanation.tsx",
        lines: "1-113",
        url: "https://github.com/ethereum/ethereum-org-website/blob/a2a30a330c9734ffbbd46a66ee68afc819c3f2ef/src/components/Simulator/Explanation.tsx#L1-L113",
      },
      {
        path: "src/components/Simulator/ClickAnimation.tsx",
        lines: "1-67",
        url: "https://github.com/ethereum/ethereum-org-website/blob/a2a30a330c9734ffbbd46a66ee68afc819c3f2ef/src/components/Simulator/ClickAnimation.tsx#L1-L67",
      },
      {
        path: "src/components/Simulator/screens/SendReceive/index.tsx",
        lines: "1-120",
        url: "https://github.com/ethereum/ethereum-org-website/blob/a2a30a330c9734ffbbd46a66ee68afc819c3f2ef/src/components/Simulator/screens/SendReceive/index.tsx#L1-L120",
      },
    ],
    deps: ["motion", "next-intl", "chromatic (isChromatic check)"],
    extractability: "hard",
    extractabilityWhy:
      "The flow spans many screen components, WalletSimulatorData translations and a gas/price hook; the phone frame and step pattern are simple but the content is domain-specific.",
    strip: ["Ethereum/DAI/Uniswap token icons", "wallet copy and contact names", "ETH branding"],
    image: "/sections/ethereum-wallet-simulator.webp",
    card: "/sections/ethereum-wallet-simulator.card.webp",
    imageWidth: 1200,
    imageHeight: 886,
    extracted: null,
  },
  {
    slug: "flightcn-airport-globe",
    kind: "demo",
    name: "Airport search: scored result grid synced to a globe",
    site: {
      name: "flightcn",
      repo: "ridemountainpig/flightcn",
      url: "https://flightcn.yencheng.dev",
      sha: "5428a36",
      licence: "MIT",
    },
    technique:
      "A fixed-height section (`xl:h-168`, flex column) with the heading and a search field on one row and, below, a grid `xl:grid-cols-[minmax(0,1.1fr)_minmax(19rem,0.9fr)]`: a scrollable two-column result grid with fixed 7.5rem rows, and a MapLibre map in globe projection. The input value goes through `useDeferredValue`; `searchAirports` scores each airport against a prebuilt lowercase index (exact code 120, code prefix 90, city prefix 70, name prefix 65, country prefix 55, then substring matches 40/35/30) and sorts. The selected result (or the first) recentres the map at zoom 2.8 and is drawn as a 16px orange marker with its label; the other results are 12px grey dots. An empty query shows a featured set; no matches shows a dashed empty state with an icon.",
    whyItWorks:
      "It lets the visitor confirm the dataset covers their own airport in a few keystrokes, which is the real adoption question for a flight library. The globe gives every result a place without adding another list column.",
    specs: {
      layout:
        "Header row: copy block max-w-xl with an outline button, search field max-w-xl aligned to the bottom right. Body grid gap 16px; list panel p-3 with internal scroll; cards rounded-lg px-4 py-3; map panel fills the row height.",
      type: "Geist. H2 clamp(28px, 3vw, 42px)/500/-0.045em. Card code 18px/600, name 14px/500 clamped to two lines, city 12px; country chip 11px/500, truncated at 7rem.",
      colour:
        "Background #fafaf8; cards white with `border-black/8`; active card bg #fcf4eb border #f0cda6 text orange-900; chips slate-200 on slate-700; focus ring #c65d24; map placeholder #ececeb; active marker #c65d24 with a 2px white border.",
      motion:
        "Card colour transitions only; the map viewport is controlled, so it moves to the selected airport when state changes. No entrance animation.",
    },
    files: [
      {
        path: "src/components/home/airport-search-section.tsx",
        lines: "1-181",
        url: "https://github.com/ridemountainpig/flightcn/blob/5428a36/src/components/home/airport-search-section.tsx#L1-L181",
      },
      {
        path: "src/lib/flight-airports-search.ts",
        lines: "1-73",
        url: "https://github.com/ridemountainpig/flightcn/blob/5428a36/src/lib/flight-airports-search.ts#L1-L73",
      },
      {
        path: "src/lib/map-responsive-zoom.ts",
        lines: "31-45",
        url: "https://github.com/ridemountainpig/flightcn/blob/5428a36/src/lib/map-responsive-zoom.ts#L31-L45",
      },
      {
        path: "src/components/home/home-config.ts",
        lines: "1-40",
        url: "https://github.com/ridemountainpig/flightcn/blob/5428a36/src/components/home/home-config.ts#L1-L40",
      },
      {
        path: "src/registry/flight-airports.ts",
        lines: null,
        url: "https://github.com/ridemountainpig/flightcn/blob/5428a36/src/registry/flight-airports.ts",
      },
    ],
    deps: ["maplibre-gl", "lucide-react"],
    extractability: "moderate",
    extractabilityWhy:
      "The section and search function are about 250 lines, but they need the `Map` wrapper, the `FlightAirport` marker from the registry and the airport dataset (the extended JSON is over 1MB and was not in the shallow clone).",
    strip: ["Airport dataset if unrelated", "Section copy", "CARTO basemap style"],
    image: "/sections/flightcn-airport-globe.webp",
    card: "/sections/flightcn-airport-globe.card.webp",
    imageWidth: 1200,
    imageHeight: 560,
    extracted: null,
  },
  {
    slug: "glassyui-liquid-lab",
    kind: "demo",
    name: "Liquid lab: draggable merging glass drops with an optics inspector",
    site: {
      name: "Glassy UI",
      repo: "alexburlis/glassyui",
      url: "https://glassyui.com",
      sha: "afe6760",
      licence: "MIT",
    },
    technique:
      "A `GlassScene` wrapper paints a wallpaper SVG as its background and overlays one WebGL2 canvas; every registered child (three `GlassDrop` circles of 176/128/84px and the inspector `GlassPanel`) becomes a rounded box in a single signed distance field (max 24 panes), folded with a quadratic smooth minimum so drops closer than the `merge` distance (40px here) fuse into one body. The fragment shader treats each pixel as a thick slab with a bevelled rim and refracts the backdrop through it with Snell's law, split by wavelength for dispersion, plus Fresnel reflection and a fixed top-left light. Drops are positioned purely in CSS from `--lab-x/--lab-y/--lab-d` custom properties (clamped to the stage) and dragged with pointer capture; six Radix sliders write ior/thickness/bevel/dispersion/frost/merge into React state that is pushed to the renderer as uniforms. Without WebGL2, or under reduced transparency, the same elements keep a CSS frosted-glass fallback (`data-lg-scene-renderer` = css|webgl|off).",
    whyItWorks:
      "The section is the product's claim made testable: the visitor pulls the drops apart and changes the refractive index themselves, so the physics is demonstrated rather than described. Keeping the controls inside a pane of the same glass means the inspector is also part of the demo.",
    specs: {
      layout:
        "Centred header (max 980px, 48px below) over a 1200px frame; frame is a 2-column grid `minmax(0,1fr) 300px`, gap 20px, padding 20px, height clamp(560px, 50cqi, 640px), radius clamp(18px, 2.6cqi, 30px). Container query `lab` under 720px stacks to a 380px stage over the inspector and scales drops by 0.68.",
      type: "H2 system display stack (-apple-system), clamp(2.25rem, 5vw, 3.5rem) / 600 / -0.005em / 1.07; lead clamp(1.1875rem, 1.5vw, 1.3125rem) / 400 / 0.011em; inspector labels 13px/600, values 500 tabular-nums.",
      colour:
        "Page #faf9f7 (dark #1c1c1e), text #222224, lead #66666a; scene backdrop is a vermilion ribbon wallpaper SVG; slider fill is the system blue link colour #005ec6 family.",
      motion:
        "Drops travel to Scatter/Gather positions with `top`/`left` transitions of 0.6s cubic-bezier(0.34, 1.56, 0.64, 1); transition is removed while dragging and under reduced motion. The WebGL field re-renders as pane rects change. Header rises 28px on a view() scroll timeline (`site-lift`, entry 0% to 80%) where supported.",
    },
    files: [
      {
        path: "src/app/page.tsx",
        lines: "161-173",
        url: "https://github.com/alexburlis/glassyui/blob/afe6760/src/app/page.tsx#L161-L173",
      },
      {
        path: "src/components/site/liquid-lab.tsx",
        lines: "1-257",
        url: "https://github.com/alexburlis/glassyui/blob/afe6760/src/components/site/liquid-lab.tsx#L1-L257",
      },
      {
        path: "src/app/globals.css",
        lines: "1237-1362",
        url: "https://github.com/alexburlis/glassyui/blob/afe6760/src/app/globals.css#L1237-L1362",
      },
      {
        path: "src/components/liquid/scene.tsx",
        lines: "38-188",
        url: "https://github.com/alexburlis/glassyui/blob/afe6760/src/components/liquid/scene.tsx#L38-L188",
      },
      {
        path: "src/components/liquid/internal/scene-renderer.ts",
        lines: "1-71",
        url: "https://github.com/alexburlis/glassyui/blob/afe6760/src/components/liquid/internal/scene-renderer.ts#L1-L71",
      },
      {
        path: "src/components/liquid/internal/scene-renderer.ts",
        lines: "180-540",
        url: "https://github.com/alexburlis/glassyui/blob/afe6760/src/components/liquid/internal/scene-renderer.ts#L180-L540",
      },
      {
        path: "src/components/liquid/internal/scene-context.ts",
        lines: "1-57",
        url: "https://github.com/alexburlis/glassyui/blob/afe6760/src/components/liquid/internal/scene-context.ts#L1-L57",
      },
    ],
    deps: ["@radix-ui/react-slider", "clsx"],
    extractability: "hard",
    extractabilityWhy:
      "The layout and drag code are about 400 lines, but the effect is the library's own 2,200-line WebGL2 scene renderer plus its spring and CSS fallback layers, which have to come along intact.",
    strip: [
      "Vermilion ribbon wallpaper SVGs (brand artwork)",
      "'The liquid lab.' copy",
      "Glassy UI component names and --lg-* token names if rebranding",
    ],
    image: "/sections/glassyui-liquid-lab.webp",
    card: "/sections/glassyui-liquid-lab.card.webp",
    imageWidth: 1200,
    imageHeight: 761,
    extracted: null,
  },
  {
    slug: "klar-theme-wipe",
    kind: "demo",
    name: "Live light/dark wipe with accent and locale controls",
    site: {
      name: "Klar",
      repo: "klar-run/klar",
      url: "https://klar.run",
      sha: "dff08d8",
      licence: "MIT",
    },
    technique:
      'The same memoised dashboard (line chart, gauge, dot matrix) is rendered twice: a dark copy in normal flow and a light copy absolutely stacked on top with `clip-path: inset(0 <100-pos>% 0 0)`. `pos` is React state updated from pointer events on a `role="slider"` button that uses `setPointerCapture` and maps `clientX` against the frame\'s bounding rect; arrow keys step it by 4. Each copy is wrapped in a theme scope div that sets a `.dark` class and a `--accent` custom property, so the swatch row recolours both by changing one variable, and the locale pills pass a locale id and currency into `Intl.NumberFormat`/`DateTimeFormat`. The board is `React.lazy`-loaded only once an IntersectionObserver with a 900px root margin fires, with a two-tone skeleton holding the height and an error boundary fallback.',
    whyItWorks:
      "Because both halves are real components, hover, tooltips and focus work on either side of the divider, which demonstrates theming, accent and i18n as props rather than describing them.",
    specs: {
      layout:
        "1320px container; header grid 1.1fr/1fr; control row with 12 round swatches left and a 5-option segmented locale control right; frame min-height 503px, radius 24px; inside, grid 1.75fr/1fr with one large card and two stacked cards",
      type: "h2 Schibsted Grotesk 76px/0.98, 600, -0.045em; control labels and pills ui-monospace 12.5px; gauge value 30px 600 tabular-nums",
      colour:
        "page #f1f1f2; frame #111113 (dark side) and #ebebee (light side); divider 2px white with soft shadow; handle 48px white circle; active swatch gets a double ring `0 0 0 2px #f1f1f2, 0 0 0 4px <accent>`; active locale pill #121316",
      motion:
        "divider follows the pointer directly (no easing); handle scales 1.05 on hover, 0.95 on press; 'Light'/'Dark' labels fade out when the divider is within 14% of their edge; chart entrance animations (grow-x, fade) come from the chart components",
    },
    files: [
      {
        path: "src/pages/landing/Live.tsx",
        lines: "9-160",
        url: "https://github.com/klar-run/klar/blob/dff08d8/src/pages/landing/Live.tsx#L9-L160",
      },
      {
        path: "src/pages/landing/live/Board.tsx",
        lines: "1-77",
        url: "https://github.com/klar-run/klar/blob/dff08d8/src/pages/landing/live/Board.tsx#L1-L77",
      },
      {
        path: "src/components/ThemeScope.tsx",
        lines: "13-41",
        url: "https://github.com/klar-run/klar/blob/dff08d8/src/components/ThemeScope.tsx#L13-L41",
      },
      {
        path: "src/pages/landing/shared.tsx",
        lines: "348-370",
        url: "https://github.com/klar-run/klar/blob/dff08d8/src/pages/landing/shared.tsx#L348-L370",
      },
    ],
    deps: ["lucide-react"],
    extractability: "moderate",
    extractabilityWhy:
      "The wipe, slider and lazy-load shell are generic, but the content is Klar's own chart components and token system, so you supply your own themed subtree.",
    strip: ["Klar chart components and demo data", "dashboard accent names", "copy"],
    image: "/sections/klar-theme-wipe.webp",
    card: "/sections/klar-theme-wipe.card.webp",
    imageWidth: 1200,
    imageHeight: 820,
    extracted: null,
  },
  {
    slug: "react-email-live-editor",
    kind: "demo",
    name: "Embedded working email editor with its live HTML output streaming behind it",
    site: {
      name: "React Email",
      repo: "resend/react-email",
      url: "https://react.email",
      sha: "1952515",
      licence: "MIT",
    },
    technique:
      "A white `md:w-4/6 md:aspect-video` card holds the actual `@react-email/editor` (TipTap-based) component, seeded with a ProseMirror JSON doc: a heading, two columns, lists and a 'Type /' hint. A custom toolbar and a working Send button live inside it. Its `onReady` and `onUpdate` callbacks call `editor.getEmailHTML()` and store the result in state. That HTML is rendered by `prism-react-renderer` in an absolutely positioned, `pointer-events-none` layer to the right (w-1/2, at 50% opacity and scale-90, masked `linear-gradient(transparent 10%, black 20%, black 80%, transparent)`), behind and partly under the editor card. Typing in the editor therefore visibly rewrites the table-based email markup in the background.",
    whyItWorks:
      "The background code is the editor's real output, so the decoration doubles as proof of what the product generates. Because the demo is fully interactive, a visitor can try it without leaving the page.",
    specs: {
      layout:
        "Left-aligned head (h2 with a manual line break, lede max-w-100, two buttons), then the editor card at 4/6 width with a 16:9 aspect; the code layer is absolute at right-10, -top-50, w-1/2, hidden below md",
      type: "h2 Inter 500, 35px/42px, white/80; lede opacity-70; the editor uses system sans; background code is text-xs mono",
      colour:
        "Black page; white editor card with a slate-4 border, rounded-3xl; background code at 50% opacity; buttons are white solid and a 'gradient' (white/9 → white/3 linear-gradient) secondary",
      motion: "none beyond live re-rendering of the code as the user types",
    },
    files: [
      {
        path: "apps/web/src/components/sections/editor.tsx",
        lines: "17-101",
        url: "https://github.com/resend/react-email/blob/1952515/apps/web/src/components/sections/editor.tsx#L17-L101",
      },
      {
        path: "apps/web/src/components/sections/editor.tsx",
        lines: "103-302",
        url: "https://github.com/resend/react-email/blob/1952515/apps/web/src/components/sections/editor.tsx#L103-L302",
      },
      {
        path: "apps/web/src/components/sections/editor-toolbar.tsx",
        lines: null,
        url: "https://github.com/resend/react-email/blob/1952515/apps/web/src/components/sections/editor-toolbar.tsx",
      },
      {
        path: "apps/web/src/components/sections/editor.css",
        lines: "1-8",
        url: "https://github.com/resend/react-email/blob/1952515/apps/web/src/components/sections/editor.css#L1-L8",
      },
    ],
    deps: ["@react-email/editor", "prism-react-renderer", "lucide-react"],
    extractability: "moderate",
    extractabilityWhy:
      "The layout trick (output code masked behind the input surface) is simple, but the section is built around the react-email editor package, its default theme CSS, a 411-line custom toolbar and the site's Send component, which posts the email.",
    strip: ["Editor seed content", "Section copy and doc links", "bg.png glow overlay"],
    image: "/sections/react-email-live-editor.webp",
    card: "/sections/react-email-live-editor.card.webp",
    imageWidth: 1200,
    imageHeight: 1107,
    extracted: null,
  },
  {
    slug: "honestui-scroll-pullback",
    kind: "scroll-story",
    name: "Scroll-pinned pullback from one button to a full product",
    site: {
      name: "Honest UI",
      repo: "honestui/honestui",
      url: "https://honestui.com",
      sha: "89235f05d558b8bb236fcce0663137b5cc0d747d",
      licence: "MIT",
    },
    technique:
      "A 270vh track holds a sticky stage (top 84px, height calc(100svh - 100px)); one scroll listener writes a single --p (0-1) on the stage and every piece derives its own state in CSS: each Piece has --at/--x/--y/--turn/--from and computes --t = clamp((p-at)/0.15), then an overshooting cubic ease --e = 1 + 2.5u^3 + 1.5u^2 (u=t-1) that drives opacity, rotate, scale and translate. The camera is computed too: --k is a smoothstep of p between 0.24 and 0.80, the product scales from (1+0.25)*fit down to fit and translates so the 'Send invite' button (its offset measured into --bx/--by) starts centred. Table rows fade per cell (not per row) so shared borders don't ghost, and at p>=0.84 the scene becomes interactive (inviting adds a row, seats fill). A second WebGL canvas (SceneDots) draws a 5px hashed dot halo and expanding rings when the product answers.",
    whyItWorks:
      "The headline 'From one button to a whole product' is enacted literally: the camera pulls back from a single component as the rest of the app flies in around it, then the result is usable.",
    specs: {
      layout:
        "Full-viewport-width (margin-inline calc(50% - 50vw)) pinned stage; centred intro (72px top padding), then a container-query view sizing a 1200x540 product via --fit = min(max, (100cqw-32px)/w, (100cqh-40px)/h).",
      type: "Geist 54px weight 470 tracking -0.04em centred; subtitle 20px secondary, swaps to 'It works, too. Invite someone.' once built.",
      colour: "Neutral page, #2563ff primary button and dot halo at ~35-95% mix.",
      motion:
        "Fully scroll-scrubbed (rAF-throttled); each piece animates over 0.15 of progress with overshoot; rows over 0.06; reduced motion pins --p to 1 and removes the 270vh track height.",
    },
    files: [
      {
        path: "components/landing/pullback.tsx",
        lines: "1-81",
        url: "https://github.com/honestui/honestui/blob/89235f05d558b8bb236fcce0663137b5cc0d747d/components/landing/pullback.tsx#L1-L81",
      },
      {
        path: "components/landing/product-scene.tsx",
        lines: "42-269",
        url: "https://github.com/honestui/honestui/blob/89235f05d558b8bb236fcce0663137b5cc0d747d/components/landing/product-scene.tsx#L42-L269",
      },
      {
        path: "components/landing/scene-dots.tsx",
        lines: "1-162",
        url: "https://github.com/honestui/honestui/blob/89235f05d558b8bb236fcce0663137b5cc0d747d/components/landing/scene-dots.tsx#L1-L162",
      },
      {
        path: "components/landing/landing.module.css",
        lines: "2855-3135",
        url: "https://github.com/honestui/honestui/blob/89235f05d558b8bb236fcce0663137b5cc0d747d/components/landing/landing.module.css#L2855-L3135",
      },
    ],
    deps: ["honestui (local UI components)"],
    extractability: "moderate",
    extractabilityWhy:
      "The single --p variable plus per-piece CSS math is cleanly portable; the dot canvas imports helpers from tide-canvas and the product markup is long.",
    strip: ["Sample member names/emails", "Honest UI copy"],
    image: "/sections/honestui-scroll-pullback.webp",
    card: "/sections/honestui-scroll-pullback.card.webp",
    imageWidth: 1200,
    imageHeight: 2025,
    extracted: null,
  },
  {
    slug: "republic-ui-testimonial-reel",
    kind: "testimonials",
    name: "Testimonial reel with rolling stat, portrait push and timed thumbnail tabs",
    site: {
      name: "Republic UI",
      repo: "rm-sjent/republic-ui",
      url: "https://www.republicmarketing.co.uk/ui",
      sha: "0ce86e9",
      licence: "MIT",
    },
    technique:
      'One card that cycles testimonials every 7000ms and coordinates five transitions from a single index. The quote re-enters word by word (each word an inline-block span, 18ms stagger, rising 14px out of a 6px blur). The portrait is a 4/5 frame where the incoming photo slides up from 100% while the outgoing one drifts to -30% underneath. The name and role slide through a 46px mask. The stat is an odometer of digit columns translated by `-digit * lineHeight`. The thumbnails are a `role="tablist"`: inactive ones are greyscale at 45% opacity, and the active one has a 2px bar beneath it that fills with `scaleX` over the full interval, doubling as the autoplay progress indicator. Autoplay runs only while the card is 30% in view, pauses on mouse hover and is disabled under reduced motion. Layout breakpoints come from the component\'s own measured width through a ResizeObserver (wide at 720px, padding steps at 560 and 1000px), so it adapts to its container rather than the window.',
    whyItWorks:
      "One testimonial at a time with a large quote and a single metric gives each customer weight, and the timed bars show how many there are and how long until the next. Sizing from its own width makes the block safe to drop into any column.",
    specs: {
      layout:
        "Card: white, 1px border black/8%, radius 12px, padding 24/36/48px by width. Wide: grid `minmax(0,1fr) <portrait>px` where the portrait is clamp(220, 32% of width, 340)px, gap 36/56px; left column is quote on top and stat + tabs at the bottom (space-between). Narrow: 64px portrait and name in a row, then quote, then stat and tabs. Quote reserves min-height for 5-6 lines so the card does not jump.",
      type: "Geist. Quote size computed 20-32px (3.6% of the text column), weight 400, tracking -0.02em, leading 1.28. Stat 56px (44px narrow), tabular-nums, tracking -0.04em. Name 17px/22px; role and stat label 15px at black/55%.",
      colour:
        "Card #fff; text #000; secondary black/55%; portrait placeholder #ececea; tab track black/10% with a #000 fill.",
      motion:
        "Autoplay 7000ms with a linear progress bar of the same duration. Words: 0.6s cubic-bezier(0.42, 0, 0, 1), stagger 0.018s; quote exit 0.3s. Portrait 0.9s same ease. Name/role in 0.6s after 0.2s delay, out 0.3s. Digits 1.1s cubic-bezier(0.16, 1, 0.3, 1). Thumbnail opacity/greyscale 500ms.",
    },
    files: [
      {
        path: "registry/republic/testimonial-reel.tsx",
        lines: "1-260",
        url: "https://github.com/rm-sjent/republic-ui/blob/0ce86e9/registry/republic/testimonial-reel.tsx#L1-L260",
      },
      {
        path: "src/App.tsx",
        lines: "110-114",
        url: "https://github.com/rm-sjent/republic-ui/blob/0ce86e9/src/App.tsx#L110-L114",
      },
      {
        path: "src/demos/data.ts",
        lines: "20-41",
        url: "https://github.com/rm-sjent/republic-ui/blob/0ce86e9/src/demos/data.ts#L20-L41",
      },
    ],
    deps: ["motion", "clsx", "tailwind-merge"],
    extractability: "clean",
    extractabilityWhy:
      "One self-contained 260-line file taking an `items` array; no project imports.",
    strip: [
      "Portrait photos of people in public/img",
      "Names, roles, company names and quotes in the demo data",
      "Statistics, which are demo values",
    ],
    image: "/sections/republic-ui-testimonial-reel.webp",
    card: "/sections/republic-ui-testimonial-reel.card.webp",
    imageWidth: 1200,
    imageHeight: 588,
    extracted: null,
  },
  {
    slug: "supabase-story-columns",
    kind: "testimonials",
    name: "Customer stories accordion of colour columns",
    site: {
      name: "Supabase",
      repo: "supabase/supabase",
      url: "https://supabase.com",
      sha: "db0dee4",
      licence: "Apache-2.0",
    },
    technique:
      "On desktop each story is a grid column. `gridTemplateColumns` is rebuilt from `activeIdx`: `1fr` for the open story and `76px` (22px padding + 32px icon + 22px) for every closed one. Each card is a `motion.div layout`, so motion animates the width change with a `spring, duration 0.4, bounce 0`, and nested `layout` children keep the text from stretching. The open card's text block has a fixed `w-[35rem]` and its parent has `overflow-hidden`, so the column clips it instead of letting it reflow. The text then fades in from `blur(2px)` over 0.42s on ease [0.165,0.84,0.44,1] with a 0.2s delay. Closed cards are `inert` and `aria-hidden`. Below lg the same data becomes stacked click-to-expand cards.",
    whyItWorks:
      "Each closed column shows only a logo on the customer's brand colour, so the logos act as a logo strip and as tabs for the open quote. Only one quote is readable at a time, which keeps the section from becoming a wall of testimonials.",
    specs: {
      layout:
        "Header row: two-line h3 left, 'More customer stories' link bottom-right (md:flex-row md:items-end md:justify-between). Card row: lg:grid min-h-[480px] gap-2; open card padding 32px, closed 32px/22px; radius 8px.",
      type: "Heading text-2xl md:text-4xl (34px Manrope 600), first line foreground-lighter and second line foreground. Quote text-2xl leading-snug text-balance in var(--font-heading), white. Name text-sm medium; tagline/author text-xs at white/60–70%.",
      colour:
        "Per-story backgrounds: Lovable 11-stop gradient #FD49A8 → #FC1A58 → #FF8F1B; eXp #0c0f24; Phoenix #002533; Chatbase #000; Rally display-p3 blue gradient. Inset 1px ring rgba(255,255,255,0.12). Logos forced to white with filter brightness(0) invert(1).",
      motion:
        "Column width: motion layout spring 0.4s, bounce 0. Content: opacity 0→1 and blur 2px→0 over 0.42s, ease [0.165,0.84,0.44,1], 0.2s delay on open and none on close. Changes on click and Enter/Space only, no autoplay.",
    },
    files: [
      {
        path: "apps/www/app/(home)/_components/CustomerStoriesSection.tsx",
        lines: "11-356",
        url: "https://github.com/supabase/supabase/blob/db0dee4/apps/www/app/(home)/_components/CustomerStoriesSection.tsx#L11-L356",
      },
    ],
    deps: ["motion"],
    extractability: "clean",
    extractabilityWhy:
      "One self-contained file with inline data. Replace SectionContainer, `cn` and the telemetry hook, then supply your own logos and avatars.",
    strip: [
      "customer names, logos and brand colours (Lovable, eXp Realty, Phoenix Energy, Chatbase, Rally)",
      "real customer quotes and attributions",
      "author headshots",
      "Supabase name in heading",
    ],
    image: "/sections/supabase-story-columns.webp",
    card: "/sections/supabase-story-columns.card.webp",
    imageWidth: 1200,
    imageHeight: 677,
    extracted: "story-column-accordion",
  },
  {
    slug: "supabase-tweet-wall",
    kind: "testimonials",
    name: "V-staggered tweet wall with edge mask and paged crossfade",
    site: {
      name: "Supabase",
      repo: "supabase/supabase",
      url: "https://supabase.com",
      sha: "db0dee4",
      licence: "Apache-2.0",
    },
    technique:
      'Fifteen tweets per page are dealt round-robin into 5 columns. Each column gets a fixed translateY from `COL_OFFSETS = [0, 60, 100, 60, 0]`, which gives the wall a shallow V with the centre column lowest. The 620px viewport is clipped by two intersected mask gradients: top-to-bottom black 50% → transparent, and left-right transparent → black 10% / 90% → transparent (`mask-composite: intersect`). The wall fades out at the bottom and both sides. Every 10s `page` increments. `AnimatePresence mode="popLayout"` swaps the grid, and each card fades and scales 0.98→1 over 0.45s with a `(colIdx + i*5) * 0.03s` stagger, so cards change row by row from left to right.',
    whyItWorks:
      "The wall shows more proof than fits on screen, and the faded edges make it read as part of a larger feed. The V offset breaks the flat masonry top edge so the eye lands on the centre column under the CTA. The heading block above stays short: one line, one sentence, one Discord button.",
    specs: {
      layout:
        "Centered intro (flex-col items-center gap-3 px-6 py-20), then a 620px masked strip: grid-cols-2 md:grid-cols-5 gap-2 -mx-4 bleeding past the container.",
      type: "h3 text-2xl md:text-4xl (34px Manrope 600) centered; sub 16px Inter foreground-lighter. Card: handle text-sm medium, quote text-base foreground-lighter whitespace-pre-line.",
      colour:
        "Cards bg-surface-75, 1px border, rounded-2xl p-6, drop-shadow-xs; hover border-foreground-muted. Black 20px X badge pinned -1/-1 over the avatar.",
      motion:
        "Page swap every 10000ms. Cards fade and scale 0.98→1 over 0.45s, ease [0.25,0.46,0.45,0.94], 30ms stagger per index. Static between swaps.",
    },
    files: [
      {
        path: "apps/www/app/(home)/_components/CommunitySectionV2.tsx",
        lines: "10-113",
        url: "https://github.com/supabase/supabase/blob/db0dee4/apps/www/app/(home)/_components/CommunitySectionV2.tsx#L10-L113",
      },
      {
        path: "packages/ui-patterns/src/TweetCard/index.tsx",
        lines: "11-49",
        url: "https://github.com/supabase/supabase/blob/db0dee4/packages/ui-patterns/src/TweetCard/index.tsx#L11-L49",
      },
    ],
    deps: ["motion"],
    extractability: "moderate",
    extractabilityWhy:
      "Layout and mask are self-contained, but tweets come from `shared-data/tweets`, cards use ui-patterns TweetCard, FrameworkImage and the Supabase `Button`, and the wall is aria-hidden decoration with keyboard-unreachable links.",
    strip: ["real tweets, X handles and avatars", "X logo badge", "Discord link and Supabase copy"],
    image: "/sections/supabase-tweet-wall.webp",
    card: "/sections/supabase-tweet-wall.card.webp",
    imageWidth: 1200,
    imageHeight: 758,
    extracted: "tweet-wall",
  },
  {
    slug: "uselayouts-testimonial-strip",
    kind: "testimonials",
    name: "Testimonial strip on a native scroller with auto-drift, drag and step buttons",
    site: {
      name: "uselayouts",
      repo: "iurvish/uselayouts",
      url: "https://uselayouts.com",
      sha: "b33d88b",
      licence: "MIT",
    },
    technique:
      "The row is a real overflow-x: auto container with hidden scrollbars holding the testimonial list rendered twice. A requestAnimationFrame loop adds (halfWidth / 40000ms) * dt to scrollLeft each frame, and a wrap function subtracts or adds half the scroll width whenever scrollLeft crosses the midpoint or zero, with a one-frame guard flag so the correction does not retrigger the scroll listener. Because it is native scroll, touch swipe and trackpad work unchanged; mouse drag is added with pointer capture (scrollLeft = start - deltaX), the arrow buttons call scrollBy one card width plus the 24px gap with smooth behaviour and set the drift direction, and hover or drag pauses the drift. Cards carry an SVG corner shine, a 120px mono quote mark filled with a gradient via background-clip: text, and a dashed rule drawn with repeating-linear-gradient.",
    whyItWorks:
      "Driving scrollLeft instead of a CSS transform marquee means the strip keeps every native scrolling behaviour and can still be nudged, dragged and reversed.",
    specs: {
      layout:
        "section padding 96px 120px; header row with h2 left and two 45px round buttons right; scroller max-w 1200px; cards about 550px wide desktop (420px sm, 300px mobile), min-height 340px, gap 24px",
      type: "h2 Geist 48px / 400 / -0.04em / leading 1.15 #071A31; quote 16px/1.5 white; name 16px, role 14px #BABABB",
      colour:
        "section #F5F3EE with a dot grid: radial-gradient(circle, #EDEAE3 3.5px, transparent 3.5px) at 28px; cards #1B1C1D; quote mark gradient #313335 -> #252628; buttons #F9F8F6 with inset white ring",
      motion:
        "continuous drift, one full loop per 40s, linear; button nudge uses native smooth scroll then resumes after 420ms; drift disabled under prefers-reduced-motion",
    },
    files: [
      {
        path: "components/landing/landing-page.tsx",
        lines: "105-109",
        url: "https://github.com/iurvish/uselayouts/blob/b33d88b/components/landing/landing-page.tsx#L105-L109",
      },
      {
        path: "components/landing/landing-page.tsx",
        lines: "824-1090",
        url: "https://github.com/iurvish/uselayouts/blob/b33d88b/components/landing/landing-page.tsx#L824-L1090",
      },
    ],
    deps: ["next/image"],
    extractability: "clean",
    extractabilityWhy:
      "One function component with refs and inline handlers; only needs the testimonial array and one decorative SVG.",
    strip: ["testimonial quotes, names and avatar photos", "/landing/testimonial-shine.svg"],
    image: "/sections/uselayouts-testimonial-strip.webp",
    card: "/sections/uselayouts-testimonial-strip.card.webp",
    imageWidth: 1200,
    imageHeight: 609,
    extracted: null,
  },
  {
    slug: "supabase-open-source-band",
    kind: "stats",
    name: "Open-source band with pixel-font star count in a contribution graph",
    site: {
      name: "Supabase",
      repo: "supabase/supabase",
      url: "https://supabase.com",
      sha: "db0dee4",
      licence: "Apache-2.0",
    },
    technique:
      "The right half is an SVG of 72×40 rounded 3px `rect`s with a 0.5px gap. The cells look like a GitHub contribution graph and are coloured with a seeded xorshift PRNG, so the pattern is identical on every render and between server and client. The GitHub star count (`kFormatter`, e.g. '115.8K') is rasterised through a hand-written 5×7 bitmap font (`GLYPHS`, 6px advance) into a set of cell coordinates centred in the grid. Those cells use the saturated brand-green levels and every other cell uses 5–12% alpha tints. The container is masked with `radial-gradient(ellipse 70% 80%, black 25%, transparent 75%)`. On `useInView({ once: true })` each rect fades in on a CSS transition delayed by `c*0.02 + r*0.01`s, and text cells come in last (`0.3 + c*0.015`s).",
    whyItWorks:
      "The stat is drawn in the same grid as the contribution graph, so the number reads as part of the GitHub activity it comes from. The headline, paragraph and button on the left stay plain, which leaves the graph as the only visual in the band.",
    specs: {
      layout:
        "Relative band; text column max-w-lg left (py-24); graph absolutely fills inset-y-0 right-0 w-1/2 on md+, stacked aspect-2/1 below text on mobile. preserveAspectRatio xMidYMid slice.",
      type: "h2 text-4xl (34px Manrope 600) text-balance; body text-sm leading-relaxed foreground-lighter; small outline button with GitHub icon.",
      colour:
        "Background cells: color-mix(in oklch, var(--foreground) 5%, var(--background)) then hsl(var(--brand-400..default)) at 0.08–0.12 alpha. Text cells: solid hsl(var(--brand-600|500|default)).",
      motion:
        "One-shot on scroll-in: per-cell opacity 0→1, 0.4s ease for background and 0.6s for text cells, diagonal stagger by column and row. No loop.",
    },
    files: [
      {
        path: "apps/www/app/(home)/_components/OpenSourceSection.tsx",
        lines: "13-210",
        url: "https://github.com/supabase/supabase/blob/db0dee4/apps/www/app/(home)/_components/OpenSourceSection.tsx#L13-L210",
      },
    ],
    deps: ["motion"],
    extractability: "clean",
    extractabilityWhy:
      "The glyph table, PRNG grid and SVG fit in one file. Only the star count (from a build-generated `.generated/staticContent` JSON), brand colour tokens and the `Button` need substituting.",
    strip: ["Supabase copy and GitHub org link", "live star count", "Supabase brand green"],
    image: "/sections/supabase-open-source-band.webp",
    card: "/sections/supabase-open-source-band.card.webp",
    imageWidth: 1200,
    imageHeight: 311,
    extracted: "open-source-band",
  },
  {
    slug: "snapcn-chat-faq",
    kind: "faq",
    name: "FAQ as a chat thread with typing indicator",
    site: {
      name: "snapcn",
      repo: "shadcn-labs/snapcn",
      url: "https://snapcn.dev",
      sha: "050a8fa",
      licence: "MIT",
    },
    technique:
      "A 5-column grid: heading and one sentence in a sticky left block (`md:sticky md:top-24`, 2 columns), questions in the right 3 columns as right-aligned dark bubbles. Clicking a question opens a left-aligned reply bubble beneath it. All height changes are `grid-template-rows: 0fr <-> 1fr` transitions on a grid wrapper with an `overflow-hidden` child, so the bubbles below move with real layout and nothing is measured in JavaScript. Inside the reply, two such rows swap: a three-dot typing indicator shows for 400ms (a timer sets `answered`), then collapses while the answer row expands and its text fades in. Answers are always in the DOM (only collapsed), and the same `FAQ_ITEMS` array is serialised into FAQPage JSON-LD, so the structured data matches the visible text. Motion is used only for the tap scale and the reply's spring.",
    whyItWorks:
      "The chat framing gives nine questions a visual rhythm from their ragged right edge and makes the open answer clearly belong to its question, where a stack of identical accordion rows reads as a wall. Keeping answers in server HTML preserves the SEO purpose of an FAQ.",
    specs: {
      layout:
        "`grid gap-10 md:grid-cols-5 md:gap-16`; left block col-span-2 and sticky; right col-span-3 as a flex column with 12px gap. Bubbles max-width 85%, padding 10px 16px, radius 18px with one 6px corner (bottom-right for questions, bottom-left for answers).",
      type: "Geist. H2 clamp(2.25rem, 4.6vw, 3.5rem)/400/-0.03em/1.06. Intro 16px/26px at 70% opacity, max-w-sm. Bubbles 14px, questions weight 500, answers relaxed leading.",
      colour:
        "Page #faf9f6; question bubbles #141414 with #faf9f6 text; answer bubbles #f2f0eb with #141414 text; typing dots muted-foreground at 50%.",
      motion:
        "Open: grid rows 0.4s cubic-bezier(0.22, 1, 0.36, 1); close 0.25s cubic-bezier(0.16, 1, 0.3, 1). Reply y 4px to 0 on a spring (stiffness 380, damping 26), opacity 0.25s. Typing dots: `faqChatDot` 1.2s ease-in-out infinite, staggered 0/0.15/0.3s, each rising 3px. Dots-to-answer swap 0.3s; answer text opacity 0.2s after an 80ms delay. Tap: scale 0.98 on a spring (500/30). Section enters with the 200ms FadeUp.",
    },
    files: [
      {
        path: "app/(home)/components/sections/faq.tsx",
        lines: "26-94",
        url: "https://github.com/shadcn-labs/snapcn/blob/050a8fa/app/(home)/components/sections/faq.tsx#L26-L94",
      },
      {
        path: "app/(home)/components/sections/faq-chat.tsx",
        lines: "1-137",
        url: "https://github.com/shadcn-labs/snapcn/blob/050a8fa/app/(home)/components/sections/faq-chat.tsx#L1-L137",
      },
      {
        path: "app/(home)/components/fade-up.tsx",
        lines: "1-58",
        url: "https://github.com/shadcn-labs/snapcn/blob/050a8fa/app/(home)/components/fade-up.tsx#L1-L58",
      },
      {
        path: "lib/structured-data.tsx",
        lines: null,
        url: "https://github.com/shadcn-labs/snapcn/blob/050a8fa/lib/structured-data.tsx",
      },
    ],
    deps: ["motion"],
    extractability: "clean",
    extractabilityWhy:
      "One 137-line client component plus a data array; it uses only theme colour tokens and the `motion` package.",
    strip: ["snapcn question and answer copy", "'Before you install' heading"],
    image: "/sections/snapcn-chat-faq.webp",
    card: "/sections/snapcn-chat-faq.card.webp",
    imageWidth: 1200,
    imageHeight: 481,
    extracted: null,
  },
  {
    slug: "hextaui-cta-card",
    kind: "cta",
    name: "Orange CTA card with two-tone headline and a hairline grid and hexagon decoration",
    site: {
      name: "HextaUI",
      repo: "preetsuthar17/hextaui",
      url: "https://hextaui.com",
      sha: "6896c83",
      licence: "MIT",
    },
    technique:
      "An outer `rounded-3xl bg-brand p-2` wraps an inner `rounded-2xl` grid with `inset-ring` at the hairline width in white/20, which gives a double-bezel edge. The grid is `sm:grid-cols-[1fr_33.5%]`. The right column is pure decoration, built from absolutely positioned 1px spans at white/20: two horizontals at 50% and 50%−5.1875rem, and four verticals at 20/40/60/80% that run through the top half. A 6px `bg-brand-ice` square sits on the divider at the midline. A 100×100 SVG of two nested hexagons uses `vector-effect: non-scaling-stroke` at 0.75 so the line stays thin at any size. A `.brand-surface` class redefines the theme tokens (foreground, muted, border, primary) for the orange background, so the standard buttons render correctly on it without new variants.",
    whyItWorks:
      "Splitting the headline into a white line and a pale-peach second line (`text-brand-ice`) makes the free-to-Pro upgrade path the visual message without an extra subhead. The thin line work fills the right third without competing with the two buttons.",
    specs: {
      layout:
        "max-w-5xl card with min-h-80; copy column py-20 ps-16; decoration column 33.5% wide (it becomes an h-56 band with a top border on mobile)",
      type: "Inter 600, 40px/1.1, tracking -0.035em; buttons 14px at weight 500, h-9, radius 8px",
      colour:
        "Card bg --brand oklch(0.703 0.198 43.4); line 1 near-white oklch(0.985 0 0); line 2 --brand-ice oklch(0.894 0.07 61.2); rules white/20; hexagons white/35; primary button #fff with brand-ink text; secondary button is the brand fill with a 0.75px white/30 ring and a price split by a white/20 divider",
      motion: "none (only 160ms box-shadow and background hover transitions on the buttons)",
    },
    files: [
      {
        path: "components/site/home-sections.tsx",
        lines: "395-435",
        url: "https://github.com/preetsuthar17/hextaui/blob/6896c83/components/site/home-sections.tsx#L395-L435",
      },
      {
        path: "components/site/hero-actions.tsx",
        lines: "11-26",
        url: "https://github.com/preetsuthar17/hextaui/blob/6896c83/components/site/hero-actions.tsx#L11-L26",
      },
      {
        path: "components/site/hero-actions.tsx",
        lines: "56-71",
        url: "https://github.com/preetsuthar17/hextaui/blob/6896c83/components/site/hero-actions.tsx#L56-L71",
      },
      {
        path: "app/globals.css",
        lines: "1102-1120",
        url: "https://github.com/preetsuthar17/hextaui/blob/6896c83/app/globals.css#L1102-L1120",
      },
      {
        path: "app/globals.css",
        lines: "1473-1525",
        url: "https://github.com/preetsuthar17/hextaui/blob/6896c83/app/globals.css#L1473-L1525",
      },
      {
        path: "app/globals.css",
        lines: "1695-1701",
        url: "https://github.com/preetsuthar17/hextaui/blob/6896c83/app/globals.css#L1695-L1701",
      },
    ],
    deps: [],
    extractability: "clean",
    extractabilityWhy:
      "Static markup plus a handful of CSS rules; the only couplings are the oklch brand tokens, a price hook (`usePlanPrice`) and the i18n `t()` helper, all easy to inline.",
    strip: ["Headline copy", "'Get Pro $79' pricing", "Hexagon mark (an echo of the HextaUI logo)"],
    image: "/sections/hextaui-cta-card.webp",
    card: "/sections/hextaui-cta-card.card.webp",
    imageWidth: 1200,
    imageHeight: 374,
    extracted: "cta-card",
  },
  {
    slug: "honestui-cta-footer",
    kind: "footer",
    name: "Rotating component-name CTA over sea with dotted wordmark footer",
    site: {
      name: "Honest UI",
      repo: "honestui/honestui",
      url: "https://honestui.com",
      sha: "89235f05d558b8bb236fcce0663137b5cc0d747d",
      licence: "MIT",
    },
    technique:
      "The closing CTA sits over the footer's flipped halftone Tide canvas (footer background is a hard linear-gradient to --sea-deep at 700px, pulled up by --close-height). 'Start with one ___.' cycles NAMES every 2200ms while ≥50% visible, pausing under hover/focus; the outgoing and incoming names share one grid cell and both use a tiled radial-gradient mask whose dot radius is driven by a registered --grown property (grow keyframe 620ms in / 420ms reversed out), so one word dissolves into dots while the next grows out of them, and the install command updates to 'add <name>'. The footer wordmark is two stacked copies of the SVG path: one masked to 1.7px dots on a 6px grid, the other to 3.7px dots intersected with a radial-gradient spotlight at the pointer (--x/--y), whose radius --lit transitions 0->300 on hover so dots fill into ink under the cursor.",
    whyItWorks:
      "It reuses the page's halftone language for both the CTA transition and the wordmark, so the close feels like the same system rather than a stock footer, and the rotating name keeps the install command concrete.",
    specs: {
      layout:
        "CTA block bottom-aligned in a fixed close height, padding-bottom 120px; dotted rule then lede left / buttons right; footer grid brand + three link columns; full-measure wordmark 88px below.",
      type: "CTA line font-size calc(min(measure,100vw-2*gutter)/8.85), weight 470, tracking -0.06em, line-height 0.98; footer links Geist 14px/20px.",
      colour:
        "Sea #2563ff into --sea-deep (82% #2563ff + black); white ink; dotted rules radial-gradient 1.9px dots on 5px tile.",
      motion:
        "Name swap 620ms cubic-bezier(.3,0,.2,1) delayed 160ms / 420ms out; hover shrinks --grown to 0.74; wordmark spotlight --lit 500ms ease-out; link underlines draw via --drawn mask; WebGL wave reacts to pointer.",
    },
    files: [
      {
        path: "components/landing/start.tsx",
        lines: "1-83",
        url: "https://github.com/honestui/honestui/blob/89235f05d558b8bb236fcce0663137b5cc0d747d/components/landing/start.tsx#L1-L83",
      },
      {
        path: "components/site/site-footer.tsx",
        lines: "40-69",
        url: "https://github.com/honestui/honestui/blob/89235f05d558b8bb236fcce0663137b5cc0d747d/components/site/site-footer.tsx#L40-L69",
      },
      {
        path: "components/site/footer-mark.tsx",
        lines: "1-26",
        url: "https://github.com/honestui/honestui/blob/89235f05d558b8bb236fcce0663137b5cc0d747d/components/site/footer-mark.tsx#L1-L26",
      },
      {
        path: "components/landing/landing.module.css",
        lines: "3924-4240",
        url: "https://github.com/honestui/honestui/blob/89235f05d558b8bb236fcce0663137b5cc0d747d/components/landing/landing.module.css#L3924-L4240",
      },
    ],
    deps: ["honestui (local DitherWave shader)"],
    extractability: "clean",
    extractabilityWhy:
      "The dot-mask name swap and the spotlight wordmark are pure CSS masks plus a few lines of React; the wave background is optional.",
    strip: ["Honest UI wordmark and brand mark", "'Made by Connor' credit", "footer link labels"],
    image: "/sections/honestui-cta-footer.webp",
    card: "/sections/honestui-cta-footer.card.webp",
    imageWidth: 1200,
    imageHeight: 1139,
    extracted: "rotating-name-cta-footer",
  },
  {
    slug: "payload-lit-wordmark-footer",
    kind: "footer",
    name: "Grid-ruled four-column footer with cursor-lit masked wordmark",
    site: {
      name: "Payload",
      repo: "payloadcms/website",
      url: "https://payloadcms.com",
      sha: "b84732f",
      licence: "MIT",
    },
    technique:
      "The footer reuses the page's `BackgroundGrid` (5 one-pixel lines at columns 1/5/9/13/17 of a 16-col grid) so its four `cols-4` link columns sit exactly between visible rules. Under the links, `Payload3D` draws the giant wordmark without any text: a black div with `aspect-ratio: 1600/436` is clipped by `mask-image: url(payload-mask.svg)`, and inside it a tiled noise PNG and a 70rem blurred (100px) white radial gradient follow the mouse through `--mouse-x/--mouse-y` custom properties. Mousemove updates are throttled with requestAnimationFrame and the listener is only attached while an IntersectionObserver reports the footer on screen. A -14.5rem bottom margin crops the letters at the bottom edge.",
    whyItWorks:
      "The wordmark is almost black on black until the cursor moves over it, so it adds a brand moment without competing with the link columns. Extending the hero's rule lines through the footer keeps the whole page on one visible grid.",
    specs: {
      layout:
        "padding 8rem top / 7.5rem bottom; 4 x cols-4 columns (8 at mid-break); column headers margin-bottom 4.5rem; link gap 1rem; newsletter input and theme select are full-column rows with top/bottom borders only; wordmark full gutter width, aspect 1600/436, margin-bottom -14.5rem",
      type: "Column headers h6 mixin 13px, uppercase, letter-spacing 0.25em; links body 16px; Untitled Sans throughout",
      colour:
        "Background #000; links #fff, hover --theme-elevation-800; rules rgba(255,255,255,0.125); placeholder --color-base-300; wordmark light is radial rgba(255,255,255,0.2)->0.1->0",
      motion:
        "Wordmark highlight tracks the cursor (rAF-throttled, only while in view); newsletter arrow translateX(6px) rotate(45deg) 350ms cubic-bezier(0.165,0.84,0.44,1); social icons opacity 0.75 on hover",
    },
    files: [
      {
        path: "src/components/Footer/index.tsx",
        lines: "32-207",
        url: "https://github.com/payloadcms/website/blob/b84732f/src/components/Footer/index.tsx#L32-L207",
      },
      {
        path: "src/components/Footer/index.module.scss",
        lines: "1-208",
        url: "https://github.com/payloadcms/website/blob/b84732f/src/components/Footer/index.module.scss#L1-L208",
      },
      {
        path: "src/components/Payload3D/index.tsx",
        lines: "10-86",
        url: "https://github.com/payloadcms/website/blob/b84732f/src/components/Payload3D/index.tsx#L10-L86",
      },
      {
        path: "src/components/Payload3D/index.module.scss",
        lines: "1-91",
        url: "https://github.com/payloadcms/website/blob/b84732f/src/components/Payload3D/index.module.scss#L1-L91",
      },
      {
        path: "src/components/BackgroundGrid/index.tsx",
        lines: "18-50",
        url: "https://github.com/payloadcms/website/blob/b84732f/src/components/BackgroundGrid/index.tsx#L18-L50",
      },
    ],
    deps: ["next", "sass"],
    extractability: "moderate",
    extractabilityWhy:
      "The masked cursor-light wordmark is about 80 lines and portable once you supply your own mask SVG and noise PNG, but the footer itself is wired to the CMS footer global, theme provider, header observer and site form components.",
    strip: [
      "Payload wordmark mask SVG",
      "noise.png",
      "social links and handles",
      "footer link labels",
      "Untitled Sans font (licensed)",
    ],
    image: "/sections/payload-lit-wordmark-footer.webp",
    card: "/sections/payload-lit-wordmark-footer.card.webp",
    imageWidth: 1200,
    imageHeight: 811,
    extracted: null,
  },
];
