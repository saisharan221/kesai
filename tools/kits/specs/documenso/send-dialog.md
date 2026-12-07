# Send dialog: clean-room spec (Documenso envelope editor → Send Document)

Reference: Documenso v2.22.0, commit d32d049165db230820465b4f566061ba8fa27012, the envelope
editor of a draft, viewport 1440x900. This spec describes what the part does and how it looks.
It contains no source code. The builder implements it from scratch under MIT.

- **[M]** measured in the running app (computed styles and boxes).
- **[S]** read from the captured screenshots (desktop 1.5x).
- **[R]** observed by driving the running app.

Screenshots: `tools/sites/content/documenso/send.send-dialog.<state>.<variant>.webp` (default
light, dark; focus light) and `send.<variant>.webp` (the editor behind it), and the frames
under `recordings/`.

---

## 1. Purpose

The last step before a document goes out. A modal dialog asks how recipients are told
(**Email**, or **None** to share links yourself), with an optional reply-to address, a subject
and a message for the email, then Cancel or Send.

The part is the dialog.

## 2. Anatomy and layout (desktop) [M][S]

```
┌ dialog 512 x 496, padding 24, radius 8, 1px border ──────────────┐   centred, top at 202
│ Send Document                                         (18/28 600) │
│ Recipients will be able to sign the document once sent (14/20)    │   muted
│                                                                   │   16 gap
│ ┌ segmented 462 x 40, fill accent, radius 6, padding 4 ─────────┐ │
│ │ [      Email      ]        None                               │ │   tabs 227 x 32, radius 4
│ └───────────────────────────────────────────────────────────────┘ │
│ Reply To Email (Optional)                                         │   label 14/14 500, "(Optional)" muted
│ [                                                             ]   │   input 462 x 40
│ Subject (Optional)                                                │
│ [ Please sign: Venue hire agreement – Saltmarsh Hall          ]   │
│ Message(Optional) ⓘ                                               │   ⓘ a 16px info button
│ [ Hi, the agreement is attached for signature. Thanks, Mara   ]   │   textarea 462 x 64
│ [                                                             ]   │
│                                             [Cancel] [ Send ]     │   buttons 40 tall, 8 gap
└───────────────────────────────────────────────────────────────────┘
```

- **Backdrop**: the page behind is covered by rgba(255,255,255,0.8) with a 4px blur (dark:
  the dark page colour at 80%). [M]
- **Dialog**: 512 × 496, padding 24, radius 8, 1px border, a soft shadow. Title block 54 tall
  (title 28 + 6 gap + description 20). 16 below it the form. [M]
- **Segmented choice** (Email / None): a 40-tall track with the accent fill, radius 6, padding
  4. Two equal tabs 227 × 32, radius 4, 14/20 weight 500. The chosen one is raised: dialog fill
  and a small shadow, main text; the other is transparent with muted text. Choosing **None**
  hides the three fields and shows a short note that no email will be sent (keep: "Recipients
  will not be notified. You can share the signing links yourself."). [M][R]
- **Fields**: each block is a label (14/14 weight 500, with a muted " (Optional)") then, 12
  below, the control. Blocks are 72 tall with 16 between; inputs 462 × 40, padding 8px 12px,
  radius 6, 1px border, 14/20. The message textarea is 64 tall. The info button after
  "Message(Optional)" is 16 tall and opens a tooltip listing the placeholders you can use
  (`{signer.name}`, `{signer.email}`, `{document.name}`). [M]
- **Focus**: inputs show a 2px ring in the brand green #a2e771 with a 2px gap in the dialog
  fill (`0 0 0 2px <fill>, 0 0 0 4px #a2e771`). [M]
- **Buttons**: right-aligned, 40 tall, padding 8px 16px, radius 6, 14/20 weight 500. Cancel:
  the accent fill, main text (dark: #3c3c3c fill, #a2e771 text). Send: #a2e771 fill, #162c07
  text. [M]
- **Opening**: fades and zooms in over 150–200ms; Escape or Cancel closes. [S]

## 3. Content model (neutral naming)

`SendDialog({ open, onOpenChange, documentTitle, defaultSubject, defaultMessage, onSend })`.
`onSend({ method: "email" | "none", replyTo, subject, message })`. Unwired it uses the demo
values: subject "Please sign: Venue hire agreement – Saltmarsh Hall", message "Hi, the agreement
is attached for signature. Thanks, Mara", empty reply-to. Reply-to must be a valid email when
not empty: on Send show "Invalid email" under the field in the destructive colour and don't
send.

## 4. States (what the captures show)

| State   | Variants    | What                                                         |
| ------- | ----------- | ------------------------------------------------------------ |
| default | light, dark | Open, Email chosen, subject and message filled               |
| focus   | light       | Subject field focused with its text selected: the green ring |

## 5. Keyboard and accessibility

The verify suite runs these on the kit; Documenso passes all of them. The kit must too.

| id                      | Must hold                                                                                   |
| ----------------------- | ------------------------------------------------------------------------------------------- |
| `open-moves-focus`      | Enter on the focused trigger opens the dialog and focus moves inside it (the chosen tab)    |
| `dialog-named`          | `role="dialog"` named by its title "Send Document" (and described by the description)       |
| `focus-trapped`         | Tab and Shift+Tab keep focus inside the dialog                                              |
| `escape-closes`         | Escape closes it                                                                            |
| `escape-restores-focus` | After Escape focus returns to the trigger                                                   |
| `focus-visible`         | Every Tab stop inside shows a ring                                                          |
| `send-tabs-arrows`      | With focus on Email, Arrow Right moves focus to None (a `role="tablist"` with roving focus) |

Axe flags two things on Documenso that the kit must not have: `aria-valid-attr-value` (the tab
points `aria-controls` at a panel id that isn't in the page) and `color-contrast` (the
unchosen tab's muted text on the accent track). Only set `aria-controls` to a panel that
exists, and keep the unchosen tab text at 4.5:1 (darken the muted colour slightly on the track
and note it). No axe violations in light or dark.

## 6. Measured values

### Light [M]

| Token          | Value                          |
| -------------- | ------------------------------ |
| dialog fill    | #ffffff, 1px #e2e8f0           |
| text           | #0f172a                        |
| muted          | #64748b                        |
| track (accent) | #f1f5f9                        |
| chosen tab     | #ffffff, small shadow, #0f172a |
| inputs         | #ffffff, 1px #e2e8f0           |
| Cancel         | #f1f5f9 fill, #0f172a text     |
| Send           | #a2e771 fill, #162c07 text     |

### Dark [M]

| Token       | Value                      |
| ----------- | -------------------------- |
| dialog fill | #262626, 1px #474747       |
| text        | #f7f7f7                    |
| muted       | #d9d9d9                    |
| track       | #3c3c3c                    |
| chosen tab  | #262626, #f7f7f7           |
| inputs      | #262626, 1px #474747       |
| Cancel      | #3c3c3c fill, #a2e771 text |
| Send        | as light                   |

Font: Inter (system sans fallback). Icons: 16px line icons (Lucide: info).

## 7. Test hooks (required)

| Hook                            | On                                |
| ------------------------------- | --------------------------------- |
| `data-kesai-trigger`            | the demo's "Send Document" button |
| `data-kesai-part="send-dialog"` | the dialog                        |
| `data-kesai-item`               | each of the two tabs              |
| `data-kesai-target="focus"`     | the Subject input                 |

Fire `kesai:run` (a bubbling CustomEvent on `document`, `detail: { value: "send" }`) when Send is
pressed with valid values, and close the dialog.

## 8. Demo

A simplified editor header (light #ffffff, dark #262626) with the document title "Venue hire
agreement – Saltmarsh Hall", a "Draft" badge and a green "Send Document" button at the top
right, with the dialog open over it for every state.

## 9. Open questions

- The None panel's exact text is not captured; use the sentence above.
