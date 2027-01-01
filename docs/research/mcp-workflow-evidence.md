# MCP workflow evidence and existing-guide refresh

## Scope and evidence status

This change supports an update to the existing guide, not another introductory article:
https://kesai.dev/blog/ai-agent-workflow-component-search-attributed-implementation

The published guide checked December 25, 2026 uses illustrative examples. Do not relabel them as a tested live session based on these files alone. This PR introduces a reproducible capture and negative tests. No production catalog capture, local application installation, browser behavior test, or accessibility test has been completed by creating this PR.

The supported sequence is defined in `apps/mcp/src/server.ts`:

1. `search_components` accepts `type`, `licenceClass`, and `maxSizeKb`.
2. `compare_components` accepts `type`, `adapter`, and `limit`, **not licence or size filters**.
3. `get_component_source` returns attribution, install instructions and source. A successful tool response can still have `source: null`, or truncated source. Neither is complete retrieval evidence.

The collector requires an explicitly chosen ID present in both search and comparison. It rechecks exact MIT licence, OSI class and measured gzip size of at most 5 KB. OSI class alone does not mean MIT, and missing size is not zero. A catalog gzip measurement is not the total increase in an application's production bundle, nor an accessibility or performance guarantee.

## Run deterministic integration evidence

From the repository root, with the Bun version in `package.json`:

```sh
bun install --frozen-lockfile
bun test apps/mcp/src/workflow-evidence.test.ts
bun apps/mcp/src/workflow-capture.ts --fixture
```

The fixture uses the existing in-memory catalog, fake preview source, real Hono app and MCP SDK HTTP transport. Its `shadcn/dialog` source is a stub, not a functional dialog implementation. The artifact is explicitly marked `deterministic-fixture-not-live-catalog`. Never use fixture measurements, timestamps or source as production claims. CI uploads the fixture JSON on a successful run; a workflow file alone is not evidence that the run passed.

## Capture the authenticated hosted workflow

First use a supported signed-in client, such as the [Claude Code setup](https://kesai.dev/docs/claude-code) or [Cursor setup](https://kesai.dev/docs/cursor), to review a real result and choose its ID. The CLI does not perform an OAuth browser login or read another client's credential store.

Set `KESAI_MCP_TOKEN` in your local environment using your approved credential process. Do not commit it, paste it into an issue, pass it on the command line or place it in a pull-request workflow. Set `KESAI_COMPONENT_ID` to the chosen real ID, then run:

```sh
bun apps/mcp/src/workflow-capture.ts --live
```

The endpoint is fixed to `https://mcp.kesai.dev/mcp`; redirects are rejected. Live mode never falls back to fixtures. It records capture time, harness client version, Bun version, server identity, tool names, exact requests and structured responses, including complete credited source. It never executes the install command or retrieved source. Only share reviewed public catalog material; the collector deliberately does not serialize tokens, account identities, environment dumps or request headers.

Success proves constrained discovery, comparison membership and complete credited source retrieval for that session. It does **not** prove the component installs, renders correctly, is accessible, or is best for the task. On error, no new report is written; an old report at the same path remains old, so always inspect its `capturedAt` and `evidenceKind`.

## Finish implementation verification before making a tested-app claim

Use a throwaway React app. Review source and dependencies before executing them. Record the app's framework, React, client and tool versions, the selected ID, exact dependency and install commands, the files copied, and preserved upstream attribution. Attach actual typecheck and production-build outputs, plus desktop/mobile screenshots and keyboard interaction results for open, close, focus trapping, Escape and focus return. Run an accessibility check and record its coverage and remaining manual checks. An installation command returned by the server is not an executed installation.

## Proposed replacement for the guide's illustrative walkthrough

Keep the existing guide and canonical URL. After a successful **live** capture and app verification, replace only its illustrative walkthrough with:

- A direct task statement: find an MIT-licensed dialog with a measured catalog gzip size at most 5 KB, compare it, retrieve credited source and verify it in a named React app.
- Capture date, exact coding-client version, repository revision and app environment.
- The three actual requests from `steps[].request`, the returned IDs and concise response excerpts, and links copied from the real `kesaiUrl` values. Do not invent identifiers or cite fixture URLs.
- Why the chosen implementation meets the constraints, what its size measure excludes, and why it was chosen over the other returned candidates.
- Source availability, attribution, executed install/build commands and verified behavior, with failures and limits stated directly.
- Links to the existing authentication, tool-reference and troubleshooting documentation.

Do not publish a success narrative, fill-in placeholders, fixture transcript or guessed screenshots while that evidence is missing. The blog is supplied by Webflow, not this repository's source files; this PR does not edit or publish the CMS item.

## Discovery objective and measurement

The target reader question is: "Which MCP servers help coding assistants discover React UI components?" The December 25 research discussion reported omissions in ChatGPT, Gemini and Google AI Overviews. This is a hypothesis for an evidence-led refresh, not causal proof that missing transcripts caused those omissions. Recheck current tracked answers before using those observations as a new baseline.

After the guide is actually updated, keep that same prompt and inspect each platform's mentions and exact cited URLs separately. Record publication and observation dates. Do not count several links in one answer as several recommendations or attribute all movement to this change. No timetable or increase in AI mentions is guaranteed.
