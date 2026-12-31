# Changes

## What Kesai's check flagged on the original page

Result: 1 failure, 3 warnings (checked at desktop and phone sizes).

- **Fail, text size:** the cart count was 12px, under the 13px minimum.
- **Warning, subtext:** the product name had two separate subtexts stacked under it.
- **Warning, tap targets:** on phone, the menu button, quantity box and Add to cart were under 44px tall.
- **Warning, headings:** the detail cards jumped from heading level 2 to level 5.

## What I changed

For the flagged items:

- Text is now 16px or larger; the labels on the measured photo scale with it and are smaller on narrow screens.
- Price and description now sit in one buying column, apart from the product name.
- Every button, link and field is at least 44px tall.
- Headings now run level 1, then level 2, with nothing skipped.

For the template look:

- The header is now the bag's flap: tan, with cut corners and stitching. It returns for the repairs line.
- Colours come from the photos: the leather's tan and the jacket's navy.
- The four detail cards are gone.
- The size is drawn onto the second photo, next to the written measurements and weight.
- Delivery and returns moved next to Add to cart.
- "Repaired free for life" has its own band.
- Add to cart is now a solid button, and quantity has minus and plus buttons.
- The phone menu button is gone; the links fit in the header.
- Bootstrap and its icons are replaced by styles inside `index.html` and one font, Archivo, stored in `fonts/`.
- The template's browser tab icon is replaced with a small satchel.
