# Slash command menu: clean-room spec (Docmost)

Reference: Docmost v0.98.1, commit b1008701d2902a4189f411e274a337f600aee8fe, run locally with fictional data. This
describes what the part does and how it looks, from the running product. No source code, no class
names. Build it from scratch under MIT.

Screenshots (the part cropped from a 1440x900 desktop, with 12px margin around it):
`tools/sites/content/docmost/editor.slash-menu.<state>.<variant>.webp`; the part's box in each is in
`tools/sites/content/docmost/site.json`, with each state's note and the keyboard checks the original
passed or failed.

## Purpose and behaviour

A block menu that opens when "/" is typed on an empty editor line. A scrolling list (the panel stays
372px tall) of commands in groups; each row has a 28px bordered icon tile, a name and a one-line
description. The first row is highlighted on open. Arrow Down/Up move the highlight (wrapping) and keep
it in view; pointer hover moves it too; Enter runs it; Escape closes and returns focus to the line.
Typing after "/" filters by name; group headings of empty groups disappear; the first match is
highlighted. Nothing is shown when nothing matches.

## Content (fictional, keep exactly)

Group "Basic": Text (Just start typing with plain text.), To-do list (Track tasks with a to-do list.),
Heading 1 (Big section heading.), Heading 2 (Medium section heading.), Heading 3 (Small section heading.),
Bullet list (Create a simple bullet list.), Numbered list (Create a list with numbering.), then Quote,
Code block, Divider, Callout, Table, Image with short descriptions of your own. Typing "head" leaves
the three headings. The demo shows an editor line with "/" (and the typed query) above the menu.

## States to reach

default (open, first row), selected (Arrow Down three times), hover (pointer over the 4th row), filled (typed "head").

## Keyboard checks the kit must pass

arrow-down-moves, arrow-up-moves, highlight-announced, enter-runs, escape-closes, plus escape-restores-focus. The listbox must contain only options and groups (the original has stray status nodes inside it, an axe `aria-required-children` violation); axe 0.

## Hooks

`data-kesai-trigger` + `data-kesai-open-key="/"`: the focusable editor line (a textbox/combobox).
`data-kesai-part="slash-menu"`: the panel, only while open. `data-kesai-input`: the editor line itself
(focus stays there; use aria-activedescendant). `data-kesai-item`: each row (role=option,
aria-selected on the highlighted one). Run dispatches a bubbling `kesai:run` CustomEvent {detail:{value}}.

## Look

Font: system UI stack (-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif), **antialiased**
smoothing (set it in the demo). Icons: lucide-react equivalents, thin outline style. Theme through scoped
CSS variables, light and `.dark` on <html>. Size the demo canvas to the part: the kit's
`[data-kesai-part]` box must match the root box below (size score at least 0.95, look at least 0.90).

### Light: boxes and styles (px, relative to the part's root)

```text
div[listbox] 292x372 @0,0 | bg rgb(255, 255, 255); border Top:1px rgb(222, 226, 230) Right:1px rgb(222, 226, 230) Bottom:1px rgb(222, 226, 230) Left:1px rgb(222, 226, 230); radius 4px; pad 10px; shadow rgba(0, 0, 0, 0.05) 0px 1px 3px 0px, rgba(0, 0, 0, 0.05) 0px 20px 25px -5px, rgba(0, 0, 0, 0.04) 0px 10px 10px -5px
        div[group] 270x2626 @11,11
          p "basic" 270x25 @11,11 | color rgb(75, 85, 99); font 16px/24.8px w500; capitalize
          button[option] 270x45 @11,40 | bg rgb(233, 236, 239); radius 4px; pad 4px
              div 28x28 @15,48 | bg rgb(255, 255, 255); border Top:1px rgb(206, 212, 218) Right:1px rgb(206, 212, 218) Bottom:1px rgb(206, 212, 218) Left:1px rgb(206, 212, 218); radius 4px
                icon 18x18 @20,53 | color rgb(0, 0, 0)
                p "Text" 218x20 @59,44 | color rgb(0, 0, 0); font 14px/20.3px w500
                p "Just start typing with plain text." 218x17 @59,64 | color rgb(75, 85, 99); font 12px/16.8px w400
          button[option] 270x45 @11,87 | radius 4px; pad 4px
              div 28x28 @15,95 | bg rgb(255, 255, 255); border Top:1px rgb(206, 212, 218) Right:1px rgb(206, 212, 218) Bottom:1px rgb(206, 212, 218) Left:1px rgb(206, 212, 218); radius 4px
                icon 18x18 @20,100 | color rgb(0, 0, 0)
                p "To-do list" 218x20 @59,91 | color rgb(0, 0, 0); font 14px/20.3px w500
                p "Track tasks with a to-do list." 218x17 @59,111 | color rgb(75, 85, 99); font 12px/16.8px w400
          button[option] 270x45 @11,134 | radius 4px; pad 4px
              div 28x28 @15,143 | bg rgb(255, 255, 255); border Top:1px rgb(206, 212, 218) Right:1px rgb(206, 212, 218) Bottom:1px rgb(206, 212, 218) Left:1px rgb(206, 212, 218); radius 4px
                icon 18x18 @20,148 | color rgb(0, 0, 0)
                p "Heading 1" 218x20 @59,138 | color rgb(0, 0, 0); font 14px/20.3px w500
                p "Big section heading." 218x17 @59,158 | color rgb(75, 85, 99); font 12px/16.8px w400
          button[option] 270x45 @11,181 | radius 4px; pad 4px
              div 28x28 @15,190 | bg rgb(255, 255, 255); border Top:1px rgb(206, 212, 218) Right:1px rgb(206, 212, 218) Bottom:1px rgb(206, 212, 218) Left:1px rgb(206, 212, 218); radius 4px
                icon 18x18 @20,195 | color rgb(0, 0, 0)
                p "Heading 2" 218x20 @59,185 | color rgb(0, 0, 0); font 14px/20.3px w500
                p "Medium section heading." 218x17 @59,205 | color rgb(75, 85, 99); font 12px/16.8px w400
          button[option] 270x45 @11,228 | radius 4px; pad 4px
              div 28x28 @15,237 | bg rgb(255, 255, 255); border Top:1px rgb(206, 212, 218) Right:1px rgb(206, 212, 218) Bottom:1px rgb(206, 212, 218) Left:1px rgb(206, 212, 218); radius 4px
                icon 18x18 @20,242 | color rgb(0, 0, 0)
                p "Heading 3" 218x20 @59,232 | color rgb(0, 0, 0); font 14px/20.3px w500
                p "Small section heading." 218x17 @59,252 | color rgb(75, 85, 99); font 12px/16.8px w400
          button[option] 270x45 @11,275 | radius 4px; pad 4px
              div 28x28 @15,284 | bg rgb(255, 255, 255); border Top:1px rgb(206, 212, 218) Right:1px rgb(206, 212, 218) Bottom:1px rgb(206, 212, 218) Left:1px rgb(206, 212, 218); radius 4px
                icon 18x18 @20,289 | color rgb(0, 0, 0)
                p "Bullet list" 218x20 @59,279 | color rgb(0, 0, 0); font 14px/20.3px w500
                p "Create a simple bullet list." 218x17 @59,300 | color rgb(75, 85, 99); font 12px/16.8px w400
          button[option] 270x45 @11,322 | radius 4px; pad 4px
              div 28x28 @15,331 | bg rgb(255, 255, 255); border Top:1px rgb(206, 212, 218) Right:1px rgb(206, 212, 218) Bottom:1px rgb(206, 212, 218) Left:1px rgb(206, 212, 218); radius 4px
                icon 18x18 @20,336 | color rgb(0, 0, 0)
                p "Numbered list" 218x20 @59,326 | color rgb(0, 0, 0); font 14px/20.3px w500
                p "Create a list with numbering." 218x17 @59,347 | color rgb(75, 85, 99); font 12px/16.8px w400
          button[option] 270x45 @11,369 | radius 4px; pad 4px
```

### Dark: colours

```text
div[listbox] | bg rgb(36, 36, 36); border Top:1px rgb(66, 66, 66) Right:1px rgb(66, 66, 66) Bottom:1px rgb(66, 66, 66) Left:1px rgb(66, 66, 66)
p "basic" | color rgb(130, 130, 130)
button[option] | bg rgba(134, 142, 150, 0.15)
div | bg rgb(46, 46, 46); border Top:1px rgb(66, 66, 66) Right:1px rgb(66, 66, 66) Bottom:1px rgb(66, 66, 66) Left:1px rgb(66, 66, 66)
icon | color rgb(255, 255, 255)
p "Text" | color rgb(201, 201, 201)
```
