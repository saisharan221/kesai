# Search: clean-room spec (Docmost)

Reference: Docmost v0.98.1, commit b1008701d2902a4189f411e274a337f600aee8fe, run locally with fictional data. This
describes what the part does and how it looks, from the running product. No source code, no class
names. Build it from scratch under MIT.

Screenshots (the part cropped from a 1440x900 desktop, with 0px margin around it):
`tools/sites/content/docmost/search.search-spotlight.<state>.<variant>.webp`; the part's box in each is in
`tools/sites/content/docmost/site.json`, with each state's note and the keyboard checks the original
passed or failed.

## Purpose and behaviour

A ⌘K / Ctrl+K search dialog over pages. A search field, a filter row (Space: Operations, Type: Pages,
Title only, + Filter; make them buttons, "Title only" a toggle), then a scrolling list of results: emoji,
title, age at the right, and a two-line excerpt with the matched words bold. Arrow keys move a
highlight, Enter opens it, Escape closes and returns focus. The original highlights nothing until an
arrow is pressed, so Enter does nothing, and the highlight and dialog are unnamed to screen readers: the
kit highlights the first result at once, exposes it with aria-activedescendant on a combobox, and names
the dialog "Search".

## Content (fictional, keep exactly)

The demo opens with the query "check" and these results (age "24 minutes ago"): Opening checklist 🌅,
Closing checklist 🌙, Radio procedure 📻, Distress calls 🆘, Crane inspection 🪝, Harbour handbook ⚓,
Maintenance log 🛠️, Season calendar 📅, Supplier notes 🧾. Excerpts: "Opening checklist for the
Harbourline crew. Update this page when ... changes. Tide tables are checked every Monday before the
rota ... Walk the pontoon and check the cleats Charge both handheld" (similar for others). A query with no
match shows a centred "No results found...".

## States to reach

default (query "check" typed), selected (Arrow Down three times), empty (query "checkzzz", mark the field data-kesai-input so the suite types "zzz").

## Keyboard checks the kit must pass

open-focuses-input, arrow-down-moves, arrow-up-moves, highlight-announced, enter-runs, escape-closes, escape-restores-focus, dialog-named. axe 0.

## Hooks

A "Search ⌘K" button with `data-kesai-trigger` and `data-kesai-open-key="ControlOrMeta+k"`.
`data-kesai-part="search-spotlight"` on the dialog panel (only while open), `data-kesai-input`,
`data-kesai-item` on each result; run dispatches `kesai:run` {detail:{value}} and closes.

## Look

Font: system UI stack (-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif), **antialiased**
smoothing (set it in the demo). Icons: lucide-react equivalents, thin outline style. Theme through scoped
CSS variables, light and `.dark` on <html>. Size the demo canvas to the part: the kit's
`[data-kesai-part]` box must match the root box below (size score at least 0.95, look at least 0.90).

### Light: boxes and styles (px, relative to the part's root)

```text
section[dialog] 780x740 @0,0 | bg rgb(255, 255, 255); radius 4px; shadow rgba(0, 0, 0, 0.05) 0px 1px 3px 0px, rgba(0, 0, 0, 0.05) 0px 36px 28px -7px, rgba(0, 0, 0, 0.04) 0px 17px 17px -7px
          icon 20x20 @27,27 | color rgb(75, 85, 99)
        input placeholder "Search..." 756x50 @12,12 | color rgb(0, 0, 0); font 18px/48px w400; radius 4px; pad 0px 16.6667px 0px 48px
                icon 16x16 @29,92 | color rgb(73, 80, 87)
                span "Space: Operations" 114x30 @55,85 | color rgb(73, 80, 87); font 13px/13px w500
                icon 14x14 @179,93 | color rgb(73, 80, 87)
                icon 16x16 @227,92 | color rgb(73, 80, 87)
                span "Type: Pages" 76x30 @253,85 | color rgb(73, 80, 87); font 13px/13px w500
                icon 14x14 @339,93 | color rgb(73, 80, 87)
                icon 16x16 @387,92 | color rgb(73, 80, 87)
                span "Title only" 57x30 @413,85 | color rgb(73, 80, 87); font 13px/13px w500
                icon 16x16 @693,92 | color rgb(73, 80, 87)
                span "Filter" 32x30 @719,85 | color rgb(73, 80, 87); font 13px/13px w500
    div 780x660 @0,128 | border Top:1px rgb(233, 236, 239); pad 4px
                div "🌅" 20x25 @20,157 | color rgb(0, 0, 0); font 16px/24.8px w400
                p "Opening checklist" 130x25 @56,140 | color rgb(0, 0, 0); font 16px/24.8px w400
                p "19 minutes ago" 86x17 @670,144 | color rgb(75, 85, 99); font 12px/16.8px w400
                p "Opening for the Harbourline crew. Update this page" 700x34 @56,165 | color rgb(0, 0, 0); font 12px/16.8px w400
                b "checklist" 55x15 @107,165 | color rgb(0, 0, 0); font 12px/16.8px w700
                b "checked" 51x15 @599,165 | color rgb(0, 0, 0); font 12px/16.8px w700
                b "check" 36x15 @284,182 | color rgb(0, 0, 0); font 12px/16.8px w700
                div "🌙" 20x25 @20,229 | color rgb(0, 0, 0); font 16px/24.8px w400
                p "Closing checklist" 123x25 @56,212 | color rgb(0, 0, 0); font 16px/24.8px w400
                p "27 minutes ago" 87x17 @669,216 | color rgb(75, 85, 99); font 12px/16.8px w400
                p "Closing for the Harbourline crew. Update this page" 700x34 @56,237 | color rgb(0, 0, 0); font 12px/16.8px w400
                b "checklist" 55x15 @102,237 | color rgb(0, 0, 0); font 12px/16.8px w700
                b "checked" 51x15 @593,237 | color rgb(0, 0, 0); font 12px/16.8px w700
                b "check" 36x15 @284,254 | color rgb(0, 0, 0); font 12px/16.8px w700
                div "📻" 20x25 @20,302 | color rgb(0, 0, 0); font 16px/24.8px w400
                p "Radio procedure" 120x25 @56,285 | color rgb(0, 0, 0); font 16px/24.8px w400
                p "27 minutes ago" 87x17 @669,289 | color rgb(75, 85, 99); font 12px/16.8px w400
                p "changes. Tide tables are every Monday before the r" 700x34 @56,310 | color rgb(0, 0, 0); font 12px/16.8px w400
                b "checked" 51x15 @198,310 | color rgb(0, 0, 0); font 12px/16.8px w700
                b "check" 36x15 @563,310 | color rgb(0, 0, 0); font 12px/16.8px w700
                b "check" 36x15 @161,326 | color rgb(0, 0, 0); font 12px/16.8px w700
                b "check" 36x15 @410,326 | color rgb(0, 0, 0); font 12px/16.8px w700
                div "🆘" 20x25 @20,374 | color rgb(0, 0, 0); font 16px/24.8px w400
                p "Distress calls" 96x25 @56,357 | color rgb(0, 0, 0); font 16px/24.8px w400
                p "11 minutes ago" 84x17 @672,361 | color rgb(75, 85, 99); font 12px/16.8px w400
                p "changes. Tide tables are every Monday before the r" 700x34 @56,382 | color rgb(0, 0, 0); font 12px/16.8px w400
                b "checked" 51x15 @198,382 | color rgb(0, 0, 0); font 12px/16.8px w700
                b "check" 36x15 @563,382 | color rgb(0, 0, 0); font 12px/16.8px w700
                b "check" 36x15 @161,399 | color rgb(0, 0, 0); font 12px/16.8px w700
                b "check" 36x15 @410,399 | color rgb(0, 0, 0); font 12px/16.8px w700
                div "🪝" 20x25 @20,446 | color rgb(0, 0, 0); font 16px/24.8px w400
                p "Crane inspection" 123x25 @56,430 | color rgb(0, 0, 0); font 16px/24.8px w400
                p "27 minutes ago" 87x17 @669,434 | color rgb(75, 85, 99); font 12px/16.8px w400
                p "changes. Tide tables are every Monday before the r" 700x34 @56,454 | color rgb(0, 0, 0); font 12px/16.8px w400
                b "checked" 51x15 @198,454 | color rgb(0, 0, 0); font 12px/16.8px w700
                b "check" 36x15 @563,454 | color rgb(0, 0, 0); font 12px/16.8px w700
                b "check" 36x15 @161,471 | color rgb(0, 0, 0); font 12px/16.8px w700
                b "check" 36x15 @410,471 | color rgb(0, 0, 0); font 12px/16.8px w700
                div "⚓" 20x25 @20,519 | color rgb(0, 0, 0); font 16px/24.8px w400
                p "Harbour handbook" 136x25 @56,502 | color rgb(0, 0, 0); font 16px/24.8px w400
                p "27 minutes ago" 87x17 @669,506 | color rgb(75, 85, 99); font 12px/16.8px w400
                p "changes. Tide tables are every Monday before the r" 700x34 @56,527 | color rgb(0, 0, 0); font 12px/16.8px w400
                b "checked" 51x15 @198,527 | color rgb(0, 0, 0); font 12px/16.8px w700
                b "check" 36x15 @563,527 | color rgb(0, 0, 0); font 12px/16.8px w700
                b "check" 36x15 @161,544 | color rgb(0, 0, 0); font 12px/16.8px w700
                b "check" 36x15 @410,544 | color rgb(0, 0, 0); font 12px/16.8px w700
                div "🛠️" 20x25 @20,591 | color rgb(0, 0, 0); font 16px/24.8px w400
                p "Maintenance log" 120x25 @56,574 | color rgb(0, 0, 0); font 16px/24.8px w400
                p "27 minutes ago" 87x17 @669,578 | color rgb(75, 85, 99); font 12px/16.8px w400
                p "changes. Tide tables are every Monday before the r" 700x34 @56,599 | color rgb(0, 0, 0); font 12px/16.8px w400
                b "checked" 51x15 @198,599 | color rgb(0, 0, 0); font 12px/16.8px w700
                b "check" 36x15 @563,599 | color rgb(0, 0, 0); font 12px/16.8px w700
                b "check" 36x15 @161,616 | color rgb(0, 0, 0); font 12px/16.8px w700
                b "check" 36x15 @410,616 | color rgb(0, 0, 0); font 12px/16.8px w700
                div "📅" 20x25 @20,664 | color rgb(0, 0, 0); font 16px/24.8px w400
                p "Season calendar" 120x25 @56,647 | color rgb(0, 0, 0); font 16px/24.8px w400
                p "27 minutes ago" 87x17 @669,651 | color rgb(75, 85, 99); font 12px/16.8px w400
                p "changes. Tide tables are every Monday before the r" 700x34 @56,672 | color rgb(0, 0, 0); font 12px/16.8px w400
                b "checked" 51x15 @198,672 | color rgb(0, 0, 0); font 12px/16.8px w700
                b "check" 36x15 @563,672 | color rgb(0, 0, 0); font 12px/16.8px w700
                b "check" 36x15 @161,688 | color rgb(0, 0, 0); font 12px/16.8px w700
                b "check" 36x15 @410,688 | color rgb(0, 0, 0); font 12px/16.8px w700
                div "🧾" 20x25 @20,736 | color rgb(0, 0, 0); font 16px/24.8px w400
                p "Supplier notes" 104x25 @56,719 | color rgb(0, 0, 0); font 16px/24.8px w400
                p "27 minutes ago" 87x17 @669,723 | color rgb(75, 85, 99); font 12px/16.8px w400
```

### Dark: colours

```text
section[dialog] | bg rgb(36, 36, 36)
icon | color rgb(130, 130, 130)
input placeholder "Search..." | color rgb(201, 201, 201)
icon | color rgb(134, 142, 150)
div | border Top:1px rgb(66, 66, 66)
```
