# Six vibe-coded pages, redesigned with Kesai (31 Dec 2026)

The pages on kesai.dev/design.

## How it was done

1. **Slop:** Claude Haiku 5.5 built each page from four lazy prompts, one after the other, each in a new
   Claude Code session with no user settings (`<page>/before/prompt-1.txt` to `prompt-4.txt`). The prompts
   ask for this look on purpose: purple glow, glass cards, "make it pop more!!", more widgets, more emoji.
   No flaw was added by hand.
2. **Redesign:** one new session per page, Claude Opus 5.6, with no user settings, memory, skills or
   project files. Its only MCP server was the public `https://mcp.kesai.dev/mcp`. It got one prompt
   (`<page>/kesai.prompt.txt`), and nobody replied to it or edited the result (`<page>/after`).
3. **Same model:** Haiku got the same prompt, page and MCP (`<page>/same`). These aren't pictured on
   the page.
4. **Pictures:** `bun run sites <runDir> <page>...` photographs both pages from top to bottom, up to 6,000px.

## Failed checks

| Page | What it is | In the Opus session, first → last | Ours: slop | Ours: Opus | Ours: Haiku |
|---|---|---|---|---|---|
| deploy | Hosting landing page | 15 → 0 | 14 | 1 | 3 |
| sales | Sales dashboard | 16 → 0 | 16 | 0 | 0 |
| budget | Budgeting app landing page | 15 → 0 | 16 | 1 | 4 |
| support | Support dashboard | 17 → 0 | 17 | 0 | 5 |
| notes | Meeting notes landing page | 17 → 0 | 16 | 2 | 0 |
| servers | Server dashboard | 18 → 0 | 17 | 0 | 3 |

**In the session** is what `check_design` returned to the agent on the page it was given and on the last
version it checked (`after/kesai-checks.json`). The page shows these. `CHANGES.md` is the agent's own account.

**Ours** scores all 18 pages the same way afterwards, with no exceptions: `bun run check <page> --page --mode
website|platform --pattern landing|dashboard --themes light --viewports desktop,phone`. `rescore.json` names
each failed check. Haiku's own final checks (`same/kesai-checks.json`) skipped many checks, some of them most
of the list, so use this column for Haiku.

The products, people and figures are made up. Three products were first given names that real apps may use,
so they were renamed in the prompts and pages before the redesigns kept here.

## What this doesn't show

- There was no control: neither model was given the redesign prompt without Kesai.
- The before pages were made to look like this. They aren't a sample of what people build.
- Agents can declare an exception with a reason, and some did (see each `CHANGES.md`). That's why some
  Opus pages with 0 in their session fail one or two checks in ours.
- Some agents made small edits after their last check.
- Six pages, one run each. An earlier set made from free website templates was set aside, because its
  starting points looked too tidy to show the problem. Haiku was chosen for the slop over Opus because
  Opus's pages from the same prompts looked too good.
