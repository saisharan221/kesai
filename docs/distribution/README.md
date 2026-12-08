# Distribution kit

This kit has the copy, facts, assets and listing targets for getting Kesai (kesai.dev and the MCP server) into directories, registries, skills indexes and awesome-lists. Everything here is meant to be pasted as is. Before reusing a number, check it again on the live site; the "Facts" list says where each one comes from.

## Facts (checked on the live site, 2026-12-08)

| Fact                  | Value                                                                                                                                                                                                      | Source                                     |
| --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| Libraries indexed     | 652 ("600+" in copy)                                                                                                                                                                                       | kesai.dev home                             |
| Live previews         | 1,586                                                                                                                                                                                                      | kesai.dev home                             |
| Component comparisons | 40 types                                                                                                                                                                                                   | kesai.dev home ("All 40 comparisons")      |
| Button compare        | 64 libraries                                                                                                                                                                                               | kesai.dev/compare/button                   |
| Date picker compare   | 33 libraries                                                                                                                                                                                               | kesai.dev/compare/date-picker              |
| AI-UI tells           | 30 (28 measured on the rendered page, 2 judged on a screenshot)                                                                                                                                            | kesai.dev/design/tells                     |
| MCP endpoint          | `https://mcp.kesai.dev/mcp`, Streamable HTTP, free Clerk OAuth 2.1 sign-in, no API key                                                                                                                     | README, kesai.dev/auth.md                  |
| MCP tools             | search_components, compare_components, get_component_source, list_libraries, get_library, get_shortlist, get_site, find_components_like, find_references, get_design_playbook, check_design, send_feedback | kesai.dev/.well-known/mcp/server-card.json |
| Licence               | MIT (indexed component code keeps its upstream licence)                                                                                                                                                    | LICENSE                                    |

Don't claim these until they ship: open-source product teardowns (PR #78), landing sections and `start_build` (PR #156). `/sites` (real product UI such as Grafana, GitLab and Plausible) is live and can be mentioned.

## Copy

**Name:** Kesai

**One-liner (≤60 chars):** Build UI with real components, not AI defaults

**Tagline (≤100 chars, also the MCP Registry description):** Build UI with real components: references, live library compare, install source, rendered-page audit

**Short description (≤200 chars):**
Kesai gives coding agents real UI references and live, measured comparisons of components from 600+ open-source libraries, then audits the rendered page for the tells of AI-generated UI.

**Long description (~120 words):**
Generated UI looks the same everywhere because agents design from memory. Kesai is a remote MCP server and website that makes the agent build UI end to end with real components. It starts from a brief and pulls real shipped screens as references. It commits to specs with a reason for each value. Then it compares and installs actual library components, with measured gzip size, the primitive each is built on (Radix UI, Base UI, React Aria, Ark UI), licence and install command. It renders every state, and finally `check_design` audits the rendered page for 30 tells of AI-generated UI and for drift from the specs. On kesai.dev you can compare the same component from 600+ libraries live, side by side (for example 64 button libraries and 33 date pickers). The MCP sign-in is free, with no API key.

**How it differs** (for forms that ask): reference tools such as ThinkUI, and reference-plus-PR-gate tools such as Uizze, stop at inspiration or review. Kesai runs the whole loop and ends in real, installed library components, with source and credit, checked on the rendered page.

**Install lines:**

- Claude Code: `claude mcp add --transport http kesai https://mcp.kesai.dev/mcp`
- Claude Code plugin (skill + MCP): `/plugin marketplace add saisharan221/kesai` then `/plugin install kesai@kesai`
- Agent skill (any agent): `npx skills add saisharan221/kesai`
- Codex: `codex mcp add kesai --url https://mcp.kesai.dev/mcp`
- Cursor / Windsurf / Claude Desktop: `{"mcpServers":{"kesai":{"type":"http","url":"https://mcp.kesai.dev/mcp"}}}`
- VS Code: `{"servers":{"kesai":{"type":"http","url":"https://mcp.kesai.dev/mcp"}}}`

**Tags / categories:** mcp, remote-mcp, ui, design, design-systems, components, react, shadcn, tailwind, ai-slop, frontend, developer-tools, claude-code, cursor, agent-skills

**Links:** site https://kesai.dev · MCP https://mcp.kesai.dev/mcp · repo https://github.com/saisharan221/kesai · tells https://kesai.dev/design/tells · auth https://kesai.dev/auth.md · server card https://kesai.dev/.well-known/mcp/server-card.json

**Attribution:** use `?ref=<place>` on every link we control, e.g. `https://kesai.dev/?ref=producthunt`, `?ref=hn`, `?ref=glama`, `?ref=awesome-mcp`. PostHog records `ref` like a UTM param.

## Assets

Real screenshots of kesai.dev, dark theme, 1440×900 at 2×, WebP, taken 2026-12-08 (`screenshots/`):

| File                            | Use                                                                     |
| ------------------------------- | ----------------------------------------------------------------------- |
| `home.webp`                     | Product Hunt gallery #1, directory hero                                 |
| `compare-date-picker.webp`      | Shows the live side-by-side compare                                     |
| `compare-button.webp`           | Second compare example                                                  |
| `design-tells.webp`             | "AI slop" lists: AI default vs fix                                      |
| `design-workflow.webp`          | MCP / agent directories                                                 |
| `../../.claude-plugin/icon.png` | 512×512 icon (the favicon mark) for directories that need a square logo |

There are also `docs/assets/hero-*.webp` and `compare-*.webp` (light and dark) for the README. Don't make AI-template marketing visuals. For video, use a plain screen recording of `/compare/date-picker` (toggle phone/dark), then `/design/tells`.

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
