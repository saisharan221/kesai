# Recipients editor: clean-room spec (Documenso envelope editor, Recipients card)

Reference: Documenso v2.22.0, commit d32d049165db230820465b4f566061ba8fa27012, the envelope editor
of a draft document (step 1, "Document & Recipients"), viewport 1440x900. This spec describes
what the part does and how it looks. It contains no source code. The builder implements it from
scratch under MIT.

- **[M]** measured in the running app (computed styles and boxes).
- **[S]** read from the captured screenshots (desktop, 1.5x).
- **[R]** observed by driving the running app.

Screenshots of every captured state:
`tools/sites/content/documenso/editor.recipients-editor.<state>.<variant>.webp` (states default,
hover, focus, open, filled; variants light and dark) and `editor.<variant>.webp` (the page around
it). There is no phone capture: Documenso's editor does not reflow at 390 wide (section 2).

---

## 1. Purpose

The sender lists who must act on a document. Each recipient is an email, a name and a role
(Needs to sign, Needs to approve, Needs to view, Receives copy, Can prepare). With **signing
order** on, recipients who sign, approve or view are numbered groups (Group 1, Group 2, …) that
act one after another, and can be dragged, or moved with the keyboard, to change the order.
Recipients who only receive a copy sit in a last, unnumbered "Receives Copy" group. Buttons at
the top add a signer, add yourself, or (an icon button) suggest recipients.

The part is the whole card.

## 2. Anatomy and layout (desktop) [M][S]

```
┌ card 832 wide, 1px border, radius 8 ─────────────────────────────────────────┐
│ Recipients                                     [✦] [Add Myself] [+ Add Signer] │ header, padding 24
│ Add recipients to your document                                              │
│ ┌ options band, radius 6, padding 16, grey fill ────────────────────────────┐ │
│ │ ☑ Enable signing order ⓘ                                                  │ │
│ │ ☐ Allow signers to dictate next signer ⓘ                                  │ │
│ └───────────────────────────────────────────────────────────────────────────┘ │
│ ┌ group box (1px border, radius 8, padding ~12) ────────────────────────────┐ │
│ │ ⠿ [Group 1]                                                               │ │ group handle + badge
│ │ ⠿ [jonah@bramwell-events.example] [Jonah Bramwell]          [✎ ⌄] [🗑]      │ │ row handle, email, name, role, remove
│ └───────────────────────────────────────────────────────────────────────────┘ │
│ … Group 2 (Ines Okafor-Lind, signer), Group 3 (Sam Whitlock, approver) …      │
│ ┌ group box ────────────────────────────────────────────────────────────────┐ │
│ │ [Receives Copy]                                                           │ │ no handles in this group
│ │ [tess@vargaphoto.example]          [Tess Varga]             [⧉ ⌄] [🗑]      │ │
│ └───────────────────────────────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────────────────────────────┘
```

- **Card**: 832 × 654 with four recipients. 1px border, radius 8px, no shadow. The header has
  24px padding; the body has 0 24px 24px padding. [M]
- **Title**: "Recipients", 18px/18px weight 600. **Description** under it: "Add recipients to
  your document", 14px/20px, muted. [M]
- **Header buttons** (right-aligned, 8px apart, vertically centred on the title block): an icon
  only button (a sparkle icon, 42 × 36), "Add Myself" (102 × 36), "+ Add Signer" (120 × 36, a
  16px plus icon then 8px gap). All outline buttons: transparent fill, 1px border, radius 6px,
  padding 0 12px, 14px/20px weight 500. Hover fills them with the accent grey (#f1f5f9 light,
  #3c3c3c-ish dark); colour, background and border transition over 150ms with
  cubic-bezier(0.4, 0, 0.2, 1). [M]
- **Options band**: 782 × 80, radius 6px, padding 16px, a light grey fill. Two rows: a 16 × 16
  checkbox (radius 4px; checked = green fill #a2e771 with a dark tick) then a 14px/14px weight 500
  label and a small ⓘ help icon (14px, muted). "Enable signing order" is checked; "Allow signers
  to dictate next signer" is not. [M][S]
- **Group box**: one per signing group, 782 wide, about 12px between boxes, 1px border, radius
  8px, inner padding about 12px. Top line: a 32 × 32 drag handle (a six-dot grip, muted, radius
  6px) then the group badge. Then one recipient row (48 tall, 4px vertical padding): its own
  32 × 32 handle, the email input (308 × 40), the name input (fills the rest), the role button
  (50 × 40) and a remove button (32 × 40, a trash icon), gaps 8px. [M][S]
- **Group badge**: "Group 1", 12px/16px weight 500, padding 2px 6px, radius 6px, grey text on a
  very pale fill with a 1px inset ring. [M]
- **Inputs**: 40 tall, padding 8px 12px, radius 6px, 1px border, 14px/20px. Placeholders "Email"
  and "Name". [M]
- **Role button**: 50 × 40, padding 8px, radius 6px, 1px border. Shows only the role's icon
  (16px) and a small chevron. Icons: a pen (Needs to sign), a circle with a tick (Needs to
  approve), an eye (Needs to view), two overlapping squares (Receives copy), a person (Can
  prepare). [M][S]
- **Role menu** (open state): a popover 216 wide below the role button, aligned to its right
  edge, 1px border, radius 6px, a medium shadow, padding 4px. Five options, 32px tall, padding
  6px 8px 6px 32px, 14px: a tick in the left gutter on the current one, then the role icon, the
  label and, at the far right, a small ⓘ icon. The current option has the accent fill (#f1f5f9
  light; dark: #474747 fill with green #a2e771 text). [M][S]
- **Receives Copy group**: same box, badge reads "Receives Copy", no handles; the row starts
  directly with the email input, which is wider by the handle's width. [S]
- **Filled state**: after "Add Signer" a new numbered group appears as the last numbered group,
  above Receives Copy, with empty Email and Name and the signer role. [R]

### Phone [S]

Documenso does not reflow this card on a phone: the editor's steps sidebar takes the full
390px and the card is off screen. The kit should simply wrap: below 640px wide, the header
buttons move under the title, and each recipient row wraps so email and name take a full row
each, with role and remove on the right of the name. This is a kit improvement, not a match.

## 3. Content model (neutral naming)

- `recipients`: `{ id, email, name, role, order }[]` (controlled with `onChange`, or
  uncontrolled from `defaultRecipients`).
- `role`: one of `signer`, `approver`, `viewer`, `cc`, `assistant`, labelled "Needs to sign",
  "Needs to approve", "Needs to view", "Receives copy", "Can prepare".
- `signingOrder` (boolean, default on) and `allowDictateNext` (boolean, default off).
- `self`: `{ email, name }` used by "Add Myself".
- `onSuggest` for the icon button (the demo can show a toast or do nothing).
- Default data (fictional):

  | Order | Email                         | Name             | Role             |
  | ----- | ----------------------------- | ---------------- | ---------------- |
  | 1     | jonah@bramwell-events.example | Jonah Bramwell   | Needs to sign    |
  | 2     | ines@saltmarsh-hall.example   | Ines Okafor-Lind | Needs to sign    |
  | 3     | sam@harbourline.example       | Sam Whitlock     | Needs to approve |
  | –     | tess@vargaphoto.example       | Tess Varga       | Receives copy    |

Behaviour [R]:

- Changing a role to "Receives copy" moves that recipient into the Receives Copy group;
  changing a copy recipient to another role makes it the last numbered group.
- Turning signing order off removes the numbered group boxes and badges and the handles: the
  recipients become a flat list (copy recipients stay last).
- Remove deletes the row; the remaining groups renumber.
- Dragging a handle (pointer) or the keyboard sequence below moves a group; groups renumber.

## 4. States (what the captures show)

| State   | Variants    | What                                                                                    |
| ------- | ----------- | --------------------------------------------------------------------------------------- |
| default | light, dark | Four recipients as in section 3, signing order on                                       |
| hover   | light, dark | Pointer over Jonah Bramwell's role button: its fill turns the accent grey               |
| focus   | light, dark | Keyboard focus in Jonah Bramwell's email: a 2px green (#a2e771) ring offset 2px         |
| open    | light, dark | Jonah Bramwell's role menu open, "Needs to sign" ticked                                 |
| filled  | light, dark | Add Signer pressed, the new row typed: rui@achterberg.example, Rui Achterberg (Group 4) |

## 5. Keyboard and accessibility

Each check below is run by the verify suite on the kit. Documenso fails two of them; the kit
must pass all of them.

| id                     | Must hold                                                                                                                                                                                                               | Documenso                         |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------- |
| `rec-fields-named`     | Every email and name input has an accessible name (a label, visually hidden is fine: "Email", "Name")                                                                                                                   | passes                            |
| `rec-buttons-named`    | Every button and `role="button"` in the card has an accessible name: handles ("Reorder Jonah Bramwell" / "Reorder Group 1"), remove ("Remove Jonah Bramwell"), the icon button ("Suggest recipients"), the role buttons | fails (11 of 19 unnamed)          |
| `rec-role-keyboard`    | Enter on a focused role button opens a `role="listbox"`; Arrow Down moves to "Needs to approve" (its accessible name contains "approve"); Enter picks it, closes the list and returns focus to the role button          | passes                            |
| `rec-add-focuses`      | Enter on Add Signer adds a recipient and moves focus to the new row's empty email input                                                                                                                                 | fails (focus stays on Add Signer) |
| `rec-reorder-keyboard` | On the first recipient's handle: Space lifts it, Arrow Down moves it one place, Space drops it, so the first two emails swap                                                                                            | passes                            |
| `rec-order-toggle`     | Space on the focused "Enable signing order" checkbox (`role="checkbox"`, `aria-checked`) turns it off and no `role="status"` "Group n" badges remain                                                                    | passes                            |
| `focus-visible`        | Every Tab stop inside the card shows an outline or box-shadow ring                                                                                                                                                      | passes                            |

Also no axe violations in light or dark. Documenso has two: `button-name` (icon buttons) and
`aria-command-name` (the handles). Group badges are `role="status"` elements reading "Group 1"
etc. and "Receives Copy". Announce reorders in a polite live region ("Jonah Bramwell moved to
position 2 of 3"). The role button's accessible name should include the role ("Role: Needs to
sign"), and it is `role="combobox"` with `aria-haspopup="listbox"` and `aria-expanded`.

The Tab order through a row is: handle, email, name, role, remove. Escape closes an open role
menu and returns focus to its button.

## 6. Measured values

### Light [M]

| Token               | Value                                                |
| ------------------- | ---------------------------------------------------- |
| card                | #ffffff, 1px #e2e8f0, radius 8                       |
| text                | #0f172a                                              |
| muted text          | #64748b                                              |
| outline buttons     | transparent, 1px #e2e8f0, radius 6, hover #f1f5f9    |
| options band        | #f1f5f9, radius 6, padding 16                        |
| checkbox checked    | #a2e771 fill and border, radius 4                    |
| group box border    | 1px #e2e8f0 [S]                                      |
| group badge         | #4b5563 on #f9fafb, inset ring rgba(107,114,128,0.1) |
| inputs, role button | #ffffff, 1px #e2e8f0, radius 6                       |
| menu current option | #f1f5f9 fill, #0f172a text                           |
| focus ring          | 2px #a2e771, offset 2px                              |

### Dark [M][S]

| Token           | Value                                                                           |
| --------------- | ------------------------------------------------------------------------------- |
| card            | #262626, 1px #474747, radius 8                                                  |
| text            | #f7f7f7                                                                         |
| muted text      | #d9d9d9                                                                         |
| outline buttons | transparent, 1px #474747                                                        |
| options band    | about #333333 [S]                                                               |
| group badge     | #9ca3af on rgba(156,163,175,0.1), inset ring rgba(156,163,175,0.2)              |
| inputs          | #262626, 1px #474747, text #e6e6e6                                              |
| role button     | #262626, 1px #474747                                                            |
| menu            | #262626, 1px #474747; current option #474747 fill, #a2e771 text; others #e6e6e6 |

Font: Inter (system sans fallback). Icons: simple 16px line icons (Lucide has all of them).

## 7. Test hooks (required)

| Hook                                  | On                                                                               |
| ------------------------------------- | -------------------------------------------------------------------------------- |
| `data-kesai-part="recipients-editor"` | the card                                                                         |
| `data-kesai-item`                     | each recipient row                                                               |
| `data-kesai-handle`                   | each recipient row's drag handle                                                 |
| `data-kesai-role`                     | each role button                                                                 |
| `data-kesai-add`                      | the Add Signer button                                                            |
| `data-kesai-order`                    | the Enable signing order checkbox                                                |
| `data-kesai-target`                   | state targets: Jonah's role button gets `hover open`, Jonah's email gets `focus` |

Fire `kesai:run` (a bubbling CustomEvent on `document`, `detail: { value }`) whenever the list
changes, with the number of recipients as `value`.

## 8. Demo

The card alone on the page background (light #ffffff page, dark #1f1f1f-ish), 832 wide,
centred with about 48px above. Nothing saves: changes live in component state. The `filled`
state is driven by pressing Add Signer and typing the new row.

## 9. Open questions

- The group box's border and inner padding are read from the screenshots.
- The dark options band colour is read from the screenshots.

## 10. Revision 1 (after the first verify run)

The first build matches the captures closely and passes every keyboard check. One behaviour
differs from the original [R]:

1. **Changing a role keeps the recipient's place.** Switching between Needs to sign, Needs to
   approve, Needs to view and Can prepare leaves the recipient in the same signing group and
   position. Only a change to or from "Receives copy" moves them (into the Receives Copy group, or
   to the end of the numbered groups). The kit currently re-sorts: Jonah Bramwell changed from
   signer to approver drops below Ines Okafor-Lind and Sam Whitlock.
