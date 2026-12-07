# Reject dialog: clean-room spec (Cal.com "Reject the booking request?" dialog)

Reference: Cal.com v6.2.0, commit 1c193cca8682b33b9866c792186033f7ef886682, Bookings page,
Reject on an unconfirmed booking, viewport 1440x900 (phone: 390x844). This spec describes what
the part does and how it looks. It contains no source code. The builder implements it from scratch
under MIT.

- **[M]** measured in the running app (computed styles and boxes).
- **[S]** read from the captured screenshots (1.5x desktop, 2x phone).
- **[R]** observed by driving the running app.

Screenshots of every captured state:
`tools/sites/content/calcom/bookings.reject-dialog.<state>.<variant>.webp`.

---

## 1. Purpose

A confirmation dialog shown before turning down a booking request. It asks the question, explains
that the guest will be told, takes an optional reason, and offers Close or "Reject the booking".
The part is the dialog; the "Reject" button in the bookings list is the trigger (in the demo).

## 2. Anatomy and layout [M][S]

```
┌ dialog 560 x 334, radius 16, padding 32 32 0 ──────────────────────────┐
│ Reject the booking request?                                            │  title 20/28 display face
│ Are you sure you want to reject the booking? We'll let the person who  │  subtitle 14/20 grey, 4px under
│ tried to book know. You can provide a reason below.                    │
│                                                                        │  16px
│ Reason for rejecting (Optional)                                        │  label 14/14 w500 + grey span
│ ┌────────────────────────────────────────────────────────────────────┐ │  8px under the label
│ │                                                                    │ │  textarea 496x80
│ └────────────────────────────────────────────────────────────────────┘ │
├────────────────────────────────────────────────────────────────────────┤  footer 64px, grey fill
│                                         [ Close ] [ Reject the booking ]│  padding 16 32, gap 8
└────────────────────────────────────────────────────────────────────────┘
```

- **Overlay**: page dimmed with #262626 at 70% (dark 80%). [M]
- **Dialog**: 560px wide (phone: full width less 10px each side), centred, white (dark #0f0f0f),
  radius 16px, padding 32px on top and sides, a large soft shadow. [M]
- **Title**: "Reject the booking request?", display face (a geometric grotesque, Cal Sans-like;
  bold system sans fallback), 20px/28px, #070a0d (dark #fafafa). [M]
- **Subtitle**: 14px/20px #6b7280 (dark #a3a3a3), two lines at desktop, 4px under the title. [M]
- **Label**: "Reason for rejecting" 14px/14px weight 500 #070a0d (dark #fafafa), followed by
  " (Optional)" weight 400 #6b7280 (dark #a3a3a3). 16px under the subtitle. [M]
- **Reason**: a textarea 496x80 (full width), 1px border #9ca3b0 (dark #737373), radius 10px,
  padding 8px 12px, 14px/20px text #3c3e44 (dark #d4d4d4), white fill (dark #0f0f0f), resizable
  vertically (the corner grip shows). 8px under the label. [M]
- **Footer**: 64px tall, spans the dialog's full width (1px inset from the dialog edge), a light
  grey fill (#f9fafb; dark #171717), padding 16px 32px, buttons right-aligned 8px apart, bottom
  corners rounded with the dialog. 32px gap above it. [M][S]
- **Close**: secondary button 60x32, white fill (dark #0f0f0f), 1px border #d1d5db (dark #4d4d4d),
  radius 10px, 14px weight 500 #3c3e44 (dark #d4d4d4). [M]
- **Reject the booking**: primary button 147x32, fill #292929 (dark #fafafa), text white (dark
  black), radius 10px, 14px weight 500. Hover: a slightly darker / lighter fill (#1f1f1f; dark
  #e5e5e5). [M][S]
- **Focus on the reason**: the border turns dark (#292929 light, #e5e5e5 dark) with a 2px soft ring
  around the box. [S]

## 3. Content model (neutral naming)

- `open`, `onOpenChange(open)`.
- `onReject(reason: string)`; the kit dispatches `kesai:run` (detail `{ value: "reject" }`) on
  `document`, then calls it and closes.
- `labels`: title, subtitle, reason label, "(Optional)", "Close", "Reject the booking".
- `defaultReason` (optional).

## 4. States (what the captures show)

| State   | Variants           | What                                                         |
| ------- | ------------------ | ------------------------------------------------------------ |
| default | light, dark, phone | Just opened: empty reason                                    |
| focus   | light, dark        | Focus in the reason field: its ring                          |
| filled  | light, dark, phone | “That week is booked for the print run.” typed in the reason |
| hover   | light, dark        | Pointer over Reject the booking: the button darkens          |

## 5. Keyboard and accessibility

Cal.com moves focus into the dialog, traps Tab and closes on Escape, but the dialog has no
accessible name (axe `aria-dialog-name`), the reason textarea is not tied to its label (axe
`label`), and after Escape focus falls to the page body instead of the Reject button. The kit
fixes all three:

- `role="dialog"`, `aria-modal="true"`, named by the title (`aria-labelledby`) and described by the
  subtitle (`aria-describedby`).
- Opening moves focus into the dialog (the reason field); Tab / Shift+Tab stay inside; Escape
  closes and focus returns to the trigger.
- The textarea is labelled "Reason for rejecting (Optional)".
- Every control shows a visible focus ring.
- No axe violations, light or dark.

## 6. Measured values

| Token              | Light                           | Dark                               |
| ------------------ | ------------------------------- | ---------------------------------- |
| dialog             | #ffffff, r 16                   | #0f0f0f                            |
| overlay            | #262626 at 70%                  | #262626 at 80%                     |
| title              | #070a0d                         | #fafafa                            |
| subtitle, optional | #6b7280                         | #a3a3a3                            |
| label              | #070a0d                         | #fafafa                            |
| textarea border    | #9ca3b0                         | #737373                            |
| textarea text      | #3c3e44                         | #d4d4d4                            |
| footer fill        | #f9fafb                         | #171717                            |
| Close              | #fff, 1px #d1d5db, text #3c3e44 | #0f0f0f, 1px #4d4d4d, text #d4d4d4 |
| Reject             | #292929, text #fff              | #fafafa, text #000                 |

Font: Inter (system sans fallback); title in a display face.

## 7. Test hooks (required)

| Hook                              | On                                                 |
| --------------------------------- | -------------------------------------------------- |
| `data-kesai-trigger`              | the demo's "Reject" button                         |
| `data-kesai-part="reject-dialog"` | the dialog (role=dialog), rendered only while open |
| `data-kesai-target`               | state targets (below)                              |

State targets (set by the demo through a prop): the textarea gets `focus` and `filled` (the demo
types the reason), the Reject the booking button gets `hover`.

Checks (the suite's dialog checks): open-moves-focus, dialog-named, focus-trapped, escape-closes,
escape-restores-focus, focus-visible, plus the axe rules aria-dialog-name and label.

## 8. Demo

A bookings-row stand-in on the page background: "Thu, 10 Dec · 08:00 - 08:30 · Design review
between Mara Quillon and Wren Hallowell", with a secondary "Reject" button and a primary
"Confirm" button at the right. The dialog starts closed; the verify run opens it from Reject.
