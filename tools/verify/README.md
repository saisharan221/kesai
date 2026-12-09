# @kesai/verify

The "Check it" step for Kesai teardowns. It runs two checks on a kit in your app:

1. **Behaviour.** It runs the part's keyboard checks (from `a11y.keyboard` in the part data) on the page.
2. **Visual.** It scores each captured state × theme against the original's crop.

The package isn't published. Run it from this repo:

```sh
bunx @kesai/verify twenty/command-menu --url http://localhost:5173/command-menu
node tools/verify/src/cli.ts twenty/command-menu --url http://localhost:5173/command-menu
```

Node needs version 23.6 or later, because the CLI is TypeScript run directly.

If the page loads with the part already open, the suite closes it first: Escape, then the trigger. It fails only if neither works.

## Hooks the kit emits

The suite finds the part only through these attributes. Kits in `tools/kits` emit them.

| Attribute                  | On                                                                                                            |
| -------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `data-kesai-part="<part>"` | The part's root, visible while open                                                                           |
| `data-kesai-trigger`       | The button that opens it. Focus starts here, and must return here on Escape                                   |
| `data-kesai-input`         | The search field                                                                                              |
| `data-kesai-item`          | Every row. Mark the highlighted row with `data-highlighted`, `aria-selected="true"` or `data-selected="true"` |
| `data-kesai-expand`        | A collapsible section's toggle, with `aria-expanded`. Optional; it drives the `open` state                    |
| `kesai:run` event          | A bubbling `CustomEvent` with `{ detail: { value } }`, fired when a row runs. A URL change also counts        |

The theme follows `class="dark"` on `<html>` (it also emulates `prefers-color-scheme`).

## Checks

Every check has a stable id, stored as `a11y.keyboard[].id` in the part data. Each one runs on a fresh page load.

| id                      | Passes when                                                                                                      |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `open-focuses-input`    | ⌘/Ctrl+K from the trigger opens the part, and focus lands in the search field                                    |
| `arrow-down-moves`      | Arrow Down moves the highlight to another row                                                                    |
| `arrow-up-moves`        | Arrow Up moves it back                                                                                           |
| `highlight-announced`   | The highlighted row is focused, or the input's `aria-activedescendant` points at it, or it's a selected `option` |
| `enter-runs`            | Enter fires `kesai:run`, or changes the URL or the page                                                          |
| `escape-closes`         | Escape hides the part                                                                                            |
| `escape-restores-focus` | After Escape, focus is back on the trigger                                                                       |
| `tab-reaches-all`       | Tab visits every focusable control in the part before leaving it                                                 |
| `focus-visible`         | Every Tab stop inside the part shows an outline or box-shadow                                                    |

The same functions run in three places:

- the CLI;
- `src/original.ts`, on the self-hosted original;
- the portable spec that ships in each kit, `generated/<site>/<part>.kesai.spec.ts`. It's `src/suite.ts` inlined, and its only dependency is `@playwright/test`:

```sh
KESAI_URL=http://localhost:5173/command-menu npx playwright test command-menu.kesai.spec.ts
```

## Visual score

Each state is put in place with the capture's own recipe. If the part's root is a full-screen overlay (a modal backdrop), the page is cut to the original's measured box instead of using the element. Its render (the `[data-kesai-part]` element) is then compared with the original's crop (the screenshot cut to the measured box).

**Normalising.** Both images are scaled to 128 px wide and blurred with σ = 1 px. The shorter one is padded with its own edge colour.

**Scoring.** The score is `100 × structure^1.5 × colour^2`:

- `structure` is SSIM on luminance over 8×8 windows, each weighted by its detail. Empty background can't carry the score.
- `colour` is 1 minus the mean colour distance over 8 px blocks.

A state the kit can't reach scores 0 and is written with `reached: false` and a `note` saying why; it stays in the mean. A state the part data lists but that has no original screenshot (or box) can't be scored: it is listed under `visual.missing` with `why`, never dropped silently.

**Alignment.** Before scoring, the render may slide by up to ±5% of each of the original's own dimensions (min 1 px), per axis, so a short part (a toolbar) can't be rescued by a shift of a quarter of its height.

**Size.** Scoring crops the kit to the original's box, so a kit of the wrong size could still look right. The size check is its own number: per state, the kit part's CSS box against the original's (width ratio × height ratio, smaller over larger), in `visual.size` with both boxes. The original's size is its measured box less the capture's `pad` on each side not clamped at the viewport edge, and a kit render is cut with the same pad, so both crops are made the same way. For a full-screen overlay root, the kit's box is its first visible child smaller than the viewport (the dialog). The gate fails a size score under `KIT_SIZE_MIN` (0.95).

`src/visual.test.ts` calibrates the score on Twenty's crops:

| Comparison                          | Score |
| ----------------------------------- | ----- |
| Identical                           | 100   |
| JPEG q50, or 0.67× scale            | ≥ 95  |
| Shifted 2 px                        | ≥ 85  |
| Moved 4% of its width               | ≥ 90  |
| A 4:1 strip moved 25% of its height | ≤ 35  |
| Default vs filled state             | < 40  |
| Light vs dark                       | ≤ 10  |
| A plain `<ul>` list                 | ≤ 25  |

Twenty re-rendered live against its own capture scores 93–100 per state (`bun run src/original.ts twenty/command-menu`). That's the ceiling, and it's written as `original.visual` so a reader can tell a kit's gap from the scorer's limit.

## Output (for the MCP's `verify_build`)

The CLI prints:

```
twenty/command-menu · kit · http://localhost:5173/command-menu

Behaviour  9/9
  ✓ open-focuses-input
  …
  ✗ <id>: <note>          (failed checks only carry a note)

Visual     81/100
  default.light     84
  open.phone         0  NOT REACHED: <why>
  …
  5/6 states reached · size 0.97
  hover.dark         –  MISSING: no screenshot (…)

Kit        kh1:sha256:…

original 7/9 · kit 9/9 · visual 81/100
JSON: /abs/path/kesai-verify/twenty/command-menu.json
```

| Exit code | Means                                            |
| --------- | ------------------------------------------------ |
| 0         | Every behaviour check passed                     |
| 1         | At least one behaviour check failed              |
| 2         | Usage or setup error, with the message on stderr |

The JSON goes to `./kesai-verify/<site>/<part>.json` (change it with `--out`, or use `--json` to print it). It's the contract's `verificationFileSchema` (`@cc/core/sites`):

```jsonc
{
  "behaviour": {
    "passed": 9,
    "total": 9,
    "checks": [
      { "id": "escape-closes", "pass": true, "kind": "keyboard" },
      { "id": "aria-dialog-name", "pass": false, "note": "…", "kind": "axe" }
    ]
  },
  "visual": {
    "score": 0.81,
    "perState": [
      { "state": "default", "variant": "light", "score": 0.84 },
      { "state": "open", "variant": "phone", "score": 0, "reached": false, "note": "…" }
    ],
    "missing": [{ "state": "hover", "variant": "dark", "why": "no screenshot (…)" }],
    "size": {
      "score": 0.97,
      "perState": [
        {
          "state": "default",
          "variant": "light",
          "kit": { "w": 400, "h": 860 },
          "original": { "w": 410, "h": 860 }
        }
      ]
    }
  },
  "against": "kit",
  "origin": "live",
  "kitHash": "kh1:sha256:…", // the kit measured: @cc/core/kit-hash
  "renders": [
    {
      "state": "default",
      "variant": "light",
      "key": "tools/verify/results/…/kit-default-light.webp"
    }
  ],
  "checkedAt": "2026-12-06T20:00:00.000Z",
  "original": {
    "behaviour": { "passed": 7, "total": 9, "checks": [] },
    "against": "original",
    "origin": "recorded", // or "live": run on the product by src/original.ts
    "checkedAt": "…"
  },
  "runs": [] // raw runs: every observation, structure/colour per state
}
```

With `--no-visual` the file has `"visual": null`: it is not a verification build-sites can attach, and `--write-results` refuses it.

**Which kit.** `kitHash` is the hash the sites gate recomputes from the kit record's `files[]` and `tools/kits/items/<site>/<part>/`. The CLI also hashes what the page's registry serves (`<origin>/r/<site>/<part>.json`, or `--registry`); if that differs from the repo's kit, it warns, and `--write-results` refuses (rebuild the demo). Re-running only the original reuses the stored kit run only when its `kitHash` is the current kit's; otherwise it stops and asks for a kit re-run.

Scores in the JSON are 0–1. The printed result shows them out of 100.

## A toolbar's checks

A toolbar is a standing part: it's on the page from the start, and nothing opens it. The suite treats a part as standing when the page has no `data-kesai-trigger`. It then opens nothing, and every check starts from the page start.

The hooks are `data-kesai-part` on the toolbar and `data-kesai-item` on every tool. When the item wraps its control (a `<label>` around a visually hidden radio, as in the Excalidraw kit), the checks read focus, the checked state and ARIA from the control inside it. The active tool is the one that's `:checked`, `aria-checked="true"` or `aria-pressed="true"`. A tool's number key is read from its `aria-keyshortcuts`, or from the digit shown on the tool.

| id                        | Passes when                                                                             |
| ------------------------- | --------------------------------------------------------------------------------------- |
| `number-key-selects`      | A tool's number key, pressed with focus on nothing, makes that tool the only active one |
| `tab-reaches-active-tool` | The first tool Tab reaches from the page start is the active one                        |
| `one-tab-stop`            | Tab from that tool leaves the tools                                                     |
| `arrow-moves`             | Arrow Right moves focus to another tool and makes it the active one                     |
| `group-named`             | The tools share one `toolbar`, `radiogroup`, `group` or `fieldset`, and it has a name   |
| `tools-named`             | Every tool has an accessible name                                                       |
| `shortcuts-exposed`       | Every tool has `aria-keyshortcuts`                                                      |

On a standing part, `focus-visible` Tabs from the page start into the part and checks every Tab stop there.

The checks are in `src/toolbar.ts`, which adds them to the suite's registry. A portable spec carries them only when its part records one of them.

Excalidraw's toolbar passes 6 of 8 (`bun run src/original.ts excalidraw/toolbar`, with Excalidraw on :3030). Arrow Right selects the next tool but drops focus out of the tools, and nothing groups the tools. The tests run the checks on `fixtures/toolbar.html` (`?wrapped` puts each tool in a label).

A standing part gets a visual score too. It isn't opened: each state follows the capture's note. `selected` presses the key the note quotes (on a phone, taps the named tool), `hover` points at the named tool, and `focus` Tabs from the page start to a tool. The kit is cropped with the capture's `pad`. Where the capture's box met the viewport edge, the pad lost there is unknown, so the original's size on that axis is a range and the kit is compared with the nearest size in it.

## A date picker's checks

Umami's custom range adds five checks, in `src/datepicker.ts`. They use the suite's hooks: the trigger opens the dialog. The calendar is found by ARIA, as a `role="grid"` whose days carry their date in `data-day` or their name.

| Check                   | Passes when                                                                    |
| ----------------------- | ------------------------------------------------------------------------------ |
| `open-with-keyboard`    | Enter on the focused trigger opens the part                                    |
| `mode-arrows`           | Arrow Right moves focus to the other button of the mode toggle                 |
| `grid-arrows`           | In the calendar, Arrow Right moves one day and Arrow Down one week             |
| `range-with-keyboard`   | Enter on a day, three Arrow Rights, Enter: both days are selected, Apply is on |
| `cancel-restores-focus` | Cancel, pressed with Enter, closes the part and focus returns to the trigger   |

## Screen-reader transcript

Each run also records what a screen reader says after every key of the part's keyboard flow. The capture did this for the original; the CLI does it for the kit with the same keys, so the two read side by side:

```
Screen reader
  ⌘K         original  textbox, Search, placeholder Type anything...
             kit       combobox, Search, has popup listbox, expanded, …
  ArrowDown  original  (nothing)
             kit       option, See deleted Companies, selected, not disabled
  …
```

**The reader.** It's `@guidepup/virtual-screen-reader`, injected into the page under test. It's the copy `tools/sites` installs, started and read the way the capture does it (`tools/sites/src/screenreader.ts`). It reads the accessibility tree and follows focus and live regions. It isn't VoiceOver or NVDA, so quote it as "a virtual screen reader announces".

**The keys.** The flow is the capture's own (`screenReader` in `tools/sites/content/<site>/evidence/<part>.json`). Without one, the keys come from the part's checks: open, arrows, Enter and Escape for a menu; open, Tab and Escape for a dialog. The flow starts where the capture's did, at the page start with focus on nothing. Only a part with no shortcut starts on its trigger, where Enter opens it.

**One added rule.** The virtual reader speaks when focus moves. It says nothing when a key moves `aria-activedescendant` on the element that keeps focus, which is how a combobox tells a real screen reader which option is active. So when a key changes that attribute and focus stays put, the option it now points at is read with the same reader, and the step is marked `via: "aria-activedescendant"`. A part that moves its highlight without the attribute stays silent, as it does for a real screen reader.

**Where it goes.** The transcript has the contract's shape (`screenReaderSchema` in `@cc/core/sites`), and sits on each raw run in `runs`:

```jsonc
"screenReader": {
  "tool": "@guidepup/virtual-screen-reader@0.33.0",
  "flow": "open-arrow-enter-escape",
  "steps": [
    { "key": "⌘K", "spoken": ["combobox, Search, …"] },
    { "key": "ArrowDown", "spoken": ["option, See deleted Companies, …"], "via": "aria-activedescendant" }
  ],
  "checkedAt": "2026-12-06T22:06:15.284Z"
}
```

The original's run carries the capture's transcript, or its own when `src/original.ts` ran live. The published verification doesn't change.

| Flag                   | Does                                                                                  |
| ---------------------- | ------------------------------------------------------------------------------------- |
| `--no-screen-reader`   | Skips the transcript                                                                  |
| `--screen-reader-only` | Records only the transcript and adds it to the stored results; nothing else is re-run |

## Results for the site

**Where the part data comes from.** `--content <url|dir>` (default: this repo's `tools/sites/content`, or `KESAI_CONTENT_DIR`). A URL must serve the content layout, `<url>/<site>/site.json` and `<url>/<site>/<screen>.<part>.<state>.<variant>.webp`; the files are cached beside the output in `.content/`. A screenshot the server doesn't have is reported missing.

**Before it could be published** (it isn't; `private: true`): a public URL serving that content layout (or a manifest from build-sites' content-hashed keys); `@cc/core` is a workspace dependency (publish it or bundle `sites` and `kit-hash`); the bin is TypeScript run by Node 23+/Bun (ship compiled JS for older Node); the kit hash and `writeResults` read the repo (`tools/kits`), which a user's app doesn't have, so outside the repo only the served-registry hash applies; and Chromium is installed by `playwright install`, not by the package.

Run the kit first after a kit change (it records the new `kitHash`), then the original if you want it live:

```sh
node src/cli.ts twenty/command-menu --url <kit demo> --write-results
bun run src/original.ts twenty/command-menu            # live original (needs Twenty on :3020); --recorded to use site.json
bun run src/original.ts excalidraw/toolbar             # live original (needs Excalidraw on :3030)
```

This writes `results/<site>/<part>.json`, which build-sites reads, plus `results/<site>/<part>/kit-<state>-<variant>.webp`, the renders that sit beside the original crops.

A live original run stays on this machine: every request to another host goes to a proxy that isn't there. Excalidraw, for one, asks its vendor's CDN for fonts and loads an analytics script.
