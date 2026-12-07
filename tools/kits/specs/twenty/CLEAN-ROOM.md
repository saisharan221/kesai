# Clean-room log: Twenty command menu

Twenty is AGPL-3.0. The kit is MIT and must not contain Twenty code, so it was written by an
agent that never saw Twenty's source, from a spec written by one that did.

| Who                               | Saw                                                                                                                                                                                                                                | Wrote                                                                                            |
| --------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Spec agent (subagent of thread D) | Twenty at `39f1800726f42361ac719098c9e96965cf490047` (`twenty/v2.68.1`), read-only from a checkout outside the repo (`~/.cache/kesai-sites/twenty`); the capture's `site.json`, `evidence/command-menu.json` and state screenshots | `specs/twenty/command-menu.md` only: prose and tables, no code, no Twenty identifiers            |
| Thread D (orchestrator)           | Twenty source only to check the spec for leaked identifiers                                                                                                                                                                        | The kit manifest, this log; copied the builder's files into `items/` without editing their logic |
| Builder agent (separate subagent) | The spec, the state screenshots, the catalogue (shadcn `command` registry item and Kesai's graded matches). Nothing else from Twenty: not its source, not `evidence/`, not `selfhost/`                                             | `items/twenty/command-menu/*` (via a scratch sandbox app)                                        |

## Files the spec agent opened in Twenty's source

All paths relative to the Twenty repo at the pinned commit.

- packages/twenty-front/src/modules/side-panel/components/: SidePanelForDesktop, SidePanelTopBar, SidePanelList, SidePanelCloseButton, SidePanelTopBarEscapeHotkeyEffect, SidePanelTopBarInputFocusEffect, SidePanelTopBarRightCornerIcon, SidePanelExpandButton, SidePanelDefaultSelectionEffect, SidePanelToggleButton (.tsx)
- packages/twenty-front/src/modules/side-panel/constants/: SidePanelConstraints, SidePanelTopBarHeight, SidePanelTopBarHeightMobile, SidePanelListPadding, SidePanelAnimationVariants (.ts)
- packages/twenty-front/src/modules/side-panel/states/sidePanelWidthState.ts
- packages/twenty-front/src/modules/side-panel/hooks/: useHandleSidePanelEscape, useHandleSidePanelBackspace, useSidePanelHistory (excerpt), useSidePanelMenu (excerpt), useSidePanelListItemFocus (.ts)
- packages/twenty-front/src/modules/side-panel/pages/root/hooks/useFilterCommandMenuItemsWithSidePanelSearch.ts
- packages/twenty-front/src/modules/command-menu-item/display/components/: SidePanelCommandMenuItemDisplayPage, CommandMenuItemSectionGroup, CommandMenuItemCollapsibleSectionHeading, CommandMenuItemSectionHeading, CommandMenuAskAiFallbackItem (.tsx)
- packages/twenty-front/src/modules/command-menu-item/display/utils/getCommandMenuDefaultSelectedItemId.ts
- packages/twenty-front/src/modules/command-menu-item/utils/getCommandMenuItemSectionPreview.ts
- packages/twenty-front/src/modules/command-menu-item/constants/: CollapsibleCommandMenuItemSections, CommandMenuItemSectionsInDisplayOrder, CommandMenuSectionPreviewItemCount (.ts)
- packages/twenty-front/src/modules/command-menu/components/: CommandMenuItem, CommandMenuForMobile, CommandMenuOpenContainer (.tsx)
- packages/twenty-front/src/modules/command-menu/utils/getCommandMenuItemStartIcon.tsx
- packages/twenty-front/src/modules/command-menu/hooks/useCommandMenuHotKeys.ts
- packages/twenty-front/src/modules/ui/layout/selectable-list/: components/SelectableList, SelectableListItem, SelectableListItemHotkeyEffect (.tsx); hooks/internal/useSelectableListHotKeys, useSyncSelectableListItems (first 80 lines); hooks/useSelectableListListenToEnterHotkeyOnItem (.ts)
- packages/twenty-front/src/modules/ui/layout/constants/AppHeaderHeight.ts
- packages/twenty-front/src/modules/ui/navigation/list-item/components/: ListItemIconContainer, ListItemSubmenuIndicator (first 40 lines) (.tsx)
- packages/twenty-front/src/modules/app/components/MainAppLayoutWithSidePanel.tsx
- packages/twenty-front/src/index.css (root font size only)
- packages/twenty-ui/src/primitives/: navigation/ListItem/ListItem.tsx + .module.scss, typography/Shortcut/Shortcut.tsx + .module.scss, input/Input/Input.module.scss (excerpts), input/Button/Button.module.scss (lines 1–140)
- packages/twenty-ui/src/components/input/IconButton/IconButton.module.scss
- packages/twenty-ui/src/styles/abstracts/_mixins.scss, _functions.scss (excerpt)
- packages/twenty-ui/src/utilities/utils/normalizeSearchText.ts (excerpt)
- packages/twenty-ui/src/theme/theme-light.css, theme-dark.css (token values)
- packages/twenty-ui/src/theme/constants/MobileViewport.ts

## What the builder was given

- `spec-command-menu.md`: a copy of `specs/twenty/command-menu.md`
- `screenshots/`: `tools/sites/content/twenty/companies*.webp` (the captured states)
- `catalogue-shadcn-command.json`: the shadcn `command` registry item (MIT), as `shadcn view command` prints it
- `catalogue-matches.json`: Kesai's graded matches for the part (our own words, no Twenty code)
- A fresh Vite + Tailwind + shadcn app with `command` installed, to type-check and run in

## What the builder reported opening

- `builder-in/`: the spec, both catalogue JSONs, and the screenshots default light, default phone, filled dark, open light and focus dark
- `builder-app/`, including `node_modules` (`cmdk/dist`, `cn/package.json`, a listing of `lucide-react` icons)
- No web searches, no pages fetched
- Outside the two folders: it wrote its dev-server log one level up in the scratchpad, and the browser preview tool saved screenshots of its own demo. The agent harness also gave it its usual session context (git branch names, recent commit subjects, a memory index). None of that is Twenty source.

## Edits after the builder

Thread D made lint-only changes to the builder's files (no behaviour change). These were `item!.x` → `item?.x`, `a && a.isConnected` → `a?.isConnected`, `type="button"` on the demo's buttons, and real `href`s on the demo's nav links. D also added a header and the `?closed` / `?theme=` params to the demo page.

## Result

E's generated spec (`command-menu.kesai.spec.ts`, shipped in the kit) passes 9/9 against the kit installed in a fresh app. That includes `highlight-announced` and `escape-restores-focus`, which Twenty fails.

## Round 2 (same builder, same rules)

A fresh-install test found three gaps, and D sent them back to the builder rather than fixing them itself:

- rows needed wiring to run
- the host app's shadcn tokens restyled the menu
- phone sizes were off

The builder:

- made every row run unwired (`kesai:run` plus `onRun`) and added a usage comment
- moved all styling into a scoped style with `--kcm-*` variables, with a `theme="host"` opt-out
- measured phone metrics from the phone captures

It again read only `builder-in/` (the spec, catalogue and captures) and `builder-app/`. Outside those, it only listed the Playwright browser cache and wrote a preview log to the scratchpad. D copied the files in unchanged.

In the proof demo, D removed "Collapse sidebar" and the Developer group on phone to match the phone capture, which the spec also notes.

## Demo host edits by D (not the kit)

- 2026-12-06: in `proof/app/demos/twenty-command-menu.tsx` (the host page around the kit, not a
  kit file), D changed the table's "Created by" text from "Demo seed" to "Kesai seed", the
  fictional seed's name as shown in the capture screenshot, and hid the demo's theme button and
  "Last run" line under `?embed`. Both are host chrome and observed text; no Twenty source was
  involved, and the kit files are unchanged.

## Round 3: axe fixes (2026-12-06)

The verifier found two axe rules the kit broke and the original did not: `color-contrast` (light
grey #b3b3b3 text at 2.09:1) and `nested-interactive` (a tabIndex=-1 button inside the option).
D sent the builder the rule names, the failing selectors and the target ratio, and no Twenty
source. The builder:

- moved every muted text (previews, shortcut hints, the quoted query, the placeholder) to
  `--kcm-text-muted`: #6e6e6e light, #8f8f8f dark, and a darker mix of the host's muted foreground
  under theme="host". This deliberately departs from the captures, as the variable's comment says.
- made the chevron a non-focusable, aria-hidden span (it keeps the `data-kesai-expand` hook);
  the row itself is the control.
- fixed two more axe findings on the way: label-content-name-mismatch on collapsed headings, and
  host-theme contrast on highlighted rows.

D's edits: two `biome-ignore` comments on the chevron span (lint only) and the record's theme note.

# Clean-room log: Twenty filter menu and record table

Same rules as the command menu: a spec writer who saw Twenty, a builder who didn't. Thread
"Kits more" (Sites v2, step 2) wrote both specs and ran one builder per kit.

| Who                                                  | Saw                                                                                                                                                                                                                                                                                                                                                                                       | Wrote                                                                                                                                                                                                                          |
| ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Spec writer (thread "Kits more")                     | The running product on :3020 (DOM, computed styles, keyboard behaviour), the captures, and these Twenty files at `39f1800726f42361ac719098c9e96965cf490047` (`twenty/v2.68.1`): `RecordTableContent.tsx` and `RecordTable.tsx` (to find which file renders the table, for the capture's source link), plus a directory listing of `views/components` (for the filter menu's source link). | `specs/twenty/filter-menu.md`, `specs/twenty/record-table.md`: only what the product shows ([R]) and the screenshots measure ([S]), no code and no Twenty identifiers; the capture specs in `selfhost/twenty/parts/`; this log |
| Builder, filter menu (separate agent, own worktree)  | The spec, the ten filter-menu screenshots, the part's `site.json` entry with `source` stripped, Kesai's verify and kits code, the other kits. Not Twenty's source, `evidence/`, `selfhost/twenty`, the cache or the live instance.                                                                                                                                                        | `items/twenty/filter-menu/*`, its demo and states, its record and results (branch `t3/kit-twenty-filter-menu`, `c66cd281`)                                                                                                     |
| Builder, record table (separate agent, own worktree) | The spec, the nine record-table screenshots, the part's `site.json` entry with `source` stripped, Kesai's verify and kits code, the other kits. Not Twenty's source or the live instance.                                                                                                                                                                                                 | `items/twenty/record-table/*`, its demo and states, its record and results (branch `t3/kit-twenty-record-table`, `13fa9513`)                                                                                                   |

Each builder's task held only the spec path on the pushed branch, the kit conventions, and the
rule never to read Twenty's source. Both reported what they opened (above); neither fetched a
page or searched the web. Both branches were merged unchanged except for the proof app's
`App.tsx` and `states.ts`, where the two kits' entries sat side by side.

Names: `RecordTable` and `FilterMenu` come from the part slugs Kesai chose, not from Twenty.

## Result

| Kit          | Checks (Twenty)                                                                                    | axe | Look | Size  |
| ------------ | -------------------------------------------------------------------------------------------------- | --- | ---- | ----- |
| filter-menu  | 14/14 (7/14): fixes search-labelled, highlight-announced, escape-restores-focus and four axe rules | 0   | 0.91 | 0.994 |
| record-table | 9/9 (4/6 plus 3 axe): fixes rows-are-a-table, row-checkbox-named and three axe rules               | 0   | 0.97 | 1.00  |

# Clean-room log: Twenty navigation drawer, kanban board and record fields

Same rules: a spec writer who saw Twenty, and builders who won't. Branch `t3/twenty-captures-2`
wrote the captures, the verify modules (`nav.ts`, `board.ts`, `fields.ts`) and the specs; no kit
code.

## Navigation drawer

The spec writer saw the running product on :3020 (DOM, computed styles, keyboard behaviour), the
captures, and these Twenty files at `39f1800726f42361ac719098c9e96965cf490047` (`twenty/v2.68.1`):

- `packages/twenty-front/src/modules/ui/navigation/navigation-drawer/components/NavigationDrawer.tsx`:
  the defining line, for the capture's source link.
- `packages/twenty-front/src/modules/ui/navigation/navigation-drawer/components/NavigationDrawerItem.tsx`:
  a search for `radius`, `height`, `padding`, `gap` and `font-weight` lines (values only), to
  explain a 16px radius that renders like 8px.
- `packages/twenty-ui/design-tokens/pipeline/__tests__/buildThemeCss.test.ts` and
  `buildThemeCss.ts`: a search for the medium border radius, which showed the 16px squircle
  variant (values only).

The spec (`specs/twenty/navigation-drawer.md`) holds only what the product shows ([R]) and the
screenshots measure ([S]), with no code and no Twenty identifiers.

## Kanban board

The spec writer saw the running product on :3020 (the Opportunities "By Stage" board: DOM,
computed styles, keyboard moves left cancelled with Escape so no card changed stage), the
captures, and these Twenty files at the same commit:

- `packages/twenty-front/src/modules/object-record/record-board/components/RecordBoard.tsx`: the
  defining line, for the capture's source link.
- `packages/twenty-front/src/modules/object-record/record-board/record-board-column/components/RecordBoardColumnCardsContainer.tsx`:
  lines 39–43, to confirm which element holds a column's cards (for the verify adapter's
  selectors).

The spec (`specs/twenty/kanban-board.md`) holds only what the product shows ([R]) and the
screenshots measure ([S]), with no code and no Twenty identifiers.

## Record fields

The spec writer saw the running product on :3020 (Lumen Harbor Bank's record page: DOM, computed
styles, each editor opened and left with Escape, which discards; checked by reloading), the
captures, and one Twenty file at the same commit:

- `packages/twenty-front/src/modules/page-layout/widgets/fields/components/FieldsWidget.tsx`: the
  defining line (found with a search), for the capture's source link.

The spec (`specs/twenty/record-fields.md`) holds only what the product shows ([R]) and the
screenshots measure ([S]), with no code and no Twenty identifiers.

## Verify fix found on the way

Twenty's record fields scored 89 against itself: the stored box (four decimals) cropped the
capture to 520px while the live render was 521px, and rescaling text by one pixel cost ~7%
structure. `compare` in `tools/verify/src/visual.ts` now crops both images to their shared size
when they differ by 2px or less, instead of rescaling one. Record fields scores 100 and the kanban
phone 96 (was 86).

## The builder (navigation drawer, kanban board, record fields)

One builder agent, in its own worktree, built all three kits from the specs above. The orchestrator checked the three specs for Twenty identifiers before handing them over; the only file paths in them are Kesai's demo pages.

**What it was allowed to open:**

- the specs;
- the three parts' state screenshots;
- the three parts' `box`, `boxPhone` and `states` in `site.json`;
- Kesai's own MIT code: the other clean-room kits, the proof app, and the verify suite except `original.ts`.

**What it was barred from:**

- Twenty's source in any form;
- `tools/sites/selfhost/`;
- the capture evidence and recordings;
- `original.ts`;
- the original runs in the results files;
- this log.

**What it reported opening:**

- **Specs:** `navigation-drawer.md`, `kanban-board.md` and `record-fields.md`, plus `record-table.md` for its avatar colours.
- **Captures:** the three parts' webp files in `content/twenty/`, and those parts' boxes and states in `site.json`.
- **Kesai kits:** `items/twenty/record-table/` and the kit.json of `command-menu`, `filter-menu` and `umami/world-map`.
- **Proof app:** App.tsx, states.ts, and the record-table and filter-menu demos.
- **Kit tooling:** `create-demo.sh`, `build-proof.sh`, `serve.ts` and `manifest.ts`.
- **Verify suite:** `nav.ts`, `board.ts`, `fields.ts`, `states.ts`, `visual.ts`, `run.ts` (lines 95–260), `toolbar.ts` and `cli.ts`.
- **Other:** `node_modules`. It did no web searches.

**Three slips, none of them source:**

- **Navigation drawer:** its first CLI run printed five lines of the original's screen-reader transcript (Tab-stop names). That showed the workspace switcher is named "Northstar Demo", and the builder dropped an extra aria-label it had added. After that it filtered the CLI output.
- **Kanban board:** a `jq` query on its own scratch result printed the original's colour-contrast note (a node count and state names).
- **All three:** the CLI's summary line shows the original's pass count.

**Departures from the specs:**

- **Kanban stage tags:** axe failed the Proposal and Customer tags in light mode (about 4.3:1 and 4.15:1), though the spec says tags pass. The builder darkened their text to `#007560` and `#8f6200`.
- **Navigation drawer focus ring:** it is 1.34px at a −0.67px offset, not the spec's 2px outside. That matches the captured pixels; the spec's ring scored 83 on the focus state.
- **Spec files:** biome reformatted the three spec files (whitespace only), so that lint passes.

### Result

| Kit                      | Checks (kit / original) | Look  | Size   |
| ------------------------ | ----------------------- | ----- | ------ |
| twenty/navigation-drawer | 9/9 / 5/9               | 92–99 | 1.00   |
| twenty/kanban-board      | 12/12 / 5/13            | 97–99 | ≥0.999 |
| twenty/record-fields     | 9/9 / 3/9               | 91–97 | 1.00   |

All three have axe 0, and the gate fails only on review and kit-host.

# Clean-room log: Twenty view picker, sort menu and relation picker

Same rules. Thread "Twenty captures" captured the three parts and wrote one spec each; builders
come later, each from the spec and the screenshots only.

## View picker: files the spec writer opened in Twenty's source

All paths relative to the Twenty repo at `39f1800726f42361ac719098c9e96965cf490047`.

- A directory listing of `packages/twenty-front/src/modules/views/view-picker/components/`, to find
  the capture's source link.
- `packages/twenty-front/src/modules/views/view-picker/components/ViewPickerDropdown.tsx` and
  `ViewPickerListContent.tsx`: only the lines that declare the exported component, and (for the
  list) the lines that render elements, to tie the source link to a DOM element.

Every value in `specs/twenty/view-picker.md` comes from the running app ([R]) or the screenshots
([S]); none was read from source.

## Sort menu: files the spec writer opened in Twenty's source

- A text search of `packages/twenty-front/src` for the rows' test id, which named
  `packages/twenty-front/src/modules/object-record/object-sort-dropdown/components/ObjectSortDropdownButton.tsx`
  (and its stories file, not opened).
- `ObjectSortDropdownButton.tsx`: only the line declaring the exported component and the lines
  that open elements, to tie the source link to a DOM element.

Every value in `specs/twenty/sort-menu.md` comes from the running app ([R]) or the screenshots
([S]).

## Relation picker: files the spec writer opened in Twenty's source

- A text search of `packages/twenty-front/src/modules/object-record/record-picker` for the names
  of the search field and skeleton row elements seen in the running app's DOM tags, which named
  `packages/twenty-front/src/modules/object-record/record-picker/single-record-picker/components/SingleRecordPickerMenuItemsWithSearch.tsx`.
- That file: only the line declaring the exported component and the line that opens the search
  field element, to tie the source link to a DOM element.

Every value in `specs/twenty/relation-picker.md` comes from the running app ([R]) or the
screenshots ([S]); none was read from source.

## filter-menu re-score fix (builder side, kits-more-2)

The current verifier compares at one scale, and under it filter-menu scored 89: the kit box was 320×606 against the captured 320×604. The spec (§2/§3) gives a 320px content box with its 1px border outside it (outer 322×606). The kit had counted the border inside its box, so the panel's border is now drawn as a 1px box-shadow ring outside the box. The score is back to 93 (size 1.0, 14/14). Worked from the spec and the verifier's own report only; no Twenty source was read.
