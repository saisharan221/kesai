# Page actions menu: clean-room spec (Docmost)

Reference: Docmost v0.98.1, commit b1008701d2902a4189f411e274a337f600aee8fe, run locally with fictional data. This
describes what the part does and how it looks, from the running product. No source code, no class
names. Build it from scratch under MIT.

Screenshots (the part cropped from a 1440x900 desktop, with 12px margin around it):
`tools/sites/content/docmost/editor.page-actions-menu.<state>.<variant>.webp`; the part's box in each is in
`tools/sites/content/docmost/site.json`, with each state's note and the keyboard checks the original
passed or failed.

## Purpose and behaviour

The menu behind the "..." button in a page header. Rows with a 16px icon: Copy link, Copy as Markdown,
Add to favorites, Stop watching | Full width (with a small switch; a menuitemcheckbox), Page history,
Attachments, Presentation mode, Add verification (disabled, grey) | Move, Export, Print PDF | Move to
trash (red). Under a last divider, grey 12px lines: "Word count: 87", "Created by: Mara Quillon",
"Created at: Today, 1:56PM". Opening focuses the menu and highlights the first row; arrows move,
Enter runs, Escape closes back to the button. The lines under the divider must sit outside role=menu's
items (axe: the original's menu has children that are not menu items).

## Content (fictional, keep exactly)

As listed above.

## States to reach

default (button pressed), hover (pointer over the 4th row).

## Keyboard checks the kit must pass

open-moves-focus, arrow-down-moves, arrow-up-moves, highlight-announced, enter-runs, escape-closes, escape-restores-focus. axe 0.

## Hooks

A 28px "..." button `data-kesai-trigger` named "Page actions" above the menu's right edge.
`data-kesai-part="page-actions-menu"` on the panel (only while open), `data-kesai-item` on every item;
run dispatches `kesai:run`.

## Look

Font: system UI stack (-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif), **antialiased**
smoothing (set it in the demo). Icons: lucide-react equivalents, thin outline style. Theme through scoped
CSS variables, light and `.dark` on <html>. Size the demo canvas to the part: the kit's
`[data-kesai-part]` box must match the root box below (size score at least 0.95, look at least 0.90).

### Light: boxes and styles (px, relative to the part's root)

```text
div[menu] 230x550 @0,0 | bg rgb(255, 255, 255); border Top:1px rgb(233, 236, 239) Right:1px rgb(233, 236, 239) Bottom:1px rgb(233, 236, 239) Left:1px rgb(233, 236, 239); radius 4px; pad 4px; shadow rgba(0, 0, 0, 0.05) 0px 1px 3px 0px, rgba(0, 0, 0, 0.05) 0px 36px 28px -7px, rgba(0, 0, 0, 0.04) 0px 17px 17px -7px
  div[presentation] 220x0 @5,5
  button[menuitem] 220x35 @5,5 | radius 4px; pad 6.66667px 12px
      icon 16x16 @17,15 | color rgb(0, 0, 0)
    div "Copy link" 170x22 @43,12 | color rgb(0, 0, 0); font 14px/21.7px w400
  button[menuitem] 220x35 @5,40 | radius 4px; pad 6.66667px 12px
      icon 16x16 @17,50 | color rgb(0, 0, 0)
    div "Copy as Markdown" 170x22 @43,47 | color rgb(0, 0, 0); font 14px/21.7px w400
  button[menuitem] 220x35 @5,75 | radius 4px; pad 6.66667px 12px
      icon 16x16 @17,85 | color rgb(0, 0, 0)
    div "Add to favorites" 170x22 @43,82 | color rgb(0, 0, 0); font 14px/21.7px w400
  button[menuitem] 220x35 @5,110 | radius 4px; pad 6.66667px 12px
      icon 16x16 @17,120 | color rgb(0, 0, 0)
    div "Stop watching" 170x22 @43,117 | color rgb(0, 0, 0); font 14px/21.7px w400
  div 220x1 @5,149 | border Top:1px rgb(233, 236, 239)
  button[menuitem] 220x33 @5,154 | radius 4px; pad 6.66667px 12px
      icon 16x16 @17,163 | color rgb(0, 0, 0)
            input[switch] 112x20 @43,161 | color rgb(0, 0, 0); font 14px/21.7px w400
            span 38x20 @117,161 | bg rgb(222, 226, 230); radius 1000px
              span 14x14 @119,164 | bg rgb(255, 255, 255); radius 1000px
              span "Full width" 74x20 @43,161 | color rgb(0, 0, 0); font 14px/20px w400; pad 0px 12px 0px 0px
  button[menuitem] 220x35 @5,187 | radius 4px; pad 6.66667px 12px
      icon 16x16 @17,197 | color rgb(0, 0, 0)
    div "Page history" 170x22 @43,194 | color rgb(0, 0, 0); font 14px/21.7px w400
  button[menuitem] 220x35 @5,222 | radius 4px; pad 6.66667px 12px
      icon 16x16 @17,232 | color rgb(0, 0, 0)
    div "Attachments" 170x22 @43,229 | color rgb(0, 0, 0); font 14px/21.7px w400
  button[menuitem] 220x35 @5,257 | radius 4px; pad 6.66667px 12px
      icon 16x16 @17,267 | color rgb(0, 0, 0)
    div "Presentation mode" 170x22 @43,264 | color rgb(0, 0, 0); font 14px/21.7px w400
  button[menuitem] 220x35 @5,292 | radius 4px; pad 6.66667px 12px
      icon 16x16 @17,302 | color rgb(75, 85, 99)
    div "Add verification" 170x22 @43,299 | color rgb(75, 85, 99); font 14px/21.7px w400
  div 220x1 @5,331 | border Top:1px rgb(233, 236, 239)
  button[menuitem] 220x35 @5,336 | radius 4px; pad 6.66667px 12px
      icon 16x16 @17,346 | color rgb(0, 0, 0)
    div "Move" 170x22 @43,343 | color rgb(0, 0, 0); font 14px/21.7px w400
  button[menuitem] 220x35 @5,371 | radius 4px; pad 6.66667px 12px
      icon 16x16 @17,381 | color rgb(0, 0, 0)
    div "Export" 170x22 @43,378 | color rgb(0, 0, 0); font 14px/21.7px w400
  button[menuitem] 220x35 @5,406 | radius 4px; pad 6.66667px 12px
      icon 16x16 @17,416 | color rgb(0, 0, 0)
    div "Print PDF" 170x22 @43,413 | color rgb(0, 0, 0); font 14px/21.7px w400
  div 220x1 @5,445 | border Top:1px rgb(233, 236, 239)
  button[menuitem] 220x35 @5,450 | radius 4px; pad 6.66667px 12px
      icon 16x16 @17,460 | color rgb(212, 53, 53)
    div "Move to trash" 170x22 @43,457 | color rgb(212, 53, 53); font 14px/21.7px w400
  div 220x1 @5,489 | border Top:1px rgb(233, 236, 239)
      p "Word count: 87" 196x17 @17,494 | color rgb(75, 85, 99); font 12px/16.8px w400
      p "Created by:" 196x17 @17,511 | color rgb(75, 85, 99); font 12px/16.8px w400
        span "Mara Quillon" 73x15 @86,511 | color rgb(75, 85, 99); font 12px/16.8px w500
      p "Created at: Today, 1:56PM" 196x17 @17,528 | color rgb(75, 85, 99); font 12px/16.8px w400
  div[presentation] 10x10 @211,-4 | bg rgb(255, 255, 255); border Top:1px rgb(233, 236, 239) Left:1px rgb(233, 236, 239)
```

### Dark: colours

```text
div[menu] | bg rgb(46, 46, 46); border Top:1px rgb(66, 66, 66) Right:1px rgb(66, 66, 66) Bottom:1px rgb(66, 66, 66) Left:1px rgb(66, 66, 66)
icon | color rgb(201, 201, 201)
div | border Top:1px rgb(66, 66, 66)
input[switch] | color rgb(255, 255, 255)
span | bg rgb(59, 59, 59)
span | bg rgb(255, 255, 255)
icon | color rgb(130, 130, 130)
icon | color rgb(212, 53, 53)
div[presentation] | bg rgb(46, 46, 46); border Top:1px rgb(66, 66, 66) Left:1px rgb(66, 66, 66)
```
