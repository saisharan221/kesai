# Twenty, self-hosted for Kesai captures

Twenty (open-source CRM) built **from source** at a pinned release, run in Docker on this machine,
seeded with fictional data, and captured with the `self-hosted` capture method. Local capture
tooling only: nothing here is deployed, and nothing is sent back to Twenty.

```bash
tools/sites/selfhost/twenty/up.sh            # clone + verify, build, start, seed  → http://localhost:3020
tools/sites/selfhost/twenty/up.sh --rebuild  # force a fresh image build
tools/sites/selfhost/twenty/up.sh --down     # stop, keep data      (--reset also drops the volumes)
```

First build takes ~15–25 minutes and needs ~10 GB of disk.

## Pinned version

`twenty.lock.json`: repo, release tag and commit SHA. `up.sh` refuses to build if the checkout
(`$TWENTY_SRC`, default `~/.cache/kesai-sites/twenty`) is at any other commit.

|                   |                                                                                                                                                                                                                                                  |
| ----------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Tag               | `twenty/v2.68.1`                                                                                                                                                                                                                                 |
| Commit            | [`39f1800726f42361ac719098c9e96965cf490047`](https://github.com/twentyhq/twenty/tree/39f1800726f42361ac719098c9e96965cf490047)                                                                                                                   |
| Licence           | `AGPL-3.0-only` for the app (`twenty-front`, `twenty-server`), with a Section 7 additional permission; `/* @license Enterprise */` files are commercial; `twenty-ui`, `twenty-shared` and the SDKs are MIT. See `licenceNotes` in the lock file. |
| Production parity | `https://api.twenty.com/client-config` reported `appVersion: "v2.68.1"` on 2026-12-06: Twenty Cloud ran this same release.                                                                                                                       |

AGPL: we link to source at the pinned commit and never copy Twenty code into Kesai.

## How it is built

1. `overlay/apply.sh` adds the **source-tag overlay** to the local checkout (never committed
   there, never upstreamed): Twenty's own `vite.config.ts` in `twenty-front` and `twenty-ui` is
   renamed to `vite.upstream.config.ts` and wrapped by `overlay/vite.config.ts`, which puts
   `../shared/kesai-source-tags.mjs` first in the plugin list. Everything else is upstream, unchanged.
2. The **upstream Dockerfile** builds target `twenty-server`, then `twenty` (one after the other:
   running both at once starved `lingui extract` of its workers and failed the build).
3. `compose.yml` runs server, worker, Postgres 16 and Redis 7, bound to `127.0.0.1` only, with
   telemetry and billing off. `.env` holds random local secrets, generated once (gitignored).

### Source tags

`kesai-source-tags.mjs` is a Vite `pre` transform (TypeScript's parser, no other dependencies).
React 19 dropped `_debugSource`, so the location is baked in at build time. Every JSX **host
element** (`<div>`, `<button>`, and wyw/linaria `<StyledFoo>` elements, which render one host
element) gets:

```html
<div data-kesai-src="packages/twenty-front/src/modules/…/Foo.tsx:42"
     data-kesai-component="Foo"
     data-kesai-el="StyledFoo">   <!-- styled elements only -->
```

The line is the opening `<` in the original file (the transform runs before any other). Composite
components (`<Button>`) are not tagged: their own host elements carry their own location. Captures
read the tag and re-open the file at that line to confirm it (`src/teardown.ts` → `sourceOf`).

## Seed data

`seed/seed.ts` (idempotent; `up.sh` runs it): one fictional user, **Avery Quinn**
(`avery.quinn@example.com`, a reserved domain) in the workspace **Northstar Demo**. The random
password and an API key live in `.state/account.json` (gitignored). Then, via the REST and
metadata APIs, each looked up by name before being created:

- 12 companies, 16 people, 14 opportunities across all five stages, 5 notes, 6 tasks
  (`seed/data.ts`, every name invented, domains on `.example` so no logo or site is ever fetched)
- 2 custom views: Companies › _Ideal customers, by size_ (filter + sort) and Opportunities ›
  _Big deals_ (kanban by stage, amount ≥ €100k)

## Capturing

`../../src/selfhost.ts` implements `captureMethod: "self-hosted"`: loopback URLs only (checked on
every navigation and after redirects), and the session comes from `session.ts`, which signs in
through the real sign-in screen with the seeded account. Public-site rules are unchanged.

```bash
cd tools/sites
bun run selfhost/twenty/parts/command-menu.ts     # reference part: every state, keyboard, axe, specs
```

## Memory

Twenty's frontend build asks Node for 8 GiB of heap. The Docker VM here has ~8 GB; if the build is
killed (exit 137 / "JavaScript heap out of memory"), raise Docker Desktop's memory to 12–14 GB
(Settings → Resources) rather than lowering the heap.
