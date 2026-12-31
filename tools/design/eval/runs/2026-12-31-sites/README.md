# Five template sites, redesigned with Kesai (31 Dec 2026)

The before and after pages on kesai.dev/design.

## How it was done

1. **Start:** a free template, filled in for a business we made up. Claude Sonnet 5.6 put the facts into
   the template and was told to leave its design alone (`<site>/fill.prompt.txt`). Claude
   wrote the docs in Markdown, and MkDocs built them.
2. **Redesign:** one new Claude Code session per site, Claude Opus 5.6, with no user settings, memory,
   skills or project files. Its only MCP server was the public `https://mcp.kesai.dev/mcp`. It got one
   prompt (`<site>/kesai.prompt.txt`), and nobody replied to it or edited the result.
3. **Pictures:** `bun run sites <runDir> <site>...` photographs both pages from top to bottom.

| Site | Template | Failed checks, first → last | Warnings, first → last |
|---|---|---|---|
| saas | Start Bootstrap New Age `5f61977` | 4 → 0 | 6 → 0 |
| invoicing | Start Bootstrap Landing Page `247a46a` | 1 → 0 | 3 → 3 |
| restaurant | Start Bootstrap Business Casual `b6f9289` | 3 → 0 | 7 → 0 |
| docs | MkDocs 1.6.1 default theme | 4 → 0 | 8 → 0 |
| shop | Start Bootstrap Shop Item `7eee616` | 1 → 0 | 3 → 0 |

The Start Bootstrap templates are MIT. MkDocs is BSD-2-Clause. The counts are what `check_design`
returned to the agent in its session, on the page it was given and on the last version it checked
(`<site>/kesai-checks.json`). `<site>/CHANGES.md` is the agent's own account. The HTML is here to read;
the templates' stylesheets, scripts and pictures aren't copied in.

Photos, all CC0 from StockSnap: [dining room](https://stocksnap.io/photo/places-restaurant-P8Q51D175I),
[making pasta](https://stocksnap.io/photo/pasta-flour-I4MIIMHZ5M),
[rigatoni](https://stocksnap.io/photo/penne-pasta-9LX5SD7P96),
[spaghetti](https://stocksnap.io/photo/food-pasta-K5SKTOQN0U),
[plated main](https://stocksnap.io/photo/restaurant-food-47E77904CB),
[satchel and laptop](https://stocksnap.io/photo/guy-man-YK0PRWX6MC),
[satchel, carried](https://stocksnap.io/photo/guy-man-AW1I0L8YDZ). The invoicing photos came with its
template.

## What this doesn't show

- There was no control: the same prompt wasn't run without Kesai, so the model's share is unknown.
- Agents can declare an exception with a reason, and some did (see each `CHANGES.md`). Scored again
  without those exceptions, some of the after pages fail a check.
- The saas and invoicing agents made small changes after their last check.
- Two starts were set aside. A first set of pages, built by Opus 5.6 from plain prompts, was already
  strong before Kesai. A sixth site, a photographer's portfolio, ran the same way and was dropped to make
  room for a second SaaS page.
- Five sites, one run each.
