# Changes

## What Kesai's check flagged on the original page

Desktop, 1440px: 1 failure, 3 warnings.

- Failure, contrast: 4 of 24 text elements were too faint, including the footer links at 4.3:1 (4.5:1 needed).
- Warning, visuals: it counted no product visuals in any section.
- Warning, spacing: section gaps nearly matched but didn't (180px and 200px, 284px and 300px).
- Warning, headings: levels jumped from H1 to H3, and 3 headings sat closer to the section above than to their own text.

## What I changed

- Look: replaced the template blue and stock photos with the colours of a carbon-copy invoice pad.
- Colour: yellow means owed, pink means late, green means paid.
- Logo and favicon: added a tally mark, from the name.
- Hero: added an example invoice that visitors can edit; the sections below update to match.
- Reminders: replaced the three icon columns with a tally, one stroke per reminder and a green stroke for paid.
- Paying: the client's view of the invoice, with card and bank transfer buttons that mark the example as paid.
- Money: a bar and invoice list showing what is owed, late and paid.
- Pricing: £9 and £19 are now the largest type on the page, in their own section.
- Forms: added a visible "Email address" label; the form address and field names are unchanged.
- Fixed all four flagged items: contrast, visuals, desktop spacing and heading order.
- Code: one HTML file without Bootstrap; the font still loads from Google Fonts.

## Kesai's check on the new page

- Verdict: pass, with no failures on desktop or phone.
- Three phone warnings: two for type sizes, which I then reduced without re-running the verdict, and one for section gaps of 144 to 168px, which I left.
- Three desktop warnings kept on purpose: status colours, soft text on tints (all above 4.5:1), and the wide gap before invoice amounts.
