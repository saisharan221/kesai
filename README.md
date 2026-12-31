<div align="center">

<h1>Kesai</h1>

<p><strong>Real product UI for your coding agent</strong></p>

<p>
  <a href="https://github.com/saisharan221/kesai/actions/workflows/ci.yml">
    <img alt="CI" src="https://img.shields.io/github/actions/workflow/status/saisharan221/kesai/ci.yml?branch=main&label=CI&style=flat-square&logo=githubactions&logoColor=white" />
  </a>
  <a href="https://github.com/saisharan221/kesai/actions/workflows/codeql.yml">
    <img alt="CodeQL" src="https://img.shields.io/github/actions/workflow/status/saisharan221/kesai/codeql.yml?branch=main&label=CodeQL&style=flat-square&logo=github&logoColor=white" />
  </a>
  <a href="https://securityscorecards.dev/viewer/?uri=github.com/saisharan221/kesai">
    <img alt="OpenSSF Scorecard" src="https://api.securityscorecards.dev/projects/github.com/saisharan221/kesai/badge?style=flat-square" />
  </a>
  <a href="https://github.com/saisharan221/kesai/actions/workflows/uptime.yml">
    <img alt="Uptime" src="https://img.shields.io/github/actions/workflow/status/saisharan221/kesai/uptime.yml?branch=main&label=Uptime&style=flat-square" />
  </a>
  <a href="./LICENSE">
    <img alt="MIT licence" src="https://img.shields.io/badge/licence-MIT-22c55e?style=flat-square" />
  </a>
</p>

<p>
  <a href="https://kesai.dev"><strong>Website</strong></a>
  &nbsp;&nbsp;&nbsp;
  <a href="https://kesai.dev/design">How it works</a>
  &nbsp;&nbsp;&nbsp;
  <a href="https://kesai.dev/docs">Docs</a>
  &nbsp;&nbsp;&nbsp;
  <a href="https://kesai.dev/compare">Compare components</a>
  &nbsp;&nbsp;&nbsp;
  <a href="https://kesai.dev/changelog">Changelog</a>
</p>

<a href="https://kesai.dev">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/assets/hero-dark.webp" />
    <source media="(prefers-color-scheme: light)" srcset="./docs/assets/hero-light.webp" />
    <img alt="The Kesai homepage: the page is cut open onto a landscape of real product screens, with an example app in front of it" src="./docs/assets/hero-dark.webp" width="100%" />
  </picture>
</a>

</div>

<br />

Kesai shows a coding agent how shipped products solve a screen, gives it the code to build with, and checks the finished page for signs of AI slop. It also compares open-source component libraries, live and side by side. It is free and open source, and works as an MCP server and as a skill.

## Connect your agent

The quickest way is to ask the agent. Paste this into Claude Code, Cursor, Codex or any other coding agent:

```text
Read https://kesai.dev/llms.txt and set up Kesai for this project.
```

Or add the MCP server yourself. It runs at `https://mcp.kesai.dev/mcp` and needs no account or API key.

<p>
  <a href="https://cursor.com/install-mcp?name=kesai&config=eyJ1cmwiOiJodHRwczovL21jcC5rZXNhaS5kZXYvbWNwIn0%3D"><img alt="Add to Cursor" src="https://cursor.com/deeplink/mcp-install-dark.svg" height="32" /></a>
  &nbsp;
  <a href="https://insiders.vscode.dev/redirect/mcp/install?name=kesai&config=%7B%22type%22%3A%22http%22%2C%22url%22%3A%22https%3A%2F%2Fmcp.kesai.dev%2Fmcp%22%7D"><img alt="Install in VS Code" src="https://img.shields.io/badge/VS_Code-Install_Kesai_MCP-0098FF?style=flat-square&logo=visualstudiocode&logoColor=white" height="32" /></a>
  &nbsp;
  <a href="https://skills.sh/saisharan221/kesai"><img alt="Installs on skills.sh" src="https://skills.sh/b/saisharan221/kesai" height="32" /></a>
</p>

**Claude Code**

```bash
claude mcp add --transport http kesai https://mcp.kesai.dev/mcp
```

As a plugin, with the server and the skill in one:

```bash
/plugin marketplace add saisharan221/kesai
/plugin install kesai@kesai
```

**The skill, for any agent.** It carries the method and the 30 signs of AI slop, and works with or without the server. [Read every file](https://kesai.dev/skill) before you add it:

```bash
npx skills add saisharan221/kesai
```

<details>
<summary><strong>Codex, Cursor, VS Code, Claude Desktop and Antigravity</strong></summary>

<br />

**Codex**

```bash
codex mcp add kesai --url https://mcp.kesai.dev/mcp
```

**Cursor** (`.cursor/mcp.json`)

```json
{
  "mcpServers": {
    "kesai": {
      "url": "https://mcp.kesai.dev/mcp"
    }
  }
}
```

**VS Code** (`.vscode/mcp.json`)

```json
{
  "servers": {
    "kesai": {
      "type": "http",
      "url": "https://mcp.kesai.dev/mcp"
    }
  }
}
```

**Claude Desktop:** open Settings, then Connectors, choose "Add custom connector" and paste `https://mcp.kesai.dev/mcp`.

**Antigravity**

```bash
agy mcp add kesai https://mcp.kesai.dev/mcp
```

[Kiro, OpenCode and the rest](https://kesai.dev/docs) have their own guides. Agents without a browser can [register themselves](https://kesai.dev/auth.md). Registries find the server in [`server.json`](server.json) and in its [server card](https://kesai.dev/.well-known/mcp/server-card.json).

</details>

## What it gets

**Screens to study.** Real screens from products such as Umami, Cal.com and Twenty, with their measured type, spacing and colours, and notes on why they work.

**Parts to install.** Tables, filters, charts, boards and calendars from those products, running and ready to add with one `shadcn` command. Where a product's licence allows it, a part is the product's own code. Otherwise it is written from scratch to behave the same way. Every part names its licence. A person signs off each one before it opens on [kesai.dev/sites](https://kesai.dev/sites).

**Components side by side.** More than 40 component types, live from more than 120 open-source libraries, with measured size, the primitive each is built on, its licence and its install command. The catalogue lists over 700 libraries.

**A check on the finished page.** 92 checks on what the browser really rendered: 30 signs of AI slop, accessibility basics, and drift from the sizes and colours the agent committed to. Each finding comes with its fix.

<div align="center">
  <a href="https://kesai.dev/compare/calendar">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="./docs/assets/compare-dark.webp" />
      <source media="(prefers-color-scheme: light)" srcset="./docs/assets/compare-light.webp" />
      <img alt="Calendars from several open-source libraries, live and side by side on kesai.dev" src="./docs/assets/compare-dark.webp" width="100%" />
    </picture>
  </a>
</div>

## MCP tools

| Tool                   | What it does                                                                                 |
| ---------------------- | -------------------------------------------------------------------------------------------- |
| `start_build`          | The way in for any request: a component, a landing page or an app screen                     |
| `get_design_playbook`  | The method, step by step, and a checklist for the screen being built                         |
| `find_references`      | Real product screens for a pattern: measured specs, why they work and the parts in them      |
| `get_design_md`        | A product's design system as `DESIGN.md`, taken from its theme source                        |
| `find_teardown`        | Working parts of real products: tables, filters, charts, command menus, boards, calendars    |
| `get_build_kit`        | One part's install command, files, licence and wiring, and the problems it already fixes     |
| `get_part_dossier`     | One part in full: its states, measurements, keyboard behaviour and source                    |
| `verify_build`         | Checks that the installed part behaves like the published one                                |
| `get_site`             | One product's teardown: its screens, their parts and what each is built with                 |
| `find_components_like` | The open-source components closest to a part of a real product                               |
| `find_sections`        | Landing-page sections of real open-source sites: heroes, bento grids, showcases, footers     |
| `get_section`          | How one section is built: its specs, its source lines and what to change before reuse        |
| `compare_components`   | One component type across libraries: size, primitive, licence, install command               |
| `search_components`    | Finds components by name, type, size, primitive or licence                                   |
| `get_component_source` | A component's source and install command, with its licence and credit                        |
| `list_libraries`       | Component libraries with their licence, stars and number of previews                         |
| `get_library`          | One library: its licence, stars and measured components                                      |
| `get_shortlist`        | The components in a shortlist someone shared                                                 |
| `check_design`         | Checks the rendered page for signs of AI slop, accessibility basics and drift from the specs |
| `send_feedback`        | Tells the Kesai team what was missing, wrong or slow                                         |

The server also offers two prompts (`design_ui`, `pick_component`) and resources for the playbook, the audit script, references, comparisons and single components. [The tool reference](https://kesai.dev/docs/tools) has every parameter.

`check_design` needs no access to your code. A small script measures the page in the browser and sends sizes, spacing, colours and short bits of text such as button labels. None of it is kept longer than a day.

## How it is built

```mermaid
flowchart LR
  User["Browser or AI agent"] -->|HTTPS + CSP| Web["apps/web\nTanStack Start Worker\n(kesai.dev)"]
  User -->|Streamable HTTP| MCP["apps/mcp\nHono MCP Worker\n(mcp.kesai.dev)"]
  User -.->|Sandboxed iframe| Previews["Cloudflare R2\nIsolated preview origin\n(previews.kesai.dev)"]

  Web -->|Static assets| Parts["/demo: running parts, sandboxed\n/r: their shadcn registry"]
  Web -->|Hyperdrive\napp schema| DB[("Supabase Postgres\n(Drizzle ORM)")]
  MCP -->|Hyperdrive\napp schema| DB
  MCP -->|Origin-pinned\nbyte-capped fetch| Previews

  CI["GitHub Actions\nCredential-free preview build"] -->|Static bundles\n& thumbnails| Previews
  CI -->|Metadata & metrics| DB
```

| Layer                                           | Technology                                                                                                 |
| ----------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Monorepo and tooling                            | [Bun](https://bun.sh) workspaces, [Turborepo](https://turbo.build), [Biome](https://biomejs.dev)           |
| Website (`apps/web`)                            | [TanStack Start](https://tanstack.com/start) with SSR on Cloudflare Workers, Tailwind CSS 4                |
| MCP server (`apps/mcp`)                         | [Hono](https://hono.dev) and `@modelcontextprotocol/sdk` (Streamable HTTP) on Cloudflare Workers           |
| Database (`packages/db`)                        | Supabase Postgres through [Drizzle ORM](https://orm.drizzle.team) (`app` schema) and Cloudflare Hyperdrive |
| Product parts (`tools/kits`, `tools/kits-demo`) | shadcn registry items, built with Vite and served by the website                                           |
| Library previews (`tools/previews`)             | Isolated Vite and Playwright builds, hosted on Cloudflare R2                                               |
| Sign-in (optional)                              | [Clerk](https://clerk.com) OAuth 2.1; everything runs locally without keys                                 |

### Security

- **Previews run on their own origin.** Third-party component code builds in CI jobs without credentials ([`build-previews.yml`](.github/workflows/build-previews.yml)) and only runs on `https://previews.kesai.dev`, inside sandboxed iframes.
- **Product parts run in a sandbox.** They are served with a `sandbox` content security policy, so they can't reach the site's cookies, storage or pages.
- **The MCP server checks every request.** Strict `Origin` validation, rate limits before the body is read, a 256 KiB body limit, and source fetches that are pinned to one origin and never follow redirects. Signing in is optional; a token that is sent is always verified (Clerk OAuth 2.1, RS256 JWKS).
- **The database is private.** Every table lives in the `app` schema (never `public`) with least-privilege grants and migrations that CI verifies.
- **The supply chain is watched.** CodeQL, dependency review with a copyleft licence gate, OpenSSF Scorecard, Dependabot, and secret scanning with push protection.

[SECURITY.md](SECURITY.md) explains how to report a vulnerability.

## Run it locally

```bash
git clone https://github.com/saisharan221/kesai.git
cd kesai
bun install
cp .env.example .env
bun run dev
```

Then open [http://localhost:3000](http://localhost:3000). Everything in `.env` is optional for looking around. The first start also builds the product parts, so give it a moment.

<details>
<summary><strong>With a local Postgres database</strong></summary>

```bash
# Start a throwaway Postgres 17 container
docker run --name kesai-pg -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=kesai -p 5439:5432 -d postgres:17

# Point .env and apps/web/.dev.vars to it
export DATABASE_URL="postgres://postgres:postgres@127.0.0.1:5439/kesai"
export DIRECT_DATABASE_URL="$DATABASE_URL"

# Apply Drizzle migrations (`app` schema) and ingest a library subset
bun run db:migrate
bun run registry:ingest -- --only=shadcn,magicui,mui
```

</details>

### Commands

| Command                              | What it does                                                                         |
| ------------------------------------ | ------------------------------------------------------------------------------------ |
| `bun run dev`                        | Starts the dev servers                                                               |
| `bun run lint`                       | Biome lint and format check (`bun run lint:fix` fixes)                               |
| `bun run typecheck`                  | Type-checks every package                                                            |
| `bun run test`                       | Runs the tests (`MCP_TEST_DATABASE_URL=…` adds the ones that need a database)        |
| `bun run build`                      | Builds the website and the MCP server for production                                 |
| `bun run db:check`                   | Checks that the SQL migrations match `packages/db/src/schema.ts`                     |
| `bun run db:generate`                | Writes a new SQL migration to `packages/db/drizzle/`                                 |
| `bun run db:migrate`                 | Applies pending migrations (uses `DIRECT_DATABASE_URL`)                              |
| `bun run registry:ingest`            | Reads libraries and components into the database (`--dry-run`, `--only=slug1,slug2`) |
| `bun run previews:build`             | Builds library previews and thumbnails (`--only`, `--adapters`)                      |
| `bun --filter @cc/sites-tool review` | Opens the page where a person approves product parts                                 |
| `bun --filter @cc/sites-tool check`  | Validates the teardown content ([how teardowns are made](tools/sites/README.md))     |

### Where things are

```text
apps/
  web/          The website (kesai.dev)
  mcp/          The remote MCP server (mcp.kesai.dev)
  previews/     The Worker in front of the previews (previews.kesai.dev)
packages/
  core/         Taxonomy, the design playbook and its checks, licence and credit rules
  db/           Drizzle schema, SQL migrations, Postgres client
  ui/           Design tokens, icons and UI primitives
  audit-cli/    The design check as a command
  config/       Validated env and public site config
  tsconfig/     Shared TypeScript configs
skills/
  kesai/        The skill
tools/
  sites/        Teardowns: capture, content, approval, publishing
  kits/         The product parts, as shadcn registry items
  kits-demo/    The app that runs them on the site
  verify/       Compares an installed part with the original
  design/       Builds the skill, runs the design check, benchmarks
  registry/     Library ingest, licences, logos, comparison sets
  previews/     Isolated library previews and thumbnails
```

<details>
<summary><strong>Self-hosting on Cloudflare Workers</strong></summary>

1. Provision a Postgres database (for example Supabase) and apply the migrations with `bun run db:migrate`.
2. Create an R2 bucket for the previews and a Hyperdrive config that points at your Postgres session pooler (port `5432`).
3. Update `routes`, `hyperdrive`, `r2_buckets` and `vars` in [`apps/web/wrangler.jsonc`](apps/web/wrangler.jsonc) and [`apps/mcp/wrangler.jsonc`](apps/mcp/wrangler.jsonc).
4. Deploy with `bun --filter @cc/web deploy` and `bun --filter @cc/mcp deploy`. [`docs/runbook.md`](docs/runbook.md) covers the rest.

</details>

## Contributing

Contributions are welcome: a library to add, a teardown, a better preview, a sharper check. Start with the [contributing guide](CONTRIBUTING.md). [Support](SUPPORT.md) lists where to get help, and the [code of conduct](CODE_OF_CONDUCT.md) applies everywhere.

## Licence

[MIT](LICENSE), &copy; Kesai Contributors. Component source code from other projects keeps its own licence, and Kesai always serves it with the credit that licence asks for.
