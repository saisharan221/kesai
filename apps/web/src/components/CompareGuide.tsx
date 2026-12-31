export function CompareGuide() {
  return (
    <section
      className="mt-24 grid gap-x-12 gap-y-6 md:grid-cols-[14rem_1fr]"
      aria-labelledby="compare-guide"
    >
      <h2 id="compare-guide" className="text-xl font-semibold tracking-[-0.025em]">
        How to compare components before installing
      </h2>
      <div className="max-w-2xl space-y-3 text-sm leading-relaxed text-fg-muted">
        <p>
          Start with the same component type: compare buttons with buttons, for example, using the{" "}
          <a
            href="/compare/button"
            className="text-fg underline decoration-line-strong underline-offset-4 transition-colors hover:decoration-accent"
          >
            button comparison
          </a>
          .
        </p>
        <p>
          Preview tiles load on hover or keyboard focus; that loads a demo, not every possible
          component state. Check hover, focus, or disabled behavior only when the demo provides it.
          Desktop in light mode is the default; use Phone and Dark to compare phone and dark
          renderings. The preview gate checks rendering at desktop in light and dark and at phone
          width, but is not an accessibility certification.
        </p>
        <p>
          Before choosing, inspect the files and packages added, the underlying primitive, and the
          upstream licence. Gzip is incremental beyond code shared within that library, not the
          total app bundle cost; see the{" "}
          <a
            href="/about/methodology"
            className="text-fg underline decoration-line-strong underline-offset-4 transition-colors hover:decoration-accent"
          >
            measurement methodology
          </a>
          . Choose the exact item before agent integration, retain source, author, and licence
          attribution, then test keyboard, form, and focus behavior in your actual app. See the{" "}
          <a
            href="/blog/ai-agent-workflow-component-search-attributed-implementation"
            className="text-fg underline decoration-line-strong underline-offset-4 transition-colors hover:decoration-accent"
          >
            attributed MCP workflow
          </a>
          .
        </p>
      </div>
    </section>
  );
}
