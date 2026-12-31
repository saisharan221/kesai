# Changes

## What Kesai's check flagged on the original page

Result: "fix", with 4 fails and 6 warnings (desktop 1440px and phone 390px).

Fails
- Subtext: two feature captions only repeated their headings ("One-screen rota", "Payroll export").
- Purple/blue gradient: used behind the phones, the closing banner and the pricing band.
- Gradient text: the four feature icons were filled with the gradient.
- Contrast: two grey paragraphs measured 4.4:1, below the 4.5:1 minimum.

Warnings
- Copy: one slogan pair ("Less rota admin. More service.").
- Shape: pill buttons mixed with square containers.
- Type: 7 sizes, 4 weights and 3 font families.
- Footer: the copyright line was too faint on black.
- Spacing: section gaps almost matched (368px and 372px).
- Headings: levels jumped from H1 to H3.

## What I changed

- Hero: replaced the phone mockup with the full sample week, on screen with the headline on desktop.
- Demo: added a "Swap with Tom" button that moves Jake's Thursday shift on the rota and in the hours.
- Features: replaced the four icons and captions with three panels showing a rota, a swap and the week's hours.
- Payroll: added sample hours, worked out from the shifts in the sample rota.
- Pricing: made £3 the largest thing on the page, with the trial terms beside it.
- Colour: replaced the purple gradient with flat pistachio and dark green; orange marks the swapped shift.
- Background: added a café checkerboard floor behind the hero and the price.
- Type: one font family in two weights, stored in `assets/fonts`.
- Shape: 10px corners on buttons and shifts, 20px on panels.
- Copy: removed the slogan and the paragraph that repeated the features; every fact is still there.
- Pictures: removed the coffee cup and the tables drawing.
- Logo: added a small rota mark beside the name and matched the browser icon to it.
- Phone: the rota becomes a day-by-day list, and the menu button is now two plain links.
- Code: removed Bootstrap, its icons and Google Fonts; the page now loads only its own font file.

## Kesai's check on the new page

- Result: "pass", with 0 fails and 0 warnings on desktop and phone.
- Exception, visuals: it counts only images, SVG and canvas, so it missed the rota, which is built in HTML.
- Exception, accents: it counted green as a second accent; here green is the background and text colour.
- After that check I made two small layout tweaks and re-tested them in the browser, not in Kesai.
