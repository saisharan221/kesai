# Part review checklist (Sites v2)

A part may be `approved` only when a person has ticked every item below in its
`review.checklist`, recorded `review.by` and `review.at`, **and** the machine half of the gate
(`src/gate.ts`) passes. `bun run check` enforces both on source-traced sites (a site with `repo`,
`licence` and `version`, or `captureMethod: "self-hosted"`). On older sites it only reports, and
`bun run audit` shows the per-site picture.

The quick way through is `bun run review`: a local page that shows one part at a time with the
evidence for each item next to its box, and writes the review below for you once you have ticked
all of them and signed (see "Approve parts" in [README.md](README.md)). It is for a person. An
agent may prepare parts and fix what is wrong with them, but never tick or sign.

```json
"review": {
  "checklist": { "type-correct": true, "box-tight": true, "...": true },
  "by": "github-handle",
  "at": "2026-12-06T09:00:00.000Z"
}
```

If something is false, don't tick it to get through. Fix it, or leave the part as a `draft` with a
`review.note` that says what is wrong.

## The machine checks (you can't tick these away)

- **Self-hosted parts** have a `source`, a `default` state and at least one interactive state
  (`hover`, `focus`, `open`, `filled` or `selected`), plus `a11y` with at least one keyboard check.
  If axe found violations, `axe.rules` lists each one (`id`, `impact`, `nodes`), one entry per
  violation.
- **Self-hosted seed data is fictional**: the site declares
  `seed: { description, fictional: true }`, and no part's label, notes or state notes name a
  well-known real brand (`REAL_BRANDS`: Airbnb, Anthropic, Linear, Stripe, Vercel, …).
- **State images**: every variant listed under a state has its screenshot,
  `content/<site>/<screen>.<part>.<state>.<variant>.webp` (`default` can use the screen's own),
  and phone states have a phone box. `check` reports any that are missing, and the build crops
  each one. Give a state its own `box` when the part changes size in it (an open menu).
- **Matches**: every listed match has a `grade` and a `diff`, or the part has `noMatch` and no
  graded matches. Delete matches you didn't grade. Don't leave machine suggestions next to reviewed
  ones.
- **No match is a reviewed claim**: `noMatch.reason` only counts once the part has a review with
  `by` and `at`. An unreviewed `noMatch` fails the gate, on drafts too, and the build drops it, so
  the page never says "no match" by default.
- **Licence per file**: every file the part touches (`source.path`, and an extracted kit's
  `sourceFiles`) is in `licences/<site>.json`, scanned at the site's pinned commit, and under the
  site's SPDX licence. Files in `ee/`, `enterprise/` or `commercial/` folders, or headed
  `@license Enterprise`, always fail. Rescan with `bun run licences --only <site>` after a version
  bump.
- **Kit**: a kit needs a verification where the kit passes every behaviour check. Each `fixes[]`
  check passes on the kit and, when the original was run too, fails on it. A kit extracted from
  the product is only allowed when the product's licence can be copied into closed source, and
  keeps that licence. A copyleft product only gets clean-room rebuilds. A verification without a
  kit fails.
- **Kit, measured and hosted**: the verification names the kit it measured (`kitHash`, recipe
  `kh1` in `@cc/core/kit-hash`), and it must equal the hash of the kit's current files under
  `tools/kits/items/<site>/<part>/`. A claimed fix needs a run on the original that fails it. A
  rebuild's clean-room spec must exist and it contains no product files; any product file in any
  kit must be copyable into closed source, whatever the kit's `kind`. A kit that installs from
  localhost (`kit-host`) can't be approved.
- **Grades**: `exact` has an empty `missing`. `close` and `adapt` name at least one `missing` or
  `differs`. Every graded diff has at least one `same`.
- **Source**: the URL is `github.com/<owner>/<repo>/blob/<40-char SHA>/<path>#L<line>`, in the
  site's `repo`, at the site's `version.commit`, with the same `path` and `line`.
- **Specs**: the background agrees with the capture's theme. Text has at least 3:1 contrast on the
  background. Spacing over 16px is a multiple of 4, or on the declared grid. No step is more than
  2.5× the next one (that's a gutter, like cal.com's 59px). Type stays between 9 and 72px, controls
  between 16 and 64px, and radii at 32px or less. Explain a real exception in `specs.notes.<key>`;
  don't delete the value.
- **Words**: no praise in `why` notes or part `notes`. Banned: clean, modern, sleek, intuitive,
  polished, seamless, smooth, professional, premium, minimalist, well-designed, "easy to use/scan",
  "feels natural", "looks good", "user experience" and the rest of `GENERIC_PRAISE`.

## The human checklist

Each key is in `REVIEW_CHECKLIST` (`@cc/core/sites`). Unknown keys are rejected, so a typo can't
pass.

### `type-correct`: the type is what it is, not what it looks like

- [ ] A segmented toggle (List | Board, 12h | 24h, Month | Week) is **not** `tabs` unless it swaps
      panels that share one tablist. Check the computed role: `tablist` means tabs, `radiogroup` or
      a group of `button[aria-pressed]` doesn't.
- [ ] A picker with relative presets ("Last 6 hours") is a range-preset picker, not a
      `date-picker`. If the taxonomy has no type for it, say so in `review.note` and use
      `noMatch`.
- [ ] A ranked list with share bars is a list, not a `data-table`, unless it has column headers
      and sortable columns.
- [ ] If the type is wrong, every match is wrong too. Fix the type before you grade anything.

### `box-tight`: the box hugs the part

- [ ] Open the crop in light, dark and phone (whichever were captured). No edge is more than 4px
      outside the part's own border or background.
- [ ] No piece of a neighbour shows: half a button, a stray icon, the next row's text.
- [ ] Popovers: the box covers the popover, not the trigger plus empty page.
- [ ] Phone: `boxPhone` is set, or the part really isn't visible on phone.

### `no-personal-data`: nothing personal is readable

- [ ] Zoom every crop to 200%. No real names, emails, avatars, phone numbers, company names from a
      real customer, or IDs that look real.
- [ ] Self-hosted: the seed data is synthetic (Twenty's demo seed is fine). Your own workspace
      isn't.

### `seed-fictional`: records are made up, including companies and logos

- [ ] Every company, person, deal, email domain and logo in every captured screenshot is
      fictional. Twenty's stock dev seed uses real companies (Airbnb, Anthropic, Linear, Stripe,
      Vercel and more) with their logos. Replace them before capturing. Real names as CRM
      records look like customer data and use those companies' marks.
- [ ] Logos and avatars are generated placeholders (initials, abstract marks), not favicons
      fetched from real domains. Twenty fetches logos from the company's domain, so fictional
      names need non-resolving domains (e.g. `.example`).
- [ ] Email domains are `example.com` / `.example`. Phone numbers come from a fictional range.
- [ ] `seed.description` says what was replaced and how, so the next capture can repeat it.
- [ ] The text guard only reads labels and notes. You are the check for what is in the pixels.

### `source-opened`: the link opens on the code that renders it

- [ ] Click `source.url`. It opens at the pinned SHA, not `main`, and the highlighted line is the
      component's definition (or the JSX that renders the part, for inline parts).
- [ ] `source.component` is spelled exactly as in the file.
- [ ] If the part is a wrapper, the source points at the wrapper the product uses (e.g.
      `RecordTableHeaderCell`), not the design-system primitive underneath. Put the primitive in
      `builtWith`.
- [ ] `site.version.tag` is the release that was actually running when you captured, and its
      commit is `version.commit`.

### `states-seen`: every listed state is in its screenshot

- [ ] For each entry in `states`, open the screenshot for every variant listed and find that state.
      Focus has a visible ring, hover shows a change, and open shows the menu.
- [ ] Nothing is listed that wasn't captured. A state you inferred from the code doesn't count.
- [ ] Open each state's crop from the build (`dist/sites/<site>/<screen>-<part>-<state>-<variant>-*.webp`).
      The part is fully inside it in that state: the whole open menu, the focus ring, the error
      message under the field.
- [ ] `filled` shows real-looking (synthetic) content. `empty` shows the empty state, not a
      loading flash.
- [ ] `note` says how you reached the state when it isn't obvious ("type 'ac' in the search").
- [ ] A state that looks exactly like the default isn't listed. The one exception is a part with
      no other interactive state: then `note` says that nothing visible changes.

### `a11y-tried`: keyboard checks done by hand

- [ ] `a11y.role` comes from the browser's computed accessibility tree, not from guessing the type.
- [ ] Each `keyboard` entry is one thing you did, in words: "Tab reaches the trigger", "Arrow Down
      moves to the next option", "Escape closes and returns focus to the trigger".
- [ ] Failures are recorded as `pass: false` with a note. A product's real accessibility bug is
      data, so don't drop it.
- [ ] `axe` was run scoped to the part, in the captured state, and `checkedAt` is that run's date.
- [ ] Every violated rule is in `axe.rules` with axe's own `id`, `impact` and node count. Don't
      drop a `minor` one to make the list look better.

### `grades-honest`: each grade fits its definition

- [ ] **exact**: you'd ship it as is, with only theming. Nothing on `missing`.
- [ ] **close**: the same component, with gaps you could fill in under an hour. Each gap is on
      `missing`.
- [ ] **adapt**: a starting point that needs real work, like a different structure or behaviour.
- [ ] **noMatch**: nothing in the catalogue is a fair starting point. Prefer this over a stretched
      `adapt`. Weak matches are why we're rebuilding, e.g. Grafana's time range picker → a
      delivery-date picker, or GitLab's List/Board toggle → Chakra Tabs.
- [ ] The visual score didn't decide the grade. A 0.8 similarity can still be `adapt`.
- [ ] The match's own licence lets you use it (it's shown next to the match). Don't grade an
      unlicensed preview `exact`.

### `diff-concrete`: every diff line is checkable

- [ ] Each line names a prop, behaviour, state or measurement. "Supports relative presets", "No
      keyboard type-ahead", "Menu is 240px wide, theirs 320px" are fine. "Feels heavier" and "Less
      polished" aren't.
- [ ] `same` names what makes it a match at all, not just "is a select".
- [ ] `missing` is what the part does that the match can't. `differs` is what both do, but
      differently.

### `licence-right`: licence, version and repo are correct

- [ ] `site.licence` matches the repo's LICENSE file at `version.commit`, as an SPDX id. Twenty:
      `AGPL-3.0` (check for an enterprise directory with its own licence, and note it if the part
      lives there).
- [ ] The derived "can copy into closed source" reads right on the page (false for AGPL, GPL and
      LGPL; true for MIT, Apache, BSD and ISC).
- [ ] `repo` is the canonical upstream, not a fork or a mirror.

### `built-with-sourced`: claims open on evidence

- [ ] Each `confirmed` URL opens on a file or doc that names the library or primitive.
- [ ] `likely` says what the indirect evidence was in its `note`.
- [ ] No claim is older than the captured version without saying so.

### `specs-sane`: specs agree with the screenshot

- [ ] Put the screenshot next to `specsDigest`. The palette's background and text are the colours
      you see behind and in body text.
- [ ] The spacing steps are the ones you'd use to rebuild the screen. A one-off offset (59px, 30px)
      is either removed or explained in `specs.notes.spacing`.
- [ ] `grid` is declared only if every step is on it.
- [ ] The control height is a real button or input height on this screen.

### `notes-mechanism`: notes say how, not how good

- [ ] Part `notes` give sizes, radii, colours and arrangement an agent can reproduce: "28px
      trigger, 4px radius, chevron right; menu opens below with a check on the selected row".
- [ ] Screen `why` notes name a mechanism that transfers to another product, like "filters sit
      directly above the table they filter". Taste words don't count.
- [ ] Nothing in the notes contradicts the specs or the screenshot.
