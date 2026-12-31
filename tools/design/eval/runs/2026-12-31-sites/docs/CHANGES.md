# Changes to index.html

## What Kesai's check flagged on the original

4 fails, 8 warnings, at 1440, 820 and 390px wide.

Fails

- Small text: code was 12px, under the 13px floor.
- Low contrast: 10 text elements, including the sidebar links at 2.6:1.
- Sideways scroll on phone: the config table was 3px too wide.
- Overlapping blocks: 4 pairs. Probably a false alarm from the old page's smooth scrolling during measurement; I saw no overlap in the article.

Warnings

- No clear main action on the first screen.
- Several headings followed by two or more lines of subtext.
- An intro paragraph about 121 characters wide.
- Reading lines up to 90 characters long (limit 75).
- No visuals.
- Text blocks touching the screen edge on phone.
- Uneven section gaps (32px and 36px).
- Install command without a Copy button.

## What I changed

- Replaced the Bootstrap theme with a new layout, colours and typeface (Spline Sans, stored in `fonts/`).
- Added a diagram of the path from database to bucket to restored database, using the page's own example names.
- Marked example values in yellow, with one line explaining it.
- Added a Copy button to every code block.
- Raised code to 15px and fixed the low-contrast text.
- Put the Debian/Ubuntu and macOS installs side by side, stacked on phone.
- Merged the top menu and section list into one left column; on phone it is page links plus an "On this page" menu.
- Limited text width and set one 64px gap between sections (56px on phone).
- Turned the config table into stacked rows on phone, so nothing scrolls sideways.
- Wrapped long commands on phone instead of cutting them off.
- Restyled search and the shortcut help; added Ctrl K / Cmd K. Search still uses the MkDocs index.
- Removed the disabled "Previous" link and the `p` shortcut, since this is the first page.
- Replaced the "None" page description with the page's own words, and swapped the MkDocs icon.
- Removed the highlight.js download from a CDN.

## Check on the new page

Pass: 0 fails, 0 warnings, with two exceptions I declared.

- "acme" read as placeholder text: it is the example bucket name from the original page.
- Section gaps read as uneven: the margins are equal; the check also counts padding inside boxes.
