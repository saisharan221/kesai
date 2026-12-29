# One dashboard, start to finish (29 December 2026)

The run kesai.dev/design tells, and the five builds around it. Two briefs, each built without Kesai,
with the Kesai of that morning, and with the Kesai of that evening, which sends agents to parts they
can install before they write their own.

- **Agent:** Claude Code (`claude -p`) with Claude Opus 5.5. Each build had its own copy of the same
  Vite, React, Tailwind and shadcn starter, only Claude Code's own built-in skills besides Kesai's,
  and no follow-up from us.
- **With Kesai** means the MCP server and the skill, both run locally from this repository. The parts
  were open to install on that machine only; on kesai.dev a part opens once a person has approved it.
- **Prompts:** [`prompts/dashboard.txt`](prompts/dashboard.txt), [`prompts/members.txt`](prompts/members.txt).
  They are the same for every build of a brief.
- **Edits by us:** none.

## Results

The check is Kesai's own, run the same way on every finished build (`results.json` has the command).
It measures defects: contrast, overflow, tap targets, text size, and the habits on kesai.dev/design/tells.
It can't say which screen looks better, and we make no such claim. The pictures are in `captures/`.

| Build                  | Time     | List price | Parts installed          | Check: fail, warn |
| ---------------------- | -------- | ---------- | ------------------------ | ----------------- |
| `dashboard-without`    | 12.7 min | $3.85      |                          | 6, 2              |
| `dashboard-with-first` | 23.1 min | $4.10      | 0                        | 2, 2              |
| `dashboard-with`       | 18.5 min | $6.26      | 7 from Umami             | 1, 1              |
| `members-without`      | 10.3 min | $3.11      |                          | 5, 5              |
| `members-with-first`   | 8.4 min  | $3.10      | 0                        | 2, 4              |
| `members-with`         | 12.3 min | $5.01      | 1 from Docmost, not kept | 2, 1              |

What we take from it:

- With Kesai the finished screens had fewer defects. `members-without`, for one, scrolls sideways on a
  tablet: at 768px the page is 954px wide.
- It wasn't faster or cheaper. Reading references, adapting parts and checking twice takes time.
- Real parts made the bigger difference on the dashboard: a world map, a stacked chart and a date
  range picker that nobody had to write. On the Members page the agent installed one part, read it,
  and then wrote its own.
- One build per cell is a story, not a study. To ask people which they would ship, put the packed
  builds in `<run>/with/<brief>.html` and `<run>/without/<brief>.html` and run `bun run human-set`.

## The run on kesai.dev/design

`dashboard-with`: 1,109,647 ms from the prompt to the answer, 161 turns, $6.26.

1. **Studied.** `find_references` returned Umami's "Website overview" and Formbricks' "Survey summary".
   The four notes on the page are Umami's, word for word.
2. **Installed.** Six `get_build_kit` calls, then one `npx shadcn@latest add` with seven parts from
   Umami v3.5.1, all MIT: metrics bar, pages table, world map, pageviews chart, date filter, website
   switcher and date range.
3. **Checked.** The first `check_design` found ten things (6 fail, 4 warn) over six viewport and theme
   combinations. The second found none. Two of the ten were kept as exceptions the agent wrote down:
   amber always marks a drop, and two tables name their columns in a header row.

| Found                                                       | Measured                          | After                        |
| ----------------------------------------------------------- | --------------------------------- | ---------------------------- |
| Page scrolls sideways on a phone                            | 136px too wide at 390px           | fits                         |
| Text covered by another element (the same hidden table)     | 38 labels                         | none                         |
| Controls too small to tap                                   | 10 under 44px                     | 44px or taller               |
| Digits of different widths                                  | 36 of 156 numbers lined up        | all of them                  |
| Status dot without a label                                  | 1, pulsing                        | a still dot beside its words |
| Corners off the plan                                        | 10px, planned 8px                 | 8px                          |
| The same comparison said again                              | 10 times                          | once                         |
| Font not named as planned                                   | "Geist Variable", planned "Geist" | the plan, corrected          |

The first two were Kesai's fault: a visually hidden table in two of the parts took up real space. The
agent worked around it, and both parts have been fixed since.

## Files

- `dashboard/`: what the agent wrote (`App.tsx`, `data.ts`, `kelpline.tsx`, `index.css`), and
  `parts.diff`, what it changed in the seven parts to make them Kelpline's.
- `apps/web/public/media/design/builds/2026-12-29/`: the finished apps in one file each, packed with
  `bun run publish-app` in `tools/design`. `dashboard.html` runs on kesai.dev/design and
  kesai.dev/skill, `members.html` (the `members-with` build) on kesai.dev/skill.
- `apps/web/public/media/run/`: the pictures on the page. `parts-*` are the seven parts as they
  install, in Umami's look, laid out on one canvas. `built-*` is the finished app. `first-*` and
  `checked-*` are the app before the first check and after the last. `umami-*` is the reference screen.
  `members-*` is the finished Members page.
