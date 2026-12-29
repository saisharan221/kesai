# Sites tool (`@cc/sites-tool`)

`/sites` shows real product UI with each part outlined, the closest installable Kesai previews
of the same component type, and what the product itself builds it with. This package produces
that content. Everything a reviewer needs to audit lives in git:

```text
content/<site>/site.json              the site, its screens and parts (reviewed, human-readable)
content/<site>/<screen>.<variant>.webp  screenshots: light, dark (when the site has one), phone
eval/judgments.json                   blind human picks used to choose the matching weights
```

## Rules

- **Public pages only.** No logins, no cookies carried between pages, no forms submitted.
- **robots.txt is obeyed** for our token (`KesaiSites`) and for `*`; disallowed pages are refused.
- **Polite.** One page at a time, at least 6 s between loads on a host (more if it asks), and an
  honest user agent: `… KesaiSites/1.0 (+https://kesai.dev/sites)`.
- **No bot-challenge bypassing.** A challenge, captcha or 4xx/5xx stops that site.
- **No personal content.** Names and avatars are blurred with `capture.redact` selectors.
- **Credit.** Every screenshot is shown with the product's name, the source URL and the date.
- **Never claim without a source.** `confirmed` and `likely` claims need an `https://` URL
  (enforced by the schema and a database check constraint); `own` means in-house with no code.
- Notion, Figma, Atlassian and Attio are on hold.

## Workflow

```bash
bun run src/probe.ts http://localhost:3000/fernhill/projects    # find selectors for parts
bun run capture -- --only plane                                 # screenshots + measured boxes
bun run src/outline.ts --only plane [--variant dark]            # check boxes by eye (.cache/outline)
bun run candidates -- --manifest https://previews.kesai.dev/manifest.json --out .cache/candidates.json
PREVIEW_ORIGIN=https://previews.kesai.dev bun run match -- --only plane --sheets   # rank previews, review sheets
bun run check --fix                                             # validate + canonical format
```

Then set each part's `status`: `approved` only when the type and the top matches are genuinely
sensible (on source-traced sites: only after [CHECKLIST.md](CHECKLIST.md), see "Approve parts"
below), `hidden` (with a `review` note) when they would mislead, `draft` while no previews of
that type exist yet. Only approved parts are public.

Parts are measured from DOM selectors at capture time, so a re-capture keeps boxes right. Use a
manual `box` (relative 0–1) only where no stable selector exists. A box hugs its part (`pad: 0`):
only a part without an edge of its own gets a few px of the plain surface it sits on. Where the
selector finds only the inside of what people see (a popover's padding, the field over a list),
`margin` says how many image px the pictures keep around the box. Set the site's `hero` to the
`<screen>/<part>` that represents it best: the gallery leads with that part next to its match.

`build-sites` cuts every non-hidden part out of its screenshot (light, and dark when captured),
with that margin (10 image px by default, none for `pad: 0`), and records the edge colour, so
pages show each part as its own crisp image on a matching stage.

Each site has a small `logo.png` next to its `site.json`: the product's own official icon, used
only to identify it next to its name (16–24px). `bun run src/logo.ts --only <slug>` fetches it
from the product's site (apple-touch-icon, icon links, then `/favicon.ico`, robots.txt checked),
resizes it to 128px without recolouring, and records the URL in `logo.source`. Set `logo.from`
when the icon lives on a different page than `url`. Without a logo the pages show an initial.

## Approve parts

A part goes live only after a person has been through its checklist. This opens a page on your own
computer that makes it quick:

```bash
bun run review                 # the shortlist (shortlist.json), best parts first
bun run review --site umami    # every installable part of one product
bun run review --all           # every installable part
```

It shows one part at a time: the original next to what people install in every captured state, the
part running so you can try it, the keyboard results of both, and the source, licence, sizes and
matches, each beside the check it belongs to. Tick what you checked yourself, sign with your name,
and "Approve" writes `status` and `review` into `site.json`. If the machine half of the gate
disagrees, nothing is saved and it says why. "Not yet" leaves a note for whoever looks next, and
"Undo" takes the last decision back.

It never ticks or signs for you, so run it yourself: an agent must not. Commit
`tools/sites/content` when you are done. The parts can be installed from kesai.dev once that is
merged to `main`.

## Sites v2: source-traced teardowns

Open-source products can be captured `self-hosted`: their own code, run locally at a pinned
release with seeded data. Such a site declares `licence` (SPDX), `repo` and
`version: { tag, commit }`. Each part can then carry:

- `source`: `{ path, line, component, url }`, where the URL is a GitHub blob pinned to the
  site's commit
- `states`: the states captured (default, hover, focus, open, …) per variant, each from its own
  screenshot `content/<site>/<screen>.<part>.<state>.<variant>.webp` (`default` falls back to
  the screen's), with an optional per-state `box`. `build-sites` crops each one like the part.
- `a11y`: the computed role, the keyboard checks done by hand, and an axe run (count plus
  `rules: [{ id, impact, nodes, help? }]`)
- graded `matches`: `grade` (`exact`, `close`, `adapt`) plus a `diff` of `same`, `missing` and
  `differs`; or `noMatch: { reason }` when nothing in the catalogue is fair
- `review`: `{ checklist, by, at }`, plus an optional `note`

Self-hosted sites also declare `seed: { description, fictional: true }`. Seed records must be made
up, company names and logos included. `build-sites` writes the gate result,
`gate: { pass, failures, checkedAt }`, for each part and for the site, and publish stores it, so
pages read the result instead of re-deriving it.

### Teardowns: kits, verification, licences, legacy

- **Kit posters** live at `tools/kits/posters/<site>/<part>/`: screenshots of the running kit
  (desktop and phone, light and dark) plus the frame the part page reserves for it. build-sites
  attaches them as `kit.preview`. After changing a kit or its demo: `build-proof.sh`, serve the
  demo, `bun run proof:posters` (in `tools/kits`), then `proof/check-seamless.ts` against a dev
  server to confirm nothing jumps.
- **Kit records** (D) live at `tools/kits/records/<site>/<part>.json` (`partKitSchema`) and
  **verification results** (E) at `tools/verify/results/<site>/<part>.json` (the kit run, an
  optional `original` run in the same shape, and raw `runs`, which are dropped). `check`, `audit`
  and `build-sites` attach both to the part named by the file (`src/records.ts`); a record for an
  unknown part, or one that duplicates an inline field, is an error.
- **Deep capture** (A) lives at `content/<site>/evidence/<part>.json`. Its `measured`,
  `recordings` attach to the part as `deep` (`partDeepSchema`), and its `screenReader` as `a11y.screenReader`. `build-sites`
  stores each recording's webm and frames under content-hashed keys, and `publish-sites`
  uploads them with the screenshots (`--skip-upload` skips both). The gate fails a
  screen-reader step that doesn't name its key.
- **Kit renders** (E's `tools/verify/results/<site>/<part>/kit-<state>-<variant>.webp`) attach as
  `verification.renders` and are stored under content-hashed keys like crops, so production shows
  them. An original run transcribed from the capture carries `origin: "recorded"`.
- **Publish guards**: a `build-sites --only X` bundle records `only`, and publish deletes nothing
  outside those sites. Publish refuses an empty `app.previews`, or one missing more than half the
  previews the build matches against (`--allow-shrink` to override the second).
- **Licence per file**: `bun run licences --only <site>` reads every file the site's parts and
  kits touch at the pinned commit (from GitHub, or `--repo <clone>`) and writes
  `licences/<site>.json` with each file's licence and the evidence (SPDX header, `@license`
  header, nearest LICENSE, package.json). The gate fails files that are missing from the scan,
  scanned at another commit, commercial (`ee/` and friends) or under another licence.
- **DESIGN.md**: a site may set `designMd` to a markdown file in its content folder; the build
  stores its text on the site row.
- **Screen route**: self-hosted screens keep their `route`, stored on the screen row.
- **Legacy**: a part without `source`, `states` or `a11y` is `legacy` (`isLegacyPart`), and a
  site is legacy when all its parts are. Both are stored, so the gallery and MCP can hide legacy
  captures by default.

Whether the product's code may be copied into closed source (`canCopyIntoClosedSource`) is
derived from the licence in `@cc/core` and never stored.

On source-traced sites, an approved part must pass the quality gate: the human checklist in
[CHECKLIST.md](CHECKLIST.md) and the machine rules in `src/gate.ts`. `check` and `build-sites`
refuse parts that fail it. `bun run audit` reports every site against the gate without changing
anything. Re-matching never replaces the matches of a part that is approved, graded or marked
`noMatch`. It only refreshes their scores and logs better candidates for review.

## Screens as references (`find_references`)

Every screen is also a whole-screen design reference for agents (MCP `find_references`, and the
"Why these screens work" section on `/sites/<slug>`). Each screen carries:

- `patterns`: one to three from the fixed taxonomy in `@cc/core/sites` (`SCREEN_PATTERNS`:
  dashboard, analytics, table, detail, settings, search, editor, calendar, docs, form, auth,
  pricing, landing, empty-state, chat, feed, gallery, navigation), most fitting first.
- `mode` (`platform` for product UI, `website` for public pages) and `density`
  (`dense`, `balanced`, `airy`).
- `why`: two to four short, mechanism-level observations written by looking at the screenshot
  ("filters sit directly above the table they filter", "numbers right-aligned in a mono face").
  The schema rejects generic praise (clean, modern, intuitive…). Don't contradict the specs.
- `specs`: measured at capture from computed styles of the visible interface (charts, images and
  SVG excluded): type sizes by share of text, fonts, spacing values and grid, radii, accent hue
  families, median control height and a palette (background, surface, text, muted text, border,
  accent). Every value records how it was obtained in `specs.method` (`dom`, `screenshot` or
  `manual`); override a value by hand only when the measurement would mislead (e.g. colour
  swatches in a design-system page), and mark it `manual`.
- `reference`: `approved` only for a good, representative screen with notes and specs; a popover
  state of a screen that is already a reference stays `hidden` with a `referenceReview` note.

Themes (`light`, `dark`) are measured from the screenshots at build time.

```bash
bun run capture -- --only plane --specs-only     # re-measure specs, keep reviewed screenshots
```

`check` fails on an untagged screen, an approved reference without 2–4 notes or specs, or a spec
value without a method.

## Matching

Same component type only, then ranked by visual similarity between the part's crop and each
preview thumbnail (light against light, dark against dark): shape, layout grid, density, colour
and theme, all computed with sharp. No model downloads, no paid APIs, deterministic in CI.
`bun run src/evaluate.ts` scores weight variants against `eval/judgments.json` (overlap@3:
default 1.86 of 3, random order 1.12, catalog order 0.86). Add judgments when you review new
parts; re-run it before changing weights.

## Publishing

`.github/workflows/publish-sites.yml` runs after each successful Deploy web on `main` (so after
the migrations), weekly, and on demand; set the `SITES_ENABLED` variable to `false` to stop it. A read-only job
exports live previews, a credential-free job validates, re-matches and builds
`dist/` (content-hashed images + `rows.json`), and a trusted job uploads to R2 (`sites/` prefix,
immutable) and upserts in one transaction. Locally:

```bash
bun run build-sites && bun run publish-sites --dry-run
```

Takedowns: see `docs/runbook.md`.
