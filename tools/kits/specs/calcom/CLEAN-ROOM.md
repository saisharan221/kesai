# Clean-room log: Cal.com kits

Cal.com is AGPL-3.0, and its `ee` folders are under a commercial licence. The kits are MIT and
must not contain Cal.com code, so each was written by a builder agent that never saw Cal.com's
source, from a spec written by the agent that ran and measured the product.

| Who                                  | Saw                                                                                                                                                                                                                                                                                                                                        | Wrote                                                                                           |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------- |
| Teardown thread (spec writer)        | Cal.com v6.2.0 at `1c193cca8682b33b9866c792186033f7ef886682`, built and run locally from a checkout outside the repo (`~/.cache/kesai-sites/calcom`), its computed styles and DOM, the captures; source files listed below, read to anchor each part and to read class names for a highlight                                               | `specs/calcom/*.md`: prose and tables, no code, no Cal.com identifiers; this log; merges        |
| One builder agent per kit (separate) | The kit's spec, the capture screenshots (images), the part's entry in `site.json`, the rest of this repo (kit conventions, other kits, the verify CLI), public shadcn / Radix / Tailwind / React docs. Nothing else from Cal.com: not its source, `@calcom/*` packages, `selfhost/`, `evidence/`, `recordings/` or `tools/verify/results/` | `items/calcom/<part>/*`, the part's demo page, its lines in `proof/app/App.tsx` and `states.ts` |

No builder opened Cal.com's source, and none searched the web for Cal.com. Each kit's `kit.json`
records `"cleanRoom": { "specPath": …, "builderSawSource": false }`.

## Cal.com source the spec writer opened

Paths relative to the Cal.com repo at the pinned commit. Mostly a search for the line that
defines the part's component (the part's `source` anchor), and a few excerpts:

- apps/web/modules/bookings/components/Booker.tsx (component line)
- packages/platform/atoms/availability/AvailabilitySettings.tsx, packages/features/schedules/components/ScheduleComponent.tsx (component lines)
- packages/features/schedules/components/DateOverrideInputDialog.tsx (component line)
- packages/ui/components/dropdown/Dropdown.tsx (component line)
- apps/web/modules/shell/Kbar.tsx (component line)
- packages/features/eventtypes/components/CreateEventTypeForm.tsx (component line)
- apps/web/modules/embed/components/Embed.tsx (component line)
- apps/web/modules/bookings/components/BookingListContainer.tsx (lines 160–175, where the status switch is used)
- packages/ui/components/form/toggleGroup/ToggleGroup.tsx (lines 40–80, to learn why the switch's root carries no source tag)
- packages/features/form/components/LocationSelect.tsx (lines 40–70 and its exports), packages/ui/components/form/select/Select.tsx (a search for `isFocused` / `isSelected`, to tell the highlighted option from the current one)
- apps/web/components/dialog/RejectionReasonDialog.tsx (component line)
- packages/ui/components/navigation/tabs/VerticalTabs.tsx (component line)
- apps/web/modules/shell/navigation/Navigation.tsx (a search for its exports, for the component line)
- apps/web/modules/event-types/components/EventTypeLayout.tsx (lines 295–312, where the section nav is placed), apps/web/modules/event-types/views/event-types-listing-view.tsx (lines 686–700 and its exports, where the event type menu is composed): to anchor two parts in AGPL files
- Import lines only, to confirm each part's `builtWith`: packages/ui/components/dialog/Dialog.tsx, dropdown/Dropdown.tsx, form/select/Select.tsx, form/toggleGroup/ToggleGroup.tsx, apps/web/modules/shell/Kbar.tsx, packages/features/form/components/LocationSelect.tsx
- The root LICENSE (its preamble), to check the licence scan

None of it is quoted in a spec. Measurements in the specs come from the running app (computed
styles, boxes) and the screenshots.

## Kits

| Kit                             | Builder branch                    | Files the builder opened outside its kit folder (as reported)                                                                                                                                                                                                                                                                                                                                                                                                         |
| ------------------------------- | --------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| calcom/booker                   | `t3/kit-calcom-booker`            | its spec; `site.json` (booker part); `booker.booker.*.webp`; the Twenty kit files, the Umami and colour-picker `kit.json`; `tools/kits/src`; proof scripts and app files; `tools/verify/README.md`, `src/booker.ts`, `states.ts`, `run.ts`, `generate.ts`, `cli.ts`; a generated Twenty spec                                                                                                                                                                          |
| calcom/weekly-schedule          | `t3/kit-calcom-weekly-schedule`   | its spec; `site.json` (its part); `availability.weekly-schedule.*.webp`; the Twenty kit, the colour-picker `kit.json`; `tools/kits/src`; proof files; `tools/verify/README.md`, `src/schedule.ts`, `states.ts`, `generate.ts`, `axe.ts`, `cli.ts`, `run.ts`                                                                                                                                                                                                           |
| calcom/date-override            | `t3/kit-calcom-date-override`     | its spec; six `availability.date-override.*.webp`; `site.json` (its part); the booker, weekly-schedule, Twenty command-menu and Excalidraw help-dialog kits; `tools/kits/package.json`, `src/manifest.ts`; proof `build-proof.sh`, `create-demo.sh`, `App.tsx`, `states.ts` and three demos; `tools/verify/README.md`, `src/booker.ts`, `states.ts`, `suite.ts`, `generate.ts`; an `axe-core` build from another worktree's `node_modules`                            |
| calcom/command-menu             | `t3/kit-calcom-command-menu`      | its spec; five `event-types.command-menu.*.webp`; `site.json` (its part); the Twenty command-menu kit; the booker and weekly-schedule kits (heads, target lines); proof `App.tsx`, `states.ts`, two demos, `build-proof.sh`, `create-demo.sh`; `tools/kits/src/manifest.ts`, `serve.ts`, `package.json`; `tools/verify/README.md`, `src/generate.ts`, `states.ts`, `suite.ts`                                                                                         |
| calcom/event-type-menu          | `t3/kit-calcom-event-type-menu`   | its spec; `site.json` (its part); `event-types.event-type-menu.*.webp`; the Twenty command-menu and weekly-schedule kits, the booker kit (a search); `tools/kits/src/manifest.ts`, `serve.ts`, `package.json`; proof `App.tsx`, `states.ts`, two demos, `build-proof.sh`, `create-demo.sh`; `tools/verify/README.md`, `src/generate.ts`, `suite.ts`, `states.ts`, `run.ts`, `cli.ts`                                                                                  |
| calcom/bookings-tabs            | `t3/kit-calcom-bookings-tabs`     | its spec; four `bookings.bookings-tabs.*.webp`; `site.json` (its part); the Excalidraw toolbar, Twenty command-menu, date-override and weekly-schedule kits; proof `App.tsx`, `states.ts`, `build-proof.sh`, a demo; `tools/kits/package.json`; `tools/verify/README.md`, `src/toolbar.ts`, `states.ts`, `generate.ts`, `cli.ts`, `run.ts`, `suite.ts`                                                                                                                |
| calcom/reject-dialog            | `t3/kit-calcom-reject-dialog`     | its spec; ten `bookings.reject-dialog.*.webp`; `site.json` (its part); the date-override kit (`kit.json`, component, spec head), the bookings-tabs `kit.json`; proof `App.tsx`, `states.ts`, two demos, `build-proof.sh`; `tools/kits/package.json`, parts of `src/serve.ts`, `build.ts`; `tools/verify/README.md`, `src/generate.ts`, `states.ts`, `axe.ts`, parts of `suite.ts`, `cli.ts`                                                                           |
| calcom/location-select          | `t3/kit-calcom-location-select`   | its spec; four `event-setup.location-select.*.webp`; `site.json` (its part); the command-menu kit, the event-type-menu `kit.json`, the Twenty command-menu `kit.json` head; proof `App.tsx`, `states.ts`, a demo, `build-proof.sh`; a search of `tools/kits/src/manifest.ts`; `tools/verify/README.md`, `src/suite.ts`, `states.ts`, parts of `generate.ts`, `cli.ts`, `run.ts`, `screenreader.ts`                                                                    |
| calcom/event-type-menu (polish) | `t3/kit-calcom-event-type-menu-2` | its spec; six `event-types.event-type-menu.*.webp`; `site.json` (its part); proof `states.ts`, its demo, `build-proof.sh`; `tools/verify/src/suite.ts`, searches of `cli.ts`, `visual.ts`, `kit.ts`, `tools/kits/src/serve.ts`                                                                                                                                                                                                                                        |
| calcom/event-setup-nav          | `t3/kit-calcom-event-setup-nav`   | its spec; eight `event-setup.event-setup-nav.*.webp`; `site.json` (lines 600–720: its part and the end of location-select); the bookings-tabs kit, the location-select `kit.json` head; proof `App.tsx`, `states.ts`, two demos, `build-proof.sh`; `tools/kits/package.json`, searches of `src/build.ts`, `manifest.ts`, `build.test.ts`; `tools/verify/src/nav.ts`, `cli.ts`, part of `run.ts`, `package.json`, searches of `generate.ts`, `format.ts`, `results.ts` |
| calcom/embed-dialog             | `t3/kit-calcom-embed-dialog`      | its spec; six `event-types.embed-dialog.*.webp`; `site.json` (its part, printed without `source.url`); the reject-dialog kit (`kit.json`, component, spec head), the event-setup-nav `kit.json` head; proof two demos, `states.ts`, `App.tsx` lines, `build-proof.sh` head; `tools/kits/package.json` head; searches of `tools/verify/src/generate.ts`, `tools/kits/src/build.test.ts`, `provenance.ts`                                                               |

## Edits after the builders

The teardown thread merged each builder branch as is. Merge conflicts in `proof/app/App.tsx` and
`states.ts` (each builder added its own lines) were resolved by keeping both sides; Biome then
sorted the imports. No kit file was changed. The teardown thread corrected the event-type-menu spec afterwards
(highlight colour, menu gap and shadow) to the values the polish builder read from the captures.
