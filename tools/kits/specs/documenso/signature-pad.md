# Signature pad: clean-room spec (Documenso "Sign Signature Field" dialog)

Reference: Documenso v2.22.0, commit d32d049165db230820465b4f566061ba8fa27012, the recipient signing
page of a pending document, viewport 1440x900 (phone 390x844). This spec describes what the part
does and how it looks. It contains no source code. The builder implements it from scratch under MIT.

- **[M]** measured in the running app (computed styles and boxes).
- **[S]** read from the captured screenshots (desktop 1.5x, phone 2x).
- **[R]** observed by driving the running app.

Screenshots of every captured state:
`tools/sites/content/documenso/signing.signature-pad.<state>.<variant>.webp` (states default,
hover, focus, filled, selected; variants light, dark, phone) and `signing.<variant>.webp` (the
page around it).

---

## 1. Purpose

A signer presses a Signature field on the document and this dialog collects their signature. Three
ways to sign, as tabs: **Draw** (a freehand pad), **Type** (their name rendered in a handwriting
face) and **Upload** (an image file). A short legal disclosure sits under the pad. **Sign** stays
disabled until there is a signature; **Cancel** and the corner close button dismiss it.

The part is the dialog. The demo supplies a trigger that stands for the field (see section 8).

## 2. Anatomy and layout (desktop) [M][S]

```
┌ dialog 512 wide, padding 24, radius 8, 1px border, gap 16 ──────────┐
│ Sign Signature Field                                             ×   │  title 18/28 600; × 16px, top-right
│ [✍ Draw] [⌨ Type] [☁ Upload]                                        │  tabs 44 tall, 1px rule under the row
│ ─────────                                                            │  active tab: 2px underline
│ ┌ pad 462 x ~202, radius 8, 1px border, pale fill ───────────────┐   │
│ │                                              ● Black ⌄         │   │  colour menu top-right
│ │                                                                 │   │
│ │ ↶                                       Clear Signature         │   │  undo bottom-left (after a stroke)
│ └─────────────────────────────────────────────────────────────────┘   │
│ By proceeding with your electronic signature, you acknowledge …      │  12/16, muted, 4 lines
│ Read the full signature disclosure.                                  │  link in green
│                                                   [Cancel] [Sign]    │  40 tall, right-aligned, gap 8
└──────────────────────────────────────────────────────────────────────┘
```

- **Dialog**: 512px wide, about 501px tall in the default state. Padding 24px, a 16px gap between
  its blocks. Radius 8px, 1px border, a large soft shadow (0 10px 15px -3px and 0 4px 6px -4px,
  both black at 10%). Centred in the viewport. [M]
- **Backdrop**: the page behind is blurred (a backdrop blur of a few px) with almost no tint: it
  stays white in light and dark grey in dark. [S]
- **Title**: "Sign Signature Field", 18px/28px, weight 600. [M]
- **Close**: a 16px × icon at the top-right corner (16px in from the top and right edges of the
  dialog), opacity 0.7, radius 4px; accessible name "Close". [M][R]
- **Tabs row**: full width (462px), 45px tall including a 1px rule along the bottom. Each tab:
  padding 12px 16px, 14px/20px weight 500, a 16px line icon then 8px gap then the label. Widths
  about 91 (Draw), 89 (Type), 104 (Upload). The active tab's text is the main text colour and it
  has a 2px underline in a mid grey (#94a3b8-ish light, #a3a3a3-ish dark) spanning the tab;
  inactive tabs use the muted colour. Icons: a pen signing a line (Draw), a keyboard (Type), a
  cloud with an up arrow (Upload). [M][S]
- **Pad (Draw)**: 462px wide, 202px tall (the drawing surface inside is 460 × 200), radius 8px,
  1px border, pale fill. At its top-right, 12px in: a colour menu button "● Black ⌄" (24px tall,
  radius 6px, 14px text, a 10px filled dot). At its bottom-right, 12px in: "Clear Signature",
  11px text in the muted colour at 60% opacity. After a stroke, a small undo arrow appears at the
  bottom-left, 12px in. The pen colour defaults to black in light and to white in dark (the
  captures show a white stroke on dark). Stroke about 2.5–3px, round caps, smoothed. [M][S]
- **Type tab**: the pad area keeps its size and border; inside, a single text field filled with
  the signer's full name ("Jonah Bramwell"), shown in a handwriting face (Caveat or a similar
  free script font, 72px/72px), padding 0 16px, centred vertically. Editing the field changes the
  signature. [M][S]
- **Upload tab**: the pad area becomes a drop area with an upload prompt; choosing an image file
  makes it the signature. (Not part of the captured states; keep it simple.)
- **Disclosure**: 12px/16px, muted colour, four lines at 512px: "By proceeding with your
  electronic signature, you acknowledge and consent that it will be used to sign the given
  document and holds the same legal validity as a handwritten signature. By completing the
  electronic signing process, you affirm your understanding and acceptance of these conditions."
  Then a second line "Read the full signature disclosure." where "signature disclosure" is an
  underlined link in green (#66c622). [M][S]
- **Footer**: right-aligned, 8px gap. Cancel: 78 × 40, radius 6px, padding 8px 16px, 14px weight
  500, a light grey fill. Sign: 62 × 40, same shape, a light green fill (#a2e771) with dark green
  text (#162c07); at 50% opacity while disabled. [M]

### Phone (390 wide) [S]

The dialog spans the full width and sits at the top of the screen with only its bottom corners
rounded (radius 12px). The title is centred. The footer stacks: Sign full width on top, then
Cancel full width under it, each 40px tall with 8px between them.

## 3. Content model (neutral naming)

- `open`, `onOpenChange` (controlled), or uncontrolled with a trigger.
- `fullName`: prefill for the Type tab (default "Jonah Bramwell").
- `onSign(signature)`: called with `{ kind: "draw" | "type" | "upload", value: string }` where
  value is a data URL for draw/upload or the typed text.
- `title` (default "Sign Signature Field"), `colours` (default Black, Red, Blue, Green), and the
  disclosure text and link `href` as props with the defaults above.

## 4. States (what the captures show)

| State    | Variants           | What                                                                                      |
| -------- | ------------------ | ----------------------------------------------------------------------------------------- |
| default  | light, dark, phone | Just opened: Draw tab, empty pad, Sign disabled                                           |
| hover    | light, dark        | Pointer over the Type tab: its text darkens to the main colour                            |
| focus    | light, dark        | Keyboard focus on the Type tab: a 2px green ring (#a2e771) around the tab, square corners |
| filled   | light, dark, phone | A pointer stroke across the pad: undo arrow appears, Sign enabled                         |
| selected | light, dark        | Type tab chosen: the name in the script face fills the pad                                |

## 5. Keyboard and accessibility

Each check below is run by the verify suite on the kit. Documenso fails three of them; the kit
must pass all of them.

| id                         | Must hold                                                                                                  | Documenso                                |
| -------------------------- | ---------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| `field-keyboard-reachable` | Tab from the page start reaches the trigger (the field stand-in), and Enter on it opens the dialog         | fails (the field is painted on a canvas) |
| `open-moves-focus`         | Opening moves focus inside the dialog                                                                      | passes                                   |
| `dialog-named`             | The dialog has an accessible name (its title)                                                              | passes                                   |
| `focus-trapped`            | Tab and Shift+Tab stay inside the dialog                                                                   | passes                                   |
| `escape-closes`            | Escape closes it                                                                                           | passes                                   |
| `escape-restores-focus`    | After Escape, focus is back on the trigger                                                                 | fails (focus drops to the page body)     |
| `focus-visible`            | Every Tab stop inside shows an outline or box-shadow ring                                                  | passes                                   |
| `sig-tabs-exposed`         | Draw, Type and Upload are `role="tab"` inside one `role="tablist"`, the current one `aria-selected="true"` | passes                                   |
| `sig-tab-arrows`           | With focus on the Draw tab, Arrow Right moves focus to Type (and Arrow Left back; roving tabindex is fine) | fails (arrows do nothing)                |
| `sig-type-with-keyboard`   | Enter (or Space) on the focused Type tab shows a text field holding the signer's name                      | passes                                   |
| `sig-sign-needs-signature` | Sign is `disabled` until a stroke is drawn, then enabled                                                   | passes                                   |

Also, with no axe violations in light or dark: the close button needs an accessible name
("Close"), and "Clear Signature" needs at least 4.5:1 contrast (Documenso's is at 60% opacity and
fails `color-contrast`; darken it as little as needed and note it as a deviation). The pad
surface should have an accessible name ("Signature pad") and a role that fits (for example
`img` with that label, or a labelled group around the canvas).

Escape closes the colour menu first if it is open, then the dialog.

## 6. Measured values

### Light [M]

| Token              | Value                                              |
| ------------------ | -------------------------------------------------- |
| dialog             | #ffffff, 1px #e2e8f0, radius 8, padding 24, gap 16 |
| text               | #0f172a                                            |
| muted text         | #64748b                                            |
| tab active / muted | #0f172a / #64748b                                  |
| tab rule           | 1px #e2e8f0                                        |
| pad                | fill #f8fafc, 1px #e2e8f0, radius 8                |
| clear              | #64748b at 60% (darken for contrast)               |
| link               | #66c622                                            |
| cancel             | #f1f5f9 fill, #0f172a text                         |
| sign               | #a2e771 fill, #162c07 text, 0.5 opacity disabled   |
| focus ring         | 2px #a2e771                                        |
| page behind        | #ffffff, blurred                                   |

### Dark [M][S]

| Token              | Value                                            |
| ------------------ | ------------------------------------------------ |
| dialog             | #262626, 1px #474747                             |
| text               | #f7f7f7                                          |
| muted text         | #d9d9d9                                          |
| tab active / muted | #f7f7f7 / #d9d9d9                                |
| tab rule           | 1px #474747                                      |
| pad                | fill #2b2b2b, 1px #474747, radius 8              |
| clear              | #d9d9d9 at 60%                                   |
| link               | #66c622                                          |
| cancel             | #3c3c3c fill, #a2e771 text                       |
| sign               | #a2e771 fill, #162c07 text, 0.5 opacity disabled |
| pen                | white                                            |
| page behind        | #262626, blurred                                 |

Font: Inter (system sans fallback); the typed signature uses Caveat (load it from Google Fonts
or fall back to a cursive family). Motion: the dialog fades and zooms in from 95% over 150ms;
tab and button colours transition over 150ms.

## 7. Test hooks (required)

| Hook                              | On                                                       |
| --------------------------------- | -------------------------------------------------------- |
| `data-kesai-trigger`              | the field stand-in button that opens the dialog          |
| `data-kesai-part="signature-pad"` | the dialog panel (role=dialog), only rendered while open |
| `data-kesai-pad`                  | the drawing surface (the canvas)                         |
| `data-kesai-confirm`              | the Sign button                                          |
| `data-kesai-target`               | state targets: the Type tab gets `hover focus selected`  |

Fire `kesai:run` (a bubbling CustomEvent on `document`, `detail: { value }`) when Sign is pressed,
with the signature kind as `value`.

## 8. Demo

Reproduce enough of the signing page around the trigger: a white page (dark: #262626-ish) with a
document card showing a few lines of a made-up agreement and, near its foot, a 224 × 68 box with
a 2px green (#a2e771) border and the word "Signature" in a script face: that box is the trigger
(a real `<button>`, accessible name "Signature field, Jonah Bramwell"). The dialog opens over it
on click or Enter. Keep the rest minimal; the visual check crops to the dialog.

Use only fictional text: the signer is "Jonah Bramwell", the document "Photography licence –
Spring catalogue".

## 9. Open questions

- The exact blur radius of the backdrop is read from the screenshots.
- The underline colour of the active tab is read from the screenshots.

## 10. Revision 1 (after the first verify run)

The first build passes every keyboard check. The visual comparison found these differences from
the captures. Each is a measured value or read from the screenshots; apply them and nothing else.

1. **Title tracking**: the title has letter-spacing −0.45px (−0.025em at 18px). The kit has
   −0.18px, so its title runs about 4% wider. [M]
2. **Font features**: all text in the dialog uses `font-feature-settings: "calt", "rlig"`. [M]
3. **Pen stroke**: the captured stroke is about 3.5–4 CSS px thick with rounded ends and joins,
   and reads as smooth curves (no visible corners at the turns of a zig-zag). The kit's stroke
   renders about 1.5 CSS px thick at a device pixel ratio of 1.5 with visible corners: check that
   the canvas backing store is scaled by `devicePixelRatio` and the line width is in CSS px. [S]
4. **Colour menu trigger**: 68 × 24, padding 2px, radius 6px, 14px weight 400 in the main text
   colour; the dot is about 12px across. [M][S]
5. **Clear Signature**: 11px on a 16.5px line. [M]

Known gap, not to be copied: Documenso's ink lands about 11% short of the pointer towards the
pad's top-left at a device pixel ratio of 1.5 (its stroke is not drawn under the pen). The kit
draws under the pointer; keep that.
