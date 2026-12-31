# Six vibe-coded pages, rebuilt with Kesai (31 Dec 2026)

The pages on kesai.dev/design. `pages.tar.gz` holds all 18 as built, with their source and licence notices.

## How it was done

1. **Slop:** Claude Haiku 5.5 built each page from four lazy prompts, one after the other, each in a new
   Claude Code session with no user settings (`<page>/before/prompt-1.txt` to `prompt-4.txt`). The prompts
   ask for this look on purpose: purple glow, glass cards, "make it pop more!!", more widgets, more emoji.
   No flaw was added by hand.
2. **Rebuild:** one new session per page, Claude Opus 5.6, with no user settings, memory, skills or
   project files. Its only MCP server was the public `https://mcp.kesai.dev/mcp`. It got one prompt
   (`<page>/kesai.prompt.txt`), and nobody replied to it or edited the result. `<page>/after-CHANGES.md`
   is the agent's own account, with the components it used and their licences.
3. **Same model:** Haiku got the same prompt, page and MCP (`<page>/same-CHANGES.md`). These aren't
   pictured on the page.
4. **Pictures:** `bun run sites <unpacked pages> <page>...` photographs both pages from top to bottom, up
   to 6,000px.

## Failed checks

| Page | What it is | Product followed | Slop | Opus | Haiku |
|---|---|---|---|---|---|
| sales | Sales dashboard | Umami | 16 | 1 | 0 |
| budget | Budgeting app landing page | Actual Budget | 16 | 4 | 3 |
| support | Support dashboard | Plane | 17 | 2 | 6 |
| notes | Meeting notes landing page | Outline | 16 | 2 | 10 |
| servers | Server dashboard | Helicone | 17 | 1 | 3 |
| deploy | Hosting landing page | Dokploy | 14 | 2 | 5 |

All 18 pages were scored the same way afterwards, with no exceptions: `bun run check <page> --page --mode
website|platform --pattern landing|dashboard --themes light --viewports desktop,phone`. `rescore.json` has each
failed check and what it measured. The agents' own final checks were often cleaner, because an agent can
declare an exception with a reason. "Product followed" is Opus's pick; Haiku picked for itself.

## Earlier tries

- **Same slop, shorter prompt.** The first prompt only said to use Kesai to redesign the page. Opus searched
  references one to three times a page, never fetched a component's source, and gave all six its own style: flat yellow
  or green, a heavy headline, pills, a card on the right. They failed 0 to 2 checks, so the checks did not
  catch it. The prompt here tells the agent to follow one shipped product and use real component code,
  and all six sessions fetched some.
- **A list of habits to avoid.** On `sales` and `deploy` we also tried the new prompt plus a list of those
  habits. The results were much the same, so the shorter prompt was kept.
- **Server dashboard, first rebuild.** It followed Umami, like the sales page, and the two were near twins.
  It was run again with one more sentence asking for a different product.
- **Free website templates** as the starting pages looked too tidy to show the problem. Haiku made the slop
  because Opus's pages from the same prompts looked too good.

## What this doesn't show

- There was no control: neither model was given the rebuild prompt without Kesai.
- The before pages were made to look like this. They aren't a sample of what people build.
- Six pages, one kept run each.
- The products, people and figures are made up. Three products were first given names that real apps may
  use, so they were renamed in the prompts and pages before any rebuild. The agents chose the names
  Deskline and Hostline themselves.
