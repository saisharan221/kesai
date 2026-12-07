# Clean-room log: Plane kits

Plane (makeplane/plane v1.5.1, commit cefbcbce836f3b7519d09dd147baa125647d9a86) is AGPL-3.0-only.
Its kits are MIT and must not contain Plane code, so each one is written by a builder agent that
never saw Plane's source, from a spec written by the teardown agent that did.

| Who | Saw | Wrote |
| --- | --- | --- |
| Teardown agent (thread `t3/teardown-plane`) | Plane source at the pinned commit in `~/.cache/kesai-sites/plane` (read-only, to self-host, tag sources and find source links); the running app; captures and measured styles | `specs/plane/*.md` (prose and tables, no code, no Plane identifiers), kit records, proof demos wiring, this log |
| Builder agents (one per kit, separate worktree) | The spec for their part and the screenshots it names; the repo's kit conventions (`tools/kits/items/twenty/command-menu`) and shadcn. Not Plane's source, not npm package contents of Plane, not `~/.cache/kesai-sites`, not `selfhost/plane` or `evidence/` | `items/plane/<part>/*` and a demo component, pushed to `t3/kit-plane-<part>` |

## How the specs were written

Each spec's values come from the running app: computed styles read in the browser
(`[M]`), the captured screenshots (`[S]`), and driving the UI with keyboard and mouse (`[O]`).
Source files were opened only to set up the self-host, to stamp source tags, and to choose the
source link shown on the part page; no structure, names or code from them went into a spec.

## Builders

| Part | Spec | Builder branch | Notes |
| --- | --- | --- | --- |
| state-select | `specs/plane/state-select.md` | `t3/kit-plane-state-select` | |
