# Distribute dialog: clean-room spec

Read `README.md` beside this file first. Part slug `share-modal`, screen `summary`. The part box is the
dialog alone: **960 x 700**, white, radius 8, 1px #e5e7eb, over a dark 80% overlay. Take every position
from the `default` screenshot (shot at 1.5x).

## Anatomy (px at 1x)

- Left nav 240 wide, white, right border #e2e8f0, padding 16. Group label "Distribute via" 12 500 #62748e;
  rows 207x32 (36px pitch), radius 6, padding 8, 16px icon + 14px 500 #314158: Anonymous links (active,
  #f1f5f9, #0f172a), Personal links, Website embed, Email embed, Social media, QR code, Dynamic (Pop-up).
  Label "Distribution settings": Link settings, Pretty URL, Custom HTML.
- Right pane #f8fafc, padding 24. Heading "Anonymous links" 18px 600; sub "Responses coming from these
  links will be anonymous" 14 #62748e. Close X top right.
- Switch (on, dark) + "Multi-use link" 14 600 + "Collect multiple responses from anonymous respondents
  with one link." 12 #62748e.
- Bordered card (radius 8, #e2e8f0, padding 16): read-only URL input 36px
  "https://app.quillfern.example/s/kqfsvnps000000000000001" (the capture shows a localhost URL of the
  same length), soft "Copy" button with copy icon, dark "Preview" button with external icon; below, an
  info box 1px #93b4f5-like blue border, radius 8, info icon, two lines in blue #1e3a8a 14px: bold-ish
  "This link powers Website embeds, Email embeds, Social media sharing and QR codes." / "If you disable
  it, these other distribution channels will also get disabled."
- Switch (off) + "Single-use links" + "Allow only one response per survey link."
- At the bottom, four 33px bordered rows (radius 8, 12px 500) with an up-right arrow: Single-use links,
  Data prefilling, Source tracking, Custom start point; each with "Learn more" at right (links).

## States

default (opened by pointer), hover (pointer over "Website embed": grey row), focus (opened by keyboard,
then Tab once: match the `focus` screenshot's ring).

## Behaviour and a11y

Trigger: dark "Distribute" button. Modal dialog (shadcn dialog): focus moves in, trapped, Escape and X
close, focus returns to trigger (the original fails these two, the kit must pass), dialog has an
accessible name, headings in order, switches labelled. Nav rows switch the right pane heading (other
panes can be a short placeholder). Copy writes the URL and dispatches `kesai:run` `{value:"copy"}`.
Visible focus ring on every control. No axe violations.

## Test hooks

`data-kesai-trigger` on Distribute; `data-kesai-part="share-modal"` on the open dialog;
`data-kesai-item` on nav rows; `data-kesai-target="hover"` on Website embed.
Checks: open-moves-focus, dialog-named, focus-trapped, escape-closes, escape-restores-focus,
focus-visible.
