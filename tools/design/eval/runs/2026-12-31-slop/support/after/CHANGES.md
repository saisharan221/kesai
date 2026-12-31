# Changes

## What Kesai's check flagged on the original

17 fails and 16 warnings, measured on desktop, tablet and phone.

**Fails**
- Decoration: gradients covered the whole first screen.
- Small all-caps labels sat above six figures ("LIVE", "SLA 15M", "24H").
- "Acme" was used as a placeholder customer.
- 32 dot separators, plus status dots.
- Emoji and sparkle icons were used as labels.
- Three up/down arrows floated beside figures.
- 11 boxes sat inside other boxes.
- 37 badges used 7 colours.
- Purple and blue gradients.
- Gradient text in 5 places.
- Glow on 118 boxes and 57 pieces of text.
- A patterned background and 16 looping animations.
- About 1,800 characters were smaller than 12px.
- 7 accent colours, plus red.
- 7 buttons were too small to tap comfortably on a phone.
- Numbers in the tables did not line up.
- Names were squeezed and cut off on a phone.

**Warnings**
- Everything was in cards.
- Rows of identical figure cards.
- 18 frosted-glass panels.
- 58 entrance animations.
- 7 different corner sizes.
- 19 different spacing sizes.
- Template dashboard layout on a phone.
- Too many text sizes.
- Text contrast could only be measured on 30 of 479 items.
- Low-contrast initials on one avatar.
- Left edges that nearly lined up.
- Notifications and activity were plain lists with nothing to tell items apart.
- Cut-off names with no way to read them.
- 42 different shadows.
- 18% of the text was in capitals.
- Wide gaps between labels and their values.

## What I changed

**Layout**
- The ticket queue comes first, with who is on shift and response times beside it.
- On a phone, tickets stack as readable rows, with links to each section at the top.
- One light theme, one green, and amber only for SLA risk.

**Open tickets**
- Tickets under 25% of SLA time left are grouped at the top, then sorted by priority.
- The list holds all 47 open tickets, so the total matches; it used to show 14.
- Priority and channel charts became filters with counts.
- Escalate is on each ticket, with Undo, instead of only acting on the top one.
- New ticket opens a short form instead of adding a random ticket.
- Export CSV downloads the tickets you have filtered to, and includes the channel.

**Who is on shift**
- People with the most room are listed first; those on break or off shift are last.
- Each person's load is now counted from the queue.

**Response times**
- First response and resolution have their own charts, in minutes.
- Hours over the 15 minute target are amber; point, tap or use arrow keys to read any hour.
- The average is worked out from the chart, so the two agree.

**Sample data**
- It is still sample data, and now stays the same when you reload.
- Ticket loads and limits per person were raised to add up to 47.
- "Acme Corp" is now "Alder Supply".
- It updates every 15 seconds instead of 6, and pauses while you are using the queue.

**Removed**
- Weather, calendar, clock, welcome banner and "All systems nominal".
- AI insights and the AI assistant.
- Notifications and the activity feed.
- Customer satisfaction, team goals, leaderboard and top categories.
- Team broadcast, which showed a "sent" message but had nowhere to write one.

## Kesai's check on the new page

- Pass: 0 fails, 0 warnings.
- Three warnings were accepted on purpose: amber as a second colour, plain initials for people, and two sections beside the queue.
