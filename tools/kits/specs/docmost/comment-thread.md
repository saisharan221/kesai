# Comment thread: clean-room spec (Docmost)

Reference: Docmost v0.98.1, commit b1008701d2902a4189f411e274a337f600aee8fe, run locally with fictional data. This
describes what the part does and how it looks, from the running product. No source code, no class
names. Build it from scratch under MIT.

Screenshots (the part cropped from a 1440x900 desktop, with 8px margin around it):
`tools/sites/content/docmost/editor.comment-thread.<state>.<variant>.webp`; the part's box in each is in
`tools/sites/content/docmost/site.json`, with each state's note and the keyboard checks the original
passed or failed.

## Purpose and behaviour

A page comment card: three messages (30px initials avatar, name, "16 minutes ago", text) and a reply
field "Reply..." under a divider. Typing in the field and pressing Ctrl/⌘+Enter (or the send button that
appears) adds the reply to the thread. The original's field shows no focus mark and one icon button has
no name; the kit shows a focus ring and names every button.

## Content (fictional, keep exactly)

Mara Quillon: "Should the radio check move before the pontoon walk?"; Teodor Vask: "Yes, the office is
staffed from seven."; Wren Hallowell: "I will update the order after Friday." Replies are from Mara.

## States to reach

default, focus (the reply field clicked; data-kesai-target="focus" on the field).

## Keyboard checks the kit must pass

reply-posts (click `data-kesai-input`, type, Ctrl/⌘+Enter: the text appears in the card outside the field and the field empties), buttons-named, focus-visible. axe 0.

## Hooks

Standing part, NO `data-kesai-trigger`. `data-kesai-part="comment-thread"` on the card, `data-kesai-input` on the reply field.

## Look

Font: system UI stack (-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif), **antialiased**
smoothing (set it in the demo). Icons: lucide-react equivalents, thin outline style. Theme through scoped
CSS variables, light and `.dark` on <html>. Size the demo canvas to the part: the kit's
`[data-kesai-part]` box must match the root box below (size score at least 0.95, look at least 0.90).

### Light: boxes and styles (px, relative to the part's root)

```text
div 286x410 @0,0 | bg rgb(255, 255, 255); border Top:1px rgb(222, 226, 230) Right:1px rgb(222, 226, 230) Bottom:1px rgb(222, 226, 230) Left:1px rgb(222, 226, 230); radius 8px; pad 12px; shadow rgba(0, 0, 0, 0.05) 0px 1px 3px 0px, rgba(0, 0, 0, 0.05) 0px 10px 15px -5px, rgba(0, 0, 0, 0.04) 0px 7px 7px -5px
          span "MQ" 26x26 @13,24 | bg rgba(76, 110, 245, 0.1); color rgb(54, 79, 199); font 10.4px/16.12px w700; radius 1000px
            p "Mara Quillon" 83x20 @55,18 | color rgb(0, 0, 0); font 14px/20.3px w500
            p "28 minutes ago" 89x17 @55,44 | color rgb(75, 85, 99); font 12px/16.8px w500
            div[textbox] 260x53 @13,71 | bg rgb(255, 255, 255); radius 4px; pad 0px 6px
              p "Should the radio check move before the pontoon wal" 248x53 @19,71 | color rgb(33, 37, 41); font 16px/26.4px w400
              span "TV" 26x26 @13,146 | bg rgba(11, 96, 216, 0.1); color rgb(0, 74, 172); font 10.4px/16.12px w700; radius 1000px
                p "Teodor Vask" 81x20 @55,141 | color rgb(0, 0, 0); font 14px/20.3px w500
                p "28 minutes ago" 89x17 @55,166 | color rgb(75, 85, 99); font 12px/16.8px w500
                div[textbox] 260x53 @13,193 | bg rgb(255, 255, 255); radius 4px; pad 0px 6px
                p "Yes, the office is staffed from seven." 248x53 @19,193 | color rgb(33, 37, 41); font 16px/26.4px w400
              span "WH" 26x26 @13,269 | bg rgba(11, 96, 216, 0.1); color rgb(0, 74, 172); font 10.4px/16.12px w700; radius 1000px
                p "Wren Hallowell" 98x20 @55,263 | color rgb(0, 0, 0); font 14px/20.3px w500
                p "28 minutes ago" 89x17 @55,289 | color rgb(75, 85, 99); font 12px/16.8px w500
                div[textbox] 260x26 @13,315 | bg rgb(255, 255, 255); radius 4px; pad 0px 6px
                p "I will update the order after Friday." 248x26 @19,315 | color rgb(33, 37, 41); font 16px/26.4px w400
  div[separator] 260x1 @13,358 | border Top:1px rgb(222, 226, 230)
        div[textbox] 260x26 @13,369 | bg rgb(255, 255, 255); radius 4px; pad 0px 6px
```

### Dark: colours

```text
div | bg rgb(36, 36, 36); border Top:1px rgb(66, 66, 66) Right:1px rgb(66, 66, 66) Bottom:1px rgb(66, 66, 66) Left:1px rgb(66, 66, 66)
span "MQ" | bg rgba(76, 110, 245, 0.15); color rgb(54, 79, 199)
p "Mara Quillon" | color rgb(201, 201, 201)
p "28 minutes ago" | color rgb(130, 130, 130)
div[textbox] | bg rgb(36, 36, 36)
p "Should the radio check move before the pontoon wal" | color rgb(222, 226, 230)
span "TV" | bg rgba(11, 96, 216, 0.15); color rgb(0, 74, 172)
div[separator] | border Top:1px rgb(66, 66, 66)
```
