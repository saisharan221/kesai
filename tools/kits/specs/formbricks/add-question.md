# Add question menu: clean-room spec (question type picker)

Read `README.md` beside this file first. Part slug `add-question`, screen `editor`.

## Anatomy [M]

- **Trigger**: "+ Add question to block", #f1f5f9, 1px #e2e8f0, radius 6, 14/20 500 #0f172a,
  padding 8 16, ~36px.
- **Menu**: opens ABOVE the trigger, left edges aligned, ~4px gap. 255.5 x 320 (scrolls), white,
  1px #e2e8f0, radius 8, padding 4, shadow 0 1px 2px rgba(0,0,0,.05).
- **Group label**: 12/16 600 uppercase #62748e, padding 8 8 6, 30px tall.
- **Row**: 245.5x32, padding 6 8, gap 8, radius 8, 14/20 500 #314158, 16px line icon same colour.
- **Highlight** (hover or keyboard): grey #f1f5f9.
- **Separator** between groups: 1px #f1f5f9, full 253.5px, ~6px above/below (see screenshot).

## Content (in order)

INPUT: Free text, File Upload, Signature, Date. CHOICE: Single-Select, Multi-Select, Picture
Selection, Ranking, Matrix. RATING: Rating, Net Promoter Score (NPS), Customer Satisfaction Score
(CSAT), Customer Effort Score (CES). CONTACT: Contact Info, Address. OTHER: Consent, Statement
(Call to Action), Schedule a meeting.
Only the top ~320px show at rest (Ranking is cut in half at the bottom).

## States

default (opened by pointer, no highlight), hover (Single-Select grey), focus (opened with Enter, then
Arrow Down: File Upload highlighted).

## Behaviour and a11y

Standard menu button (shadcn/Radix dropdown-menu): trigger aria-haspopup/expanded; Enter opens and
focuses the first row; arrows move; typeahead; Enter runs (dispatch `kesai:run` `{value}`) and closes;
Escape closes and returns focus. Highlighted row also needs a visible indicator of 3:1 (a 2px left bar
or inset ring on keyboard focus only). No axe violations.

## Test hooks

`data-kesai-trigger` on the trigger; `data-kesai-part="add-question"` on the open menu;
`data-kesai-item` on each row; `data-kesai-target="hover"` on Single-Select, `"focus"` on File Upload.
Checks: open-moves-focus, arrow-down-moves, arrow-up-moves, highlight-announced, enter-runs,
escape-closes, escape-restores-focus, focus-visible.

## Demo

Trigger near the bottom-left of a #ffffff card area so the menu opens upward.
