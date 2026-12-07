# Embed options: clean-room spec (Cal.com "How do you want to add Cal.com to your site?" dialog)

Reference: Cal.com v6.2.0, commit 1c193cca8682b33b9866c792186033f7ef886682, Event types → Intro
call's "…" menu → Embed, viewport 1440x900. This spec describes what the part does and how it
looks. It contains no source code. The builder implements it from scratch under MIT.

- **[M]** measured in the running app (computed styles and boxes).
- **[S]** read from the captured screenshots (1.5x).
- **[R]** observed by driving the running app.

Screenshots of every captured state:
`tools/sites/content/calcom/event-types.embed-dialog.<state>.<variant>.webp`. Where this spec and a
screenshot disagree on a colour or a gap, the screenshot wins.

---

## 1. Purpose

The first step of embedding a booking page: a wide dialog with four cards, one per way to embed
(inline, a floating button, a pop-up on click, email). Each card is one button; choosing it moves
on to that embed's code (out of scope: the kit dispatches the choice). The part (what the visual
check crops) is the dialog box, 1120x469, at x 160, y 216 at 1440x900.

## 2. Anatomy and layout [M][S]

```
┌ 1120 x 469, radius 10, padding 40 ───────────────────────────────────────────────────────┐
│ How do you want to add Cal.com to your site?                                              │  24px w600, display face
│ Choose one of the following ways to put Cal.com on your site.                             │  14/20 #6b7280
│ ┌ card 248 x 329 ┐  ┌ card ──────────┐  ┌ card ──────────┐  ┌ card ──────────┐            │  16px gaps
│ │ ┌ art 198x171 ┐│  │ ┌ art ───────┐ │  │ ┌ art ───────┐ │  │ ┌ art ───────┐ │            │
│ │ │ line diagram ││  │ │            │ │  │ │            │ │  │ │            │ │            │
│ │ └─────────────┘│  │ └────────────┘ │  │ └────────────┘ │  │ └────────────┘ │            │
│ │ Inline embed   │  │ Floating pop-up│  │ Pop up via     │  │ Email embed    │            │  16px w600
│ │ Loads your …   │  │ button         │  │ element click  │  │ Select a few … │            │  14px muted
│ └────────────────┘  └────────────────┘  └────────────────┘  └────────────────┘            │
└───────────────────────────────────────────────────────────────────────────────────────────┘
```

- **Overlay**: the page dimmed (about #262626 at 70%; dark 80%), as in the screenshots. [S]
- **Dialog**: 1120px wide (fits 1440 with 160px each side), white (dark #0f0f0f), radius 10px,
  padding 40px, shadow `0 20px 25px -5px rgba(0,0,0,.1), 0 8px 10px -6px rgba(0,0,0,.1)`. [M]
- **Title**: "How do you want to add Cal.com to your site?", 24px/24px weight 600, #070a0d (dark
  #fafafa), in a heavy display face set tight (a bold geometric sans). Subtitle "Choose one of the
  following ways to put Cal.com on your site." 14px/20px #6b7280 (dark #a3a3a3), about 8px under
  it. Cards start about 12px under the subtitle. [M][S]
- **Cards**: four in a row, 248x329 each, 16px apart, left-aligned in the 1040px content width
  (the row is about 1040 wide). Fill #f6f7f9 (dark #171717), 1px transparent border, radius 8px,
  padding 24px. [M][S]
  - **Art**: 198x171, white (dark #0f0f0f), 1px border at 12% of the text colour, radius 8px: a
    simple greyscale line diagram of a page with the booker placed in it: (1) a page with a booker
    box inline at the left (a dot calendar grid); (2) a page of grey blocks with a small dark pill
    button at the bottom right; (3) a page with a wide modal (details at left, dot calendar at
    right); (4) an email with rows of small time pills. Draw them in SVG or CSS boxes; exact
    reproduction is not needed, the grey blocks and dark accents in the same places are. [S]
  - Name under the art (about 24px down): 16px weight 600 #070a0d (dark #fafafa). Sentence under
    it (about 8px down): 14px/20px #6b7280 (dark #a3a3a3), wrapping in the card width. [S]
  - Texts: "Inline embed" / "Loads your event type directly inline with your other website
    content."; "Floating pop-up button" / "Puts a floating button on your site that triggers a
    modal with your event type."; "Pop up via element click" / "Open your calendar as a dialog when
    someone clicks an element."; "Email embed" / "Select a few available times and embed them in
    your email". [S]
- **Hover** on a card: the fill darkens one step (about #eeeff1; dark: read from `hover.dark`). [S]
- **Focus** (keyboard) on a card: the capture shows no visible change. The kit adds a 2px ring
  (3:1) around the focused card. [S][R]

## 3. Content model (neutral naming)

- `open`, `onOpenChange(open)`; uncontrolled default closed.
- `options`: `{ value, title, description, art }[]`; default the four above ("inline",
  "floating-popup", "element-click", "email").
- `onSelect(value)`; the kit also dispatches `kesai:run` (detail `{ value }`) on `document` when a
  card is chosen (click, Enter or Space).
- `title`, `description`: the heading and subtitle.

## 4. States (what the captures show)

| State   | Variants    | What                                                      |
| ------- | ----------- | --------------------------------------------------------- |
| default | light, dark | Just opened: the four cards                                |
| hover   | light, dark | Pointer over the second card: a darker card               |
| focus   | light, dark | Tab once from the first card: focus on the second         |

## 5. Keyboard and accessibility

In Cal.com the dialog is reached from the event type's "…" menu, and its Embed row ignores Enter:
the highlight lands on it, Enter closes the menu and no dialog opens, so only a pointer can reach
the dialog. Once open, it traps Tab and closes on Escape, but it has no accessible name (axe
`aria-dialog-name`), after Escape focus falls to the page body, and the focused card shows no
visible ring. The kit:

- Opens from its trigger by click, Enter or Space. If the demo reaches it from a menu, the menu
  item must open it with Enter too.
- `role="dialog"`, `aria-modal="true"`, named by the title (`aria-labelledby`) and described by the
  subtitle.
- Opening moves focus to the first card. Tab / Shift+Tab move between the cards and stay inside.
  Escape closes and focus returns to the trigger.
- Each card is a `<button>` whose name is its title (the sentence as its description).
- A visible focus ring (2px, 3:1) on the focused card.
- No axe violations, light or dark.

## 6. Measured values

| Token          | Light                 | Dark                  |
| -------------- | --------------------- | --------------------- |
| dialog         | #ffffff, r 10         | #0f0f0f               |
| title, name    | #070a0d               | #fafafa               |
| subtitle, text | #6b7280               | #a3a3a3               |
| card           | #f6f7f9, r 8          | #171717               |
| card hover     | about #eeeff1         | from `hover.dark`     |
| art            | #ffffff, 1px 12% ink  | #0f0f0f, 1px 12% ink  |

Font: Inter (system sans fallback); title in a display face.

## 7. Test hooks (required)

| Hook                             | On                                                 |
| -------------------------------- | -------------------------------------------------- |
| `data-kesai-trigger`             | the demo's "Embed" button                          |
| `data-kesai-part="embed-dialog"` | the dialog (role=dialog), rendered only while open |
| `data-kesai-target`              | state targets (below)                              |

State targets (set by the demo through a prop): the second card gets `hover` and `focus`.

Checks (the suite's dialog checks): open-moves-focus, dialog-named, focus-trapped, escape-closes,
escape-restores-focus, focus-visible, plus the axe rule aria-dialog-name. The recorded
menu-enter-opens has no automated suite check; the kit's trigger must still open by Enter.

## 8. Demo

The Event types list behind the overlay: a heading "Event types" and two event rows ("Intro call",
"Design review") each with a toggle and a small button group, and an "Embed" button (the trigger)
in the first row's group. The dialog starts closed; the verify run opens it from Embed.
