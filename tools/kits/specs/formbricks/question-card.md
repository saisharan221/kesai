# Question card: clean-room spec (survey editor)

Read `README.md` beside this file first. Part slug `question-card`, screen `editor`. [M]=measured.

## Anatomy

Card 846 x 497, 1px #90a1b9, radius 8, white. [M]

- **Header** 844x72, #f8fafc, padding 16, gap 16, radius 8 8 0 0; pointer cursor, click folds the card.
  A 20px star outline icon; title "How would you rate the new Shared Boards?" 14/20 600 black; under it
  "Required · q1" 12/16 #62748e. At right a 184x40 row of icon buttons: Move up (disabled, pale),
  Move down, Duplicate, Delete, More (…) (16-18px icons, ~36-40px hit areas).
- **Tabs** below, side padding 16: "Content" / "Settings", 14/20 500, padding 8 12, 35px tall, gap 12;
  active #0f172b with 2px teal underline, inactive grey #62748e; a 1px #e2e8f0 rule across 812px.
- **Content panel** (padding 16):
  - Row: label "Question*" 14 500; right "Required" + a switch (on: dark #0f172a track, white knob, ~38x20).
  - Rich text box 1px #cbd5e1 radius 8, ~96px tall: toolbar icons (bold, italic, underline, bulleted
    list, numbered list, link (pale), @, pencil (pale)), then the text 14px. Resize grip bottom right.
    To its right a 36x36 soft grey button with an image-plus icon.
  - Secondary button "+ Add description" (#f1f5f9, 1px #e2e8f0, radius 6, 12px 500, ~30px tall).
  - Two columns (gap ~32): "Scale" select with star icon and "Star"; "Range" select "5 points
    (recommended)"; selects 40px, 1px #cbd5e1, radius 6, a divider before the chevron.
  - Two columns: "Lower Label" input "Not useful", "Upper Label" input "Very useful" (40px).
- **Settings panel** (card gets shorter, about 410 tall): see the `selected` screenshot and reproduce it.

## States

default (Content), hover (pointer over header: pointer cursor), focus (Arrow Right from Content:
Settings tab focused with a ring, content still shown or Settings shown — match the `focus`
screenshot), selected (Settings clicked).

## Behaviour and a11y

- Standing part (no trigger). `role="tablist"` with two `role="tab"` (aria-selected, aria-controls) and
  `role="tabpanel"` (aria-labelledby). Arrow Left/Right move between tabs and wrap; selecting follows
  focus. Enter shows the focused tab's panel.
- Tabs and header actions show a visible focus ring (outline or box-shadow).
- Improve on the original: the header fold is a real button (aria-expanded), icon buttons have names,
  every input has a label, no axe violations.
- Dispatch `kesai:run` on `document` with `{value}` for header actions.

## Test hooks

`data-kesai-part="question-card"` on the card; `data-kesai-item` on each tab; state targets
`data-kesai-target="hover"` on the header title, `"selected"` on the Settings tab.
Checks (tools/verify/src/tabs.ts): tabs-exposed, tab-arrows, tab-enter-activates, focus-visible.
