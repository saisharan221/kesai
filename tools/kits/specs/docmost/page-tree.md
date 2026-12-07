# Page tree: clean-room spec (Docmost)

Reference: Docmost v0.98.1, commit b1008701d2902a4189f411e274a337f600aee8fe, run locally with fictional data. This
describes what the part does and how it looks, from the running product. No source code, no class
names. Build it from scratch under MIT.

Screenshots (the part cropped from a 1440x900 desktop, with 8px margin around it):
`tools/sites/content/docmost/navigation.page-tree.<state>.<variant>.webp`; the part's box in each is in
`tools/sites/content/docmost/site.json`, with each state's note and the keyboard checks the original
passed or failed.

## Purpose and behaviour

The nested list of a space's pages in the sidebar. Each 32px row: a chevron (pages with children) or a
small dot (leaves), an emoji, the title. Children are indented by 16px. The current page's row has a grey
fill and shows two buttons at the right (a vertical "..." menu and "+"); hovering any row does the same.
Arrow Down/Up move focus between visible rows, Arrow Right expands (or moves into) a folder, Arrow Left
collapses (or moves to the parent), Enter opens the page. One Tab stop for the rows (roving tabindex).

## Content (fictional, keep exactly)

Harbour handbook ⚓ (open): Opening checklist 🌅 (current), Closing checklist 🌙, Radio procedure 📻
(open): Distress calls 🆘. Then Maintenance log 🛠️ (closed, has Crane inspection 🪝), Season calendar 📅,
Duty notes 📝, Supplier notes 📰 (🧾).

## States to reach

default (as above), hover (pointer over the 4th row, Radio procedure).

## Keyboard checks the kit must pass

tree-arrows (focus the first `data-kesai-item`, Arrow Down moves focus), tree-expands (focus the first item with aria-expanded="false", Arrow Right sets it true), focus-visible. Items are role=treeitem inside a named role=tree; axe 0.

## Hooks

Standing part, NO `data-kesai-trigger`. `data-kesai-part="page-tree"` on the tree, `data-kesai-item` on
each treeitem (the focusable element). Row buttons are tabindex -1.

## Look

Font: system UI stack (-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif), **antialiased**
smoothing (set it in the demo). Icons: lucide-react equivalents, thin outline style. Theme through scoped
CSS variables, light and `.dark` on <html>. Size the demo canvas to the part: the kit's
`[data-kesai-part]` box must match the root box below (size score at least 0.95, look at least 0.90).

### Light: boxes and styles (px, relative to the part's root)

```text
ul[tree] 280x288 @0,0
  li[none] 280x30 @0,0
        a[treeitem] 280x30 @0,0 | radius 4px; pad 0px 0px 2px
              icon 18x18 @1,5 | color rgb(105, 105, 105)
              span "⚓" 26x26 @21,1 | color rgb(134, 142, 150); font 16px/16px w400
          span "Harbour handbook" 168x22 @52,3 | color rgb(73, 80, 87); font 14px/21.7px w500
                icon 20x20 @228,4 | color rgb(105, 105, 105)
                icon 20x20 @256,4 | color rgb(105, 105, 105)
  li[none] 280x30 @0,32
      div 264x30 @16,32 | bg rgb(222, 226, 230); radius 4px
        a[treeitem] 264x30 @16,32 | radius 4px; pad 0px 0px 2px
            icon 8x8 @22,42 | color rgb(105, 105, 105)
              span "🌅" 26x26 @37,33 | color rgb(134, 142, 150); font 16px/16px w400
          span "Opening checklist" 152x22 @68,35 | color rgb(73, 80, 87); font 14px/21.7px w500
                icon 20x20 @228,36 | color rgb(105, 105, 105)
                icon 20x20 @256,36 | color rgb(105, 105, 105)
  li[none] 280x30 @0,64
        a[treeitem] 264x30 @16,64 | radius 4px; pad 0px 0px 2px
            icon 8x8 @22,74 | color rgb(105, 105, 105)
              span "🌙" 26x26 @37,65 | color rgb(134, 142, 150); font 16px/16px w400
          span "Closing checklist" 152x22 @68,67 | color rgb(73, 80, 87); font 14px/21.7px w500
                icon 20x20 @228,68 | color rgb(105, 105, 105)
                icon 20x20 @256,68 | color rgb(105, 105, 105)
  li[none] 280x30 @0,96
        a[treeitem] 264x30 @16,96 | radius 4px; pad 0px 0px 2px
              icon 18x18 @17,101 | color rgb(105, 105, 105)
              span "📻" 26x26 @37,97 | color rgb(134, 142, 150); font 16px/16px w400
          span "Radio procedure" 152x22 @68,99 | color rgb(73, 80, 87); font 14px/21.7px w500
                icon 20x20 @228,100 | color rgb(105, 105, 105)
                icon 20x20 @256,100 | color rgb(105, 105, 105)
  li[none] 280x30 @0,128
        a[treeitem] 248x30 @32,128 | radius 4px; pad 0px 0px 2px
            icon 8x8 @38,138 | color rgb(105, 105, 105)
              span "🆘" 26x26 @53,129 | color rgb(134, 142, 150); font 16px/16px w400
          span "Distress calls" 136x22 @84,131 | color rgb(73, 80, 87); font 14px/21.7px w500
                icon 20x20 @228,132 | color rgb(105, 105, 105)
                icon 20x20 @256,132 | color rgb(105, 105, 105)
  li[none] 280x30 @0,160
        a[treeitem] 280x30 @0,160 | radius 4px; pad 0px 0px 2px
              icon 18x18 @1,165 | color rgb(105, 105, 105)
              span "🛠️" 26x26 @21,161 | color rgb(134, 142, 150); font 16px/16px w400
          span "Maintenance log" 168x22 @52,163 | color rgb(73, 80, 87); font 14px/21.7px w500
                icon 20x20 @228,164 | color rgb(105, 105, 105)
                icon 20x20 @256,164 | color rgb(105, 105, 105)
  li[none] 280x30 @0,192
        a[treeitem] 280x30 @0,192 | radius 4px; pad 0px 0px 2px
            icon 8x8 @6,202 | color rgb(105, 105, 105)
              span "📅" 26x26 @21,193 | color rgb(134, 142, 150); font 16px/16px w400
          span "Season calendar" 168x22 @52,195 | color rgb(73, 80, 87); font 14px/21.7px w500
                icon 20x20 @228,196 | color rgb(105, 105, 105)
                icon 20x20 @256,196 | color rgb(105, 105, 105)
  li[none] 280x30 @0,224
        a[treeitem] 280x30 @0,224 | radius 4px; pad 0px 0px 2px
            icon 8x8 @6,234 | color rgb(105, 105, 105)
              span "📝" 26x26 @21,225 | color rgb(134, 142, 150); font 16px/16px w400
          span "Duty notes" 168x22 @52,227 | color rgb(73, 80, 87); font 14px/21.7px w500
                icon 20x20 @228,228 | color rgb(105, 105, 105)
                icon 20x20 @256,228 | color rgb(105, 105, 105)
  li[none] 280x30 @0,256
        a[treeitem] 280x30 @0,256 | radius 4px; pad 0px 0px 2px
            icon 8x8 @6,266 | color rgb(105, 105, 105)
              span "🧾" 26x26 @21,257 | color rgb(134, 142, 150); font 16px/16px w400
          span "Supplier notes" 168x22 @52,259 | color rgb(73, 80, 87); font 14px/21.7px w500
                icon 20x20 @228,260 | color rgb(105, 105, 105)
                icon 20x20 @256,260 | color rgb(105, 105, 105)
```

### Dark: colours

```text
icon | color rgb(206, 212, 218)
span "Harbour handbook" | color rgb(201, 201, 201)
div | bg rgb(46, 46, 46)
```
