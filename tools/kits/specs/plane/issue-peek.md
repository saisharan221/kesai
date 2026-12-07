# Work item peek: clean-room spec (Plane, side peek panel)

Same method and tags as `state-select.md` in this folder ([M] measured, [S] screenshot, [O]
observed). Pills, avatars, state icons and priority bars are described in `state-select.md`,
`priority-select.md`, `member-select.md` and `label-select.md`; reuse those looks.

Screenshots (`tools/sites/content/plane/`):

- `peek.issue-peek.default.light.webp`, `.default.dark.webp`, `.default.phone.webp`: ORB-17 open in the peek over the list
- `peek.issue-peek.hover.light.webp`: pointer on the State chip under the title

The panel is the right half of the screenshot (711×850 at a 1440×900 viewport, starting at x=720,
y=41). The list behind it is not part of the kit.

## 1. Purpose and placement

Clicking a work item in a list (or Enter on its row link) opens it in a panel docked to the right
edge, over the list, without leaving the page. The list stays visible and usable on the left.
The panel shows actions, the id, an editable title, a row of property chips, the description, a
sub-items bar and a "Properties" section. Escape or the close button closes it.

## 2. Panel [M]

- Width about half the viewport (711px at 1440), full height below the app header with 8px
  inset (top 41px, bottom 9px at 900 high), radius 4px. Background light #ffffff, dark #141415.
  Text 14px/450, line-height 21.5px, colour light #0f0f10, dark #e4e6e7.
- Shadow: `0 4px 8px rgba(0,0,0,.12), 0 6px 12px rgba(16,24,40,.12), 0 1px 16px rgba(16,24,40,.12)`.
- Opens with a 300ms slide-in from the right (transform + opacity, ease-out).
- Content scrolls vertically inside the panel; the header stays.
- Phone (390px): the panel covers the full width (see the phone screenshot).

## 3. Anatomy, top to bottom (x/y relative to the panel) [M][S]

1. **Header** (y 16, 28px tall, 17px side padding):
   - left, gap 8px: three 28px icon buttons (radius 6px, icon 16px, colour light #313435, dark
     #cacdce, hover fill a faint grey): "Close the peek view" (arrow pointing right),
     "Open work item in full screen" (diagonal expand arrows, a link), and a "peek mode" toggle
     (half-filled square).
   - right: "Saved" status text 13px/450 muted (#494d50 light / #afb3b6 dark) appears after an
     edit; an "Unsubscribe" button (13px/500, 1px border, radius 6px, padding 0 12px, 28px tall);
     a 28px "copy link" icon button and a 28px "…" more button, both bordered.
2. **Id** (y 87): "ORB-17", 12px/500, muted.
3. **Title** (y 124): an auto-growing textarea, 20px/600, line-height 25px, padding 0 12px
   (text aligns with the id at x 33). While focused, a small counter "41/255" (11px, bordered
   chip, radius 4px) shows at its right end.
4. **Property chips** (y 167, gap ~ 30px between chips): borderless 32px-tall buttons (padding 0
   10px, radius 6px, 14px/450 text, 16px icon, hover fill light #f2f2f3 / dark a faint white):
   state "◌ Backlog", priority "▂▄ Medium", assignee avatar + "priya", start date "📅 Dec 08,
   2026", due date "📅 Dec 16, 2026". Long values truncate with an ellipsis ("Dec 0…" in the
   narrower screenshot).
5. **Description** (y 217): rich text, 16px/400 body, 24px line-height; headings (h3 22px/600 with
   28px top padding), bullet lists. Long descriptions are clamped with a fade and a "Show all"
   button (14px, link colour light #005685, dark a lighter blue).
6. **Reactions and edited line** (y 400): left an "Add reaction" 20px icon button (smiley); right
   a muted 11px "Last edited by <name> <time> ago" with a clock icon, inside a 28px ghost button.
7. **Sub-items bar** (y 451): a 38px tall group, radius 8px, 1px border light #eaebec / dark
   #222425, background light #f9f9f9 / dark #181a1b: "Add sub-work item" (13px/500 with icon),
   a split dropdown (relation icon + chevron), a link icon button, an attachment icon button,
   separated by thin dividers.
8. **Properties** (y 537): heading 14px/600. Then collapsible groups:
   - "Details ▾" (12px/600 toggle row, 24px): rows with a 16px muted icon + 13px muted label in a
     128px column (Parent, Labels), and a value button filling the rest (13px, 28–32px tall,
     radius 6px, padding 0 8–10px, hover fill). Parent shows the placeholder "Add parent work
     item" in muted text; Labels shows label chips (12px, fill light #f2f2f3, radius 6px, colour
     dot + name).
   - a 1px divider (light #eaebec, dark #222425), 20px margins
   - "Project structure ▾": Cycle ("◐ Sprint 15"), Modules (chip "▦ Offline sync" in the same
     filled chip style).
   - Below the fold (scroll): an Activity section with comments; the kit may show two comments
     (avatar, name, relative time, text) and a comment box, or stop after Properties.

## 4. Demo content

ORB-17 "Cache job attachments for offline viewing", state Backlog, priority Medium, assignee
priya, Dec 08 – Dec 16, 2026, labels Performance (#F76B15) and Offline (#0090FF), cycle Sprint
15, module Offline sync. Description: "Crews lose signal on site and can no longer open the
photos and PDFs attached to a job." then an h3 "Scope" and three bullets: "Download attachments
of today's jobs on Wi-Fi", "Show a badge on attachments that are available offline", "Cap the
cache at 500 MB and evict the oldest first". The demo page shows a plain list of a few work items
on the left (any simple rows) so the panel opens over something; clicking a row or pressing Enter
on it opens the panel.

## 5. Behaviour [O]

- Opens from a row click or Enter on the row link. The original leaves focus on the row in the
  list. Escape closes; the close button closes; focus stays on / returns to the row.
- The title is editable in place (blur saves, shows "Saved"); the chips open their menus in the
  product (in the kit they may be display-only or reuse the select kits; not required).
- "Details" and "Project structure" collapse and expand.
- Tab in the original never enters the panel from the list (it continues through the list's
  pills behind it).

## 6. Keyboard and accessibility (kit)

The original fails: focus does not move into the panel; the panel has no role or name; Tab
leaves it; axe reports `button-name`, `label` and `heading-order`. The kit:

- is a non-modal dialog: `role="dialog"`, `aria-label` (or labelledby) naming it, e.g. "ORB-17
  Cache job attachments for offline viewing";
- moves focus into the panel on open (the close button or the title), keeps Tab and Shift+Tab
  inside the panel while it is open (wrap from last to first control), Escape closes and returns
  focus to the row that opened it;
- every control has a visible focus ring and an accessible name; the title textarea has a label;
  heading levels go in order;
- axe 0 violations in both themes.

## 7. Kesai hooks (required)

`data-kesai-part="issue-peek"` on the panel (visible while open). The element that opens it (the
demo's first row link): `data-kesai-trigger`; the suite opens it with Enter on that trigger.
Closing dispatches nothing special. Optional `onClose`, `onTitleChange` props.

## 8. Demo

As section 4, with the panel open on load (a `defaultOpen` flag) for the screenshots and closed
with `?closed`. `theme` prop light/dark plus host opt-out.
