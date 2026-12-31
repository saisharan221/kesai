# Changes

## What Kesai's check flagged on the original

16 failures and 18 warnings, measured at desktop, tablet and phone widths.

Failures:

- Gradient covers 100% of the first desktop screen
- Purple and blue gradients
- 6 pieces of gradient text
- 80 glowing boxes and 45 glowing text elements
- 9 looping animations and a decorative grid background
- 7 accent colours
- 4 badge colours across 15 badges
- Emoji and sparkle icons used as decoration
- 4 small uppercase labels above the figures
- 4 loose arrow changes ("▲ 54.1%") with no container
- 32 "·" separators and 10 coloured dots
- Boxes inside boxes: 6 on desktop, 15 on phone
- 819 characters of text under 12px
- 11 controls under 44px on phone
- Logo artwork spills out of its box
- 16 rows with a wide gap between label and value

Warnings:

- 81% of the page sits in cards
- A row of 4 identical figure cards
- Standard template dashboard look
- A card that is 86% empty
- 3 narrow panels crammed with facts
- 21 glass surfaces
- 36 entrance animations
- A bouncy animation curve
- 32 different shadows
- 8 different corner sizes
- 18 different spacing steps
- 8 text sizes, several nearly the same
- Faint footer text
- Contrast could be measured on only 7 of 441 text elements
- 11 left edges that almost line up
- A skipped heading level
- 2 cramped buttons
- 2 lists of names with no visual marks

## What I changed

Redesigned:

- Revenue leads the page, with its chart in the same panel
- Orders, average order, customers and refund rate sit beside it
- The orders-per-day chart is now a Revenue/Orders switch on the main chart
- Chart values can be read by mouse, touch or arrow keys
- The 1 year chart shows weeks, because 365 daily bars were unreadable
- Pending orders get their own strip, with a button that lists them oldest first
- The order status donut became filters with counts
- The orders list follows the date range and can show more rows
- Products lists all 10, so slow sellers show too
- The category donut became bars
- The leaderboard and recent customers became two plain tables
- One green for sales, one amber for what needs attention
- On phones, orders stack into short blocks instead of scrolling sideways

Kept:

- The same sample data, date ranges, CSV export, print, revenue target and 10% refund limit

Cut:

- Weather and calendar: nothing to do with sales
- AI chat and AI insights: scripted text repeating figures already on the page
- Activity feed: invented a random event every 5 seconds
- Notifications and welcome banner: repeated other parts of the page
- Goals for orders, customers and "healthy orders": the changes and refund rate already cover them

Fixed:

- Days now follow local time, so sales near midnight land on the right date
- The page no longer makes any network requests

## Kesai's check on the new page

0 failures and 2 warnings, both left as they are:

- "Grey text on tint" is white text on solid green, and no text fails the contrast test
- "Two subtexts under Revenue" counts the revenue figure itself as one
