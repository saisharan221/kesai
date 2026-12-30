# Distribution kit

This kit has the copy, facts, assets and listing targets for getting Kesai (kesai.dev and the MCP server) into directories, registries, skills indexes and awesome-lists. Everything here is meant to be pasted as is. Before reusing a number, check it again on the live site; the "Facts" list says where each one comes from.

## Facts (checked 2026-12-29)

The counts come from the catalogue as this release shows it. Look at the live site before you quote one.

| Fact                      | Value                                                                                  | Source                        |
| ------------------------- | -------------------------------------------------------------------------------------- | ----------------------------- |
| Signs of AI slop          | 30 (28 measured on the rendered page, 2 judged on a screenshot)                        | kesai.dev/design/tells        |
| Checks on a finished page | 92                                                                                     | kesai.dev/llms.txt            |
| Products taken apart      | 15; only the parts a person has approved are public                                    | kesai.dev/sites               |
| Component comparisons     | 44 types                                                                               | kesai.dev/compare             |
| Live previews             | 1,333 from 129 libraries                                                               | kesai.dev/about               |
| Libraries listed          | 745 ("over 700" in copy)                                                               | kesai.dev/libraries           |
| Date picker comparison    | 31 libraries                                                                           | kesai.dev/compare/date-picker |
| Button comparison         | 24 libraries                                                                           | kesai.dev/compare/button      |
| MCP endpoint              | `https://mcp.kesai.dev/mcp`, Streamable HTTP, free Clerk OAuth 2.1 sign-in, no API key | kesai.dev/auth.md             |
| MCP tools                 | 17, listed with one line each                                                          | kesai.dev/docs/tools          |
| Licence                   | MIT (components from other projects keep their own licence)                            | LICENSE                       |

Don't claim that pages built with Kesai look better: nobody has compared them blind yet. Don't quote a number of installable parts until they show on kesai.dev/sites.

## Copy

The sentences come from [`docs/product-identity.md`](../product-identity.md), which also lists what to keep true.

**Name:** Kesai

**One-liner (≤60 chars):** Real product UI for your coding agent

**Tagline (≤100 chars, also the MCP Registry description):** Real product UI for your coding agent: screens to study, parts to install, checks on the result

**Short description (≤200 chars):**
Kesai gives Claude Code, Cursor and Codex real product UI to build with: screens to learn from, code to install and a check for the AI look. Free MCP and skill.

**Long description (~120 words):**
Coding agents design from memory, so their screens come out looking alike. Kesai gives them something real to work from. The agent studies screens from products people use every day, with measured type, spacing and colours. It installs working parts of those products, such as tables, filters, charts and calendars, with their licence and credit. For everything else it compares components from open-source libraries by size, primitive and licence. Then it checks the page it built for 30 signs of AI slop, accessibility basics and drift from its own specs. Kesai is free and open source, and works as an MCP server and as a skill. The site needs no account. Connecting an agent takes one free sign-in, with no API key.

**How it differs** (for forms that ask): screenshot libraries show an agent what good UI looks like and stop there. Kesai also hands over the code, with its licence, and checks the finished page.

**Install lines:**

- Any agent, as a prompt: `Read https://kesai.dev/llms.txt and set up Kesai for this project.`
- Skill (any agent): `npx skills add saisharan221/kesai`
- Claude Code: `claude mcp add --transport http kesai https://mcp.kesai.dev/mcp`
- Claude Code plugin (skill and MCP): `/plugin marketplace add saisharan221/kesai` then `/plugin install kesai@kesai`
- Codex: `codex mcp add kesai --url https://mcp.kesai.dev/mcp`
- Cursor: `{"mcpServers":{"kesai":{"url":"https://mcp.kesai.dev/mcp"}}}`
- VS Code: `{"servers":{"kesai":{"type":"http","url":"https://mcp.kesai.dev/mcp"}}}`
- Antigravity: `agy mcp add kesai https://mcp.kesai.dev/mcp`
- Claude Desktop: Settings, Connectors, Add custom connector, then `https://mcp.kesai.dev/mcp`

**Tags / categories:** mcp, remote-mcp, agent-skills, claude-code, cursor, codex, ui, design, ai-slop, components, react, shadcn, tailwind, frontend, developer-tools

**Links:** site https://kesai.dev, how it works https://kesai.dev/design, the skill https://kesai.dev/skill, signs of AI slop https://kesai.dev/design/tells, MCP https://mcp.kesai.dev/mcp, repo https://github.com/saisharan221/kesai, sign-in for agents https://kesai.dev/auth.md, server card https://kesai.dev/.well-known/mcp/server-card.json

**Attribution:** use `?ref=<place>` on every link we control, e.g. `https://kesai.dev/?ref=producthunt`, `?ref=hn`, `?ref=glama`, `?ref=awesome-mcp`. PostHog records `ref` like a UTM param.

## Assets

Real screenshots of kesai.dev, dark theme, 1440 wide at 2×, WebP, taken 2026-12-29 and 30 (`screenshots/`):

| File                            | Use                                                                                          |
| ------------------------------- | -------------------------------------------------------------------------------------------- |
| `home.webp`                     | Product Hunt gallery #1, directory hero                                                      |
| `design-workflow.webp`          | One prompt, from the product it studied to the finished dashboard: MCP and agent directories |
| `skill.webp`                    | A page built with the skill, running: skill directories                                      |
| `design-tells.webp`             | The 30 signs of AI slop, drawn next to their fixes: "AI slop" lists                          |
| `compare-calendar.webp`         | The live side-by-side comparison                                                             |
| `compare-data-table.webp`       | A second comparison                                                                          |
| `../../.claude-plugin/icon.png` | 512×512 icon (the favicon mark) for directories that need a square logo                      |

`docs/assets/hero-*.webp` and `compare-*.webp` (light and dark) are the ones in the README. Don't make marketing visuals from an AI template. For video, record the screen: a working part on the homepage, then `/design`, then `/design/tells`.

## Listings, ranked by expected reach

Status as of 2026-12-08: **Kesai is not listed anywhere yet.** "Needs owner" means the owner's own login or a post under their name.

| #   | Place                                                                           | How                                                                            | What's needed                                                                                                                             | Status                                                                                  |
| --- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| 1   | Show HN                                                                         | news.ycombinator.com/submit, "Show HN: Kesai – …" linking `kesai.dev/?ref=hn`  | Title and URL. Owner posts and answers comments. The site works without sign-in.                                                          | Needs owner                                                                             |
| 2   | Product Hunt                                                                    | producthunt.com/posts/new                                                      | Name, tagline, description, thumbnail (icon.png), gallery (screenshots), launch date                                                      | Needs owner                                                                             |
| 3   | Claude Connectors Directory                                                     | claude.ai/directory/manage → Submit → MCP connector                            | Name, one-liner, description, categories, docs URL, **privacy policy URL**, support contact, icon. Tool annotations are already in place. | Blocked on privacy page; needs owner (paid Claude plan)                                 |
| 4   | Official MCP Registry                                                           | `mcp-publisher login github` then `mcp-publisher publish` (uses `server.json`) | Done in this PR (`io.github.saisharan221/kesai`)                                                                                          | Needs owner GitHub device login; GitHub's MCP registry, PulseMCP and Glama read from it |
| 5   | skills.sh                                                                       | Automatic once people run `npx skills add saisharan221/kesai`                  | `skills/kesai/SKILL.md` (this PR)                                                                                                         | Lists itself after merge and first installs                                             |
| 6   | punkpeye/awesome-remote-mcp-servers (5.2k★)                                     | PR; the account must star the repo                                             | Glama connector badge plus a backlink from kesai.dev to the Glama page; one sentence ≤120 chars; CI calls MCP `initialize`                | After Glama                                                                             |
| 7   | Glama (servers + connectors)                                                    | glama.ai/mcp/servers "Add Server"                                              | Repo / URL                                                                                                                                | Needs owner                                                                             |
| 8   | ComposioHQ/awesome-claude-skills (81k★)                                         | PR adding a skill entry                                                        | SKILL.md (this PR)                                                                                                                        | Ready after merge; PR needs owner OK                                                    |
| 9   | hesreallyhim/awesome-claude-code (60k★)                                         | Web issue form, filed by a person                                              | Repo ≥14 days old with ongoing commits, or 100+★. Eligible around 2026-12-14.                                                             | Wait, then owner submits                                                                |
| 10  | brillout/awesome-react-components (49k★)                                        | PR                                                                             | One alphabetical line; must remove one stale entry in the same PR                                                                         | PR needs owner OK                                                                       |
| 11  | mcp.so                                                                          | mcp.so/submit, "Remote Server"                                                 | Name, endpoint                                                                                                                            | Free review queue; needs owner sign-in                                                  |
| 12  | mcpservers.org (feeds wong2/awesome-mcp-servers, 4.4k★)                         | mcpservers.org/submit                                                          | Name, category (Design), short description, link, remote ✓, email                                                                         | Form; needs owner's email                                                               |
| 13  | appcypher/awesome-mcp-servers (5.9k★)                                           | PR, one item                                                                   | Name and short description                                                                                                                | PR needs owner OK                                                                       |
| 14  | jaw9c/awesome-remote-mcp-servers (1.2k★)                                        | PR, table row                                                                  | Name, Category, URL, Auth (OAuth), Maintainer                                                                                             | PR needs owner OK                                                                       |
| 15  | Docker MCP Catalog                                                              | PR to docker/mcp-registry (`type: remote`)                                     | server.yaml, tools.json `[]`, docs URL. Clerk OAuth with Docker's provider is untested.                                                   | Later                                                                                   |
| 16  | birobirobiro/awesome-shadcn-ui (21k★)                                           | awesomeshadcn.dev form or PR                                                   | Only with a shadcn angle ("compare shadcn registry components live")                                                                      | Optional                                                                                |
| 17  | ui-skills.com (ibelick/ui-skills)                                               | Curated by the maintainer; no form                                             | Open an issue or DM to suggest it                                                                                                         | Needs owner                                                                             |
| 18  | claudemarketplaces.com                                                          | /submit (plus a crawler for `.claude-plugin/marketplace.json`)                 | Repo URL                                                                                                                                  | Needs owner                                                                             |
| 19  | aitmpl / claude-code-templates (35k★)                                           | PR per CONTRIBUTING                                                            | MCP and skill entries                                                                                                                     | PR needs owner OK                                                                       |
| 20  | LobeHub MCP                                                                     | "Submit MCP"                                                                   | Unknown                                                                                                                                   | Needs owner                                                                             |
| 21  | DevHunt, Uneed, Peerlist Launchpad, Microlaunch, Fazier, SaaSHub, AlternativeTo | Each site's submit page                                                        | Name, URL, icon, screenshots, tags (copy above)                                                                                           | Needs owner; low effort, lower reach                                                    |
| 22  | There's An AI For That, Futurepedia, Toolify                                    | Paid submissions as far as we know                                             | Same                                                                                                                                      | Optional / paid                                                                         |

**Not available or not eligible:**

- **Smithery:** self-publishing shut down on 2026-10-31 (smithery.ai/future). It is now a curated directory; the route is to email the team.
- **PulseMCP:** submissions are paused; it will import from the official registry.
- **Cline marketplace:** built for repo-installed servers, and the repo looks inactive.
- **shadcn directory:** registries only. Kesai would need to ship a `registry.json`.
- **VoltAgent/awesome-agent-skills:** rejects brand-new skills; try again later.
- **travisvn/awesome-claude-skills:** auto-closes PRs from repos with <10★.

## Blockers to clear first

1. **Privacy policy page** on kesai.dev (the site runs GTM and PostHog behind a consent banner and Clerk sign-in). The Claude directory requires one, so does `privacyPolicyUrl` in the plugin, and so do most launch sites.
2. **Glama listing plus a kesai.dev backlink** to the Glama connector page. Both punkpeye lists check for it.
3. **Stars and age.** Several lists gate on ≥10★, ≥100★ or ≥14 days.
