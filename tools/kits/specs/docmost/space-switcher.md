# Space switcher: clean-room spec (Docmost)

Reference: Docmost v0.98.1, commit b1008701d2902a4189f411e274a337f600aee8fe, run locally with fictional data. This
describes what the part does and how it looks, from the running product. No source code, no class
names. Build it from scratch under MIT.

Screenshots (the part cropped from a 1440x900 desktop, with 40px margin around it):
`tools/sites/content/docmost/navigation.space-switcher.<state>.<variant>.webp`; the part's box in each is in
`tools/sites/content/docmost/site.json`, with each state's note and the keyboard checks the original
passed or failed.

## Purpose and behaviour

A popover from the sidebar's space button: a "Search for spaces" field with an up/down chevron, and a
list of the other spaces (20px round initials avatar, name). Typing filters; arrows highlight; Enter picks;
Escape closes back to the button.

## Content (fictional, keep exactly)

Committee (CO, teal), General (GE, red), Members (ME, teal). Current space button: "Operations" (OP, blue).

## States to reach

default (button pressed), hover (pointer over the second space).

## Keyboard checks the kit must pass

open-focuses-input, arrow-down-moves, escape-closes, escape-restores-focus. axe 0.

## Hooks

The space button has `data-kesai-trigger`. The part is the LIST box only (300px wide, below the search
field): `data-kesai-part="space-switcher"` on it, `data-kesai-input` on the field (just above), `data-kesai-item`
on each option.

## Look

Font: system UI stack (-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif), **antialiased**
smoothing (set it in the demo). Icons: lucide-react equivalents, thin outline style. Theme through scoped
CSS variables, light and `.dark` on <html>. Size the demo canvas to the part: the kit's
`[data-kesai-part]` box must match the root box below (size score at least 0.95, look at least 0.90).

### Light: boxes and styles (px, relative to the part's root)

```text
div[presentation] 300x99 @0,0 | bg rgb(255, 255, 255); border Top:1px rgb(233, 236, 239) Right:1px rgb(233, 236, 239) Bottom:1px rgb(233, 236, 239) Left:1px rgb(233, 236, 239); radius 4px; shadow rgba(0, 0, 0, 0.05) 0px 1px 3px 0px, rgba(0, 0, 0, 0.05) 0px 20px 25px -5px, rgba(0, 0, 0, 0.04) 0px 10px 10px -5px
  div[listbox] 298x97 @1,1
              div[option] 298x32 @1,1 | radius 4px; pad 6px 10px
                span "CO" 20x20 @11,7 | bg rgb(11, 114, 133); color rgb(255, 255, 255); font 8px/12.4px w700; radius 1000px
                p "Committee" 71x20 @43,7 | color rgb(0, 0, 0); font 14px/20.3px w400
              div[option] 298x32 @1,33 | radius 4px; pad 6px 10px
                span "GE" 20x20 @11,39 | bg rgb(168, 32, 34); color rgb(255, 255, 255); font 8px/12.4px w700; radius 1000px
                p "General" 50x20 @43,39 | color rgb(0, 0, 0); font 14px/20.3px w400
              div[option] 298x32 @1,66 | radius 4px; pad 6px 10px
                span "ME" 20x20 @11,72 | bg rgb(11, 114, 133); color rgb(255, 255, 255); font 8px/12.4px w700; radius 1000px
                p "Members" 60x20 @43,72 | color rgb(0, 0, 0); font 14px/20.3px w400
```

### Dark: colours

```text
div[presentation] | bg rgb(46, 46, 46); border Top:1px rgb(66, 66, 66) Right:1px rgb(66, 66, 66) Bottom:1px rgb(66, 66, 66) Left:1px rgb(66, 66, 66)
span "CO" | bg rgb(11, 114, 133); color rgb(255, 255, 255)
p "Committee" | color rgb(201, 201, 201)
span "GE" | bg rgb(168, 32, 34); color rgb(255, 255, 255)
```
