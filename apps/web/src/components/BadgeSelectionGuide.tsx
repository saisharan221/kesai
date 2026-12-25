const exampleLink =
  "text-fg underline decoration-line-strong underline-offset-4 hover:decoration-accent";

/** Server-rendered guidance below the badge gallery; no new client state or requests. */
export function BadgeSelectionGuide() {
  return (
    <div id="badge-selection-guide" className="mt-6 space-y-6">
      <p>
        Browse React badge components across libraries on Kesai, then compare their live previews
        side by side. Start with the badge's job: a status label, an unread indicator, a removable
        tag, or a color-coded category. Similar-looking badges can have different behavior and
        dependencies.
      </p>
      <div>
        <h3 className="mb-3 font-semibold text-fg">Choose a badge by its job</h3>
        <ul className="list-disc space-y-3 pl-5">
          <li>
            <strong className="font-medium text-fg">Status labels.</strong> Start with{" "}
            <a href="/c/siteplane/badge-demo" className={exampleLink}>
              Siteplane UI's Draft status badge
            </a>{" "}
            for a compact state label. Keep meaningful status text visible rather than relying on
            color alone.
          </li>
          <li>
            <strong className="font-medium text-fg">Unread indicators.</strong> Inspect{" "}
            <a href="/c/ns-ui/badge-unread-tarnish" className={exampleLink}>
              ns-ui's Badge Unread Tarnish
            </a>
            , whose documented appearance changes with activity age. An unread indicator is not
            necessarily a numeric notification counter.
          </li>
          <li>
            <strong className="font-medium text-fg">Removable tags.</strong> Explore{" "}
            <a href="/c/uiable/badge-closable" className={exampleLink}>
              uiable's Badge Closable
            </a>{" "}
            when users need to remove a selected item. Check the source and test the remove
            control's keyboard behavior and accessible name before adoption.
          </li>
          <li>
            <strong className="font-medium text-fg">Color-coded categories.</strong> Compare{" "}
            <a href="/c/astryx/example-badge-colors" className={exampleLink}>
              Astryx's Badge Colors
            </a>{" "}
            for groups such as teams, priorities, or topics. Its non-semantic color variants
            distinguish categories; they do not define success, warning, or error states for you.
          </li>
        </ul>
      </div>
      <div>
        <h3 className="mb-3 font-semibold text-fg">Compare before installing</h3>
        <p>
          Open the{" "}
          <a href="/compare/badge" className={exampleLink}>
            side-by-side badge comparison
          </a>{" "}
          to compare default styling. Open each candidate's detail page to inspect its source,
          install command, packages, underlying primitives, and licence. A visual preview is not
          an accessibility or application-compatibility certification. Copied code retains the
          library, author, licence, and source credit.
        </p>
      </div>
      <div>
        <h3 className="mb-3 font-semibold text-fg">Need a notification count?</h3>
        <p>
          Check zero-count visibility, maximum-count overflow, and how the count is announced
          with its parent control. The{" "}
          <a href="https://mui.com/material-ui/react-badge/" className={exampleLink}>
            Material UI badge documentation
          </a>{" "}
          demonstrates these count-specific behaviors. Do not assume every badge in this gallery
          implements them.
        </p>
      </div>
    </div>
  );
}
