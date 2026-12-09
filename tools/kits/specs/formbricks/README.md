# Common rules for every Formbricks kit spec

Reference: Formbricks 6.2.4 (commit f627af90b725a9d476249a957a7ae88ab34d6a96), self-hosted, 1440 wide,
light only. These specs describe behaviour and look, never source. Builders write MIT code from scratch.

- **[M]** values are computed styles from the running app. Screenshots of each state:
  `tools/sites/content/formbricks/<screen>.<part>.<state>.light.webp` (only the part's box is
  meaningful; the rest is flattened). `tools/sites/content/formbricks/site.json` holds each part's
  `box` (fractions of the screenshot) which includes 8px padding around the part.
- Font: Inter, then system-ui. Text is **not** antialiased: set `-webkit-font-smoothing: auto`.
- Slate palette: text #0f172a/#314158, muted #62748e, borders #e2e8f0/#cbd5e1, page #f8fafc.
  Brand accent teal (#14b8a6-like, used for the active tab underline).
- No dark mode in the product: ship light only.
- Icons: lucide-react.
- The demo canvas must be sized so the part has exactly the measured width, with the same
  page colour around it as the screenshot.
