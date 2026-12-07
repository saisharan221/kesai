# New event type: clean-room spec (Cal.com "Add a new event type" dialog)

Reference: Cal.com v6.2.0, commit 1c193cca8682b33b9866c792186033f7ef886682, Event types → New,
viewport 1440x900 (phone: 390x844). This spec describes what the part does and how it looks. It
contains no source code. The builder implements it from scratch under MIT.

- **[M]** measured in the running app (computed styles and boxes).
- **[S]** read from the captured screenshots (1.5x desktop, 2x phone).
- **[R]** observed by driving the running app.

Screenshots of every captured state:
`tools/sites/content/calcom/event-types.new-event-type.<state>.<variant>.webp`. Where this spec and
a screenshot disagree on a colour or a gap, the screenshot wins.

---

## 1. Purpose

A modal form to create an event type: Title, URL slug (which follows the title as you type),
Description, Duration, with Close and Continue in a footer. The part (what the visual check crops)
is the dialog box, 560x614 at desktop, centred (x 440, y 143 at 1440x900); on phone 370x634 at
(10, 105).

## 2. Anatomy and layout [M][S]

```
┌ 560 x 614, radius 16, padding 32 32 0 ───────────────────────┐
│ Add a new event type                                          │  title 20/28, display face
│ Set up event types to offer different types of meetings.      │  subtitle 14/20 #6b7280
│                                                                │
│ Title                                                          │  label 14 w500
│ [                                                         ]    │  input 496x32
│ URL: http://localhost:3050                                     │
│ [ /mara/portfolio-review                                  ]    │  grey prefix /mara/
│ Description                                                    │
│ ┌ B   I ──────────────────────────────────────────────────┐   │  toolbar 40px
│ │ A quick video meeting.                                   │   │  placeholder, resize grip
│ └──────────────────────────────────────────────────────────┘   │
│ Duration                                                       │
│ [ 15                                              minutes ]    │  suffix
│                                                                │
├────────────────────────────────────────────────────────────────┤  1px rule
│                                         Close   [ Continue ]   │  footer 64px, padding 16 32
└────────────────────────────────────────────────────────────────┘
```

- **Overlay**: the page dimmed (about #262626 at 70%; dark 80%), as in the screenshots. [S]
- **Dialog**: 560x614, white (dark #0f0f0f), radius 16px, padding 32px 32px 0, shadow
  `0 20px 25px -5px rgba(0,0,0,.1), 0 8px 10px -6px rgba(0,0,0,.1)`. [M]
- **Title**: "Add a new event type", 20px/28px, colour #070a0d (dark #fafafa), in a heavy display
  face (a bold geometric sans; letters set tight). Subtitle under it, 14px/20px #6b7280 (dark
  #a3a3a3), about 8px down. [M][S]
- **Fields**, 496px wide, stacked with about 24px between a field and the next label:
  - Label 14px/14px weight 500 #070a0d (dark #fafafa), 8px above its control. [M]
  - Input 32px tall, padding 8px 12px, radius 10px, 1px #d1d5db (dark #4d4d4d), white (dark
    #0f0f0f), text 14px weight 500 #3c3e44 (dark #d4d4d4), a faint shadow
    `0 2px 3px rgba(0,0,0,.03)`. [M]
  - The URL label reads "URL: http://localhost:3050"; its input has the prefix "/mara/" in
    #9ca3b0 (dark #a3a3a3) right before the slug. [M][S]
  - Description: a box with a 40px toolbar (Bold and Italic icon buttons, 4px gap) above a text
    area about 70px tall with the placeholder "A quick video meeting." in grey, and a resize grip
    at the bottom right; same border and radius as the inputs. [M][S]
  - Duration: "15" with a "minutes" suffix in grey at the right. [S]
- **Footer**: full width under a 1px rule (#e5e7eb; dark #262626), fill about #f9fafb (dark
  #171717; read it from the screenshot), 64px tall, padding 16px 32px, buttons at the right with
  8px gap; the dialog's bottom corners stay rounded. [M][S]
  - Close: ghost button 60x32, padding 8px 10px, radius 10px, text 14px weight 500 #6b7280 (dark
    #a3a3a3). [M]
  - Continue: 82x32, #292929 fill and border, text #fff, radius 10px, a soft raised shadow (dark:
    #fafafa fill, text #000). [M]
  - Hover on Continue: a slightly lighter fill; read it from `hover.*`. [S]
- **Focus on a field** (`focus.*`): the border darkens and a soft ring appears; match the capture,
  and make sure the ring is visible (3:1). [S]

## 3. Content model (neutral naming)

- `open`, `onOpenChange(open)`; uncontrolled default closed.
- `ownerSlug` (default "mara") and `origin` (default "http://localhost:3050") for the URL row.
- `defaultDuration` (default 15).
- `onSubmit({ title, slug, description, duration })`; the kit also dispatches `kesai:run` (detail
  the same object) on `document` when Continue is pressed.
- Typing in Title fills the slug with the title lower-cased and hyphenated ("Portfolio review" →
  "portfolio-review") until the slug is edited by hand.

## 4. States (what the captures show)

| State   | Variants           | What                                                |
| ------- | ------------------ | --------------------------------------------------- |
| default | light, dark, phone | Just opened: the empty form, 15 minutes prefilled   |
| focus   | light, dark        | Tab from Title into the URL field: its ring         |
| filled  | light, dark, phone | "Portfolio review" typed in Title; the slug follows |
| hover   | light, dark        | Pointer over Continue                               |

## 5. Keyboard and accessibility

Cal.com's dialog traps Tab and closes on Escape, but it gets the rest wrong: opening leaves focus on
the page (nothing in the dialog is focused), the dialog has no accessible name (axe
`aria-dialog-name`), the description editor is an unnamed text field (axe `aria-input-field-name`),
the grey prefix and suffix fail contrast (axe `color-contrast`), after Escape focus falls to the
page body, and its fields show no visible focus ring to the suite. The kit:

- `role="dialog"`, `aria-modal="true"`, named by the title (`aria-labelledby`) and described by the
  subtitle.
- Opening moves focus to the Title input. Tab / Shift+Tab stay inside. Escape closes and focus
  returns to the trigger.
- Every field is labelled, the description editor included (`aria-label` "Description" or tied to
  its label).
- Prefix and suffix text at 4.5:1 or more.
- Every control shows a visible focus ring (2px, 3:1).
- No axe violations, light or dark.

## 6. Measured values

| Token           | Light                           | Dark                               |
| --------------- | ------------------------------- | ---------------------------------- |
| dialog          | #ffffff, r 16                   | #0f0f0f                            |
| title, label    | #070a0d                         | #fafafa                            |
| subtitle, Close | #6b7280                         | #a3a3a3                            |
| input           | #fff, 1px #d1d5db, text #3c3e44 | #0f0f0f, 1px #4d4d4d, text #d4d4d4 |
| prefix, suffix  | #9ca3b0 (raise for contrast)    | #a3a3a3                            |
| Continue        | #292929, text #fff              | #fafafa, text #000                 |

Font: Inter (system sans fallback); title in a display face.

## 7. Test hooks (required)

| Hook                               | On                                                 |
| ---------------------------------- | -------------------------------------------------- |
| `data-kesai-trigger`               | the demo's "New" button                            |
| `data-kesai-part="new-event-type"` | the dialog (role=dialog), rendered only while open |
| `data-kesai-target`                | state targets (below)                              |

State targets (set by the demo through a prop): the URL input gets `focus`; the Title input gets
`filled` (the demo types "Portfolio review"); Continue gets `hover`.

Checks (the suite's dialog checks): open-moves-focus, dialog-named, focus-trapped, escape-closes,
escape-restores-focus, focus-visible, plus the axe rules aria-dialog-name, aria-input-field-name and
color-contrast.

## 8. Demo

The Event types page header: "Event types" (20px weight 600) with "Configure different events for
people to book on your calendar." under it, and at the top right a dark "+ New" button (the
trigger), and one or two event rows below so the overlay has something to dim. The dialog starts
closed; the verify run opens it from New.
