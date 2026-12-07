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
