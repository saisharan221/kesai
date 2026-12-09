# Formatting toolbar: clean-room spec (Docmost)

Reference: Docmost v0.98.1, commit b1008701d2902a4189f411e274a337f600aee8fe, run locally with fictional data. This
describes what the part does and how it looks, from the running product. No source code, no class
names. Build it from scratch under MIT.

Screenshots (the part cropped from a 1440x900 desktop, with 12px margin around it):
`tools/sites/content/docmost/editor.formatting-toolbar.<state>.<variant>.webp`; the part's box in each is in
`tools/sites/content/docmost/site.json`, with each state's note and the keyboard checks the original
passed or failed.

## Purpose and behaviour

The floating bar over selected text: "Bullet List ˅" (turn into), align with chevron, Bold, Italic,
Underline, Strike, Code, text colour "A" with chevron, Link, Comment. A white 36px bar with a soft shadow.
Bold/Italic/Underline/Strike/Code toggle. The original has no toolbar role, no pressed state and one
unnamed button; the kit is a named role=toolbar ("Text formatting") with roving focus (Arrow Left/Right),
aria-pressed on toggles and a name on every button.

## Content (fictional, keep exactly)

The demo shows the bar over a line "Charge both handheld radios" shown as selected text.

## States to reach

default, hover (pointer over Bold; put data-kesai-target="hover" on the Bold button).

## Keyboard checks the kit must pass

toolbar-role, toggle-state (buttons labelled exactly Bold, Italic, Underline with aria-pressed), buttons-named. axe 0.

## Hooks

Standing part, NO `data-kesai-trigger`. `data-kesai-part="formatting-toolbar"` on the bar, `data-kesai-item` on each button.

## Look

Font: system UI stack (-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif), **antialiased**
smoothing (set it in the demo). Icons: lucide-react equivalents, thin outline style. Theme through scoped
CSS variables, light and `.dark` on <html>. Size the demo canvas to the part: the kit's
`[data-kesai-part]` box must match the root box below (size score at least 0.95, look at least 0.90).

### Light: boxes and styles (px, relative to the part's root)

```text
div 431x36 @0,0 | bg rgb(255, 255, 255); border Top:1px rgb(233, 236, 239) Right:1px rgb(233, 236, 239) Bottom:1px rgb(233, 236, 239) Left:1px rgb(233, 236, 239); radius 8px; pad 3px; shadow rgba(15, 23, 42, 0.08) 0px 4px 16px 0px
      span "Bullet List" 67x28 @12,4 | color rgb(55, 53, 47); font 14px/14px w600
        icon 16x16 @89,10 | color rgb(55, 53, 47)
        icon 16x24 @116,6 | color rgb(55, 53, 47)
        icon 16x16 @142,10 | color rgb(55, 53, 47)
      icon 16x24 @171,6 | color rgb(55, 53, 47)
      icon 16x24 @201,6 | color rgb(55, 53, 47)
      icon 16x24 @231,6 | color rgb(55, 53, 47)
      icon 16x24 @261,6 | color rgb(55, 53, 47)
      icon 16x24 @291,6 | color rgb(55, 53, 47)
        span "A" 14x19 @323,9 | color rgb(55, 53, 47); font 16px/16px w500
          span 14x3 @323,25 | bg rgb(55, 53, 47); radius 1px
        icon 16x16 @347,10 | color rgb(55, 53, 47)
      icon 16x16 @375,10 | color rgb(55, 53, 47)
      icon 16x16 @405,10 | color rgb(55, 53, 47)
```

### Dark: colours

```text
div | bg rgb(46, 46, 46); border Top:1px rgb(66, 66, 66) Right:1px rgb(66, 66, 66) Bottom:1px rgb(66, 66, 66) Left:1px rgb(66, 66, 66)
span "Bullet List" | color rgb(201, 201, 201)
span | bg rgb(201, 201, 201)
```
