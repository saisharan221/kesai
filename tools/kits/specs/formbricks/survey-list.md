# Survey list table: clean-room spec

Read `README.md` beside this file first. Part slug `survey-list`, screen `surveys`. The part box is the
table card plus 8px padding (about 1168px wide). Take every position from the `default` screenshot and
`evidence/survey-list.json` ("measured").

## Anatomy

White card, 1px #e2e8f0, radius 8. Header row (40px, 12px 500 #62748e): Name, Status, Completed, Type,
Created at, Updated at, Created by. Six 55px rows, 14px, 1px #f1f5f9 rules: an icon and bold-500 name,
a status pill (Active green dot, Draft pencil, Closed check, Paused pause; grey fill for the last
three), count, type with icon (App / Link), two dates, author, and a kebab "Open options" button.
Rows and values exactly as the screenshot shows (fictional data).

## States

default, hover (pointer over the second row: grey fill), focus (keyboard focus on a control in the
second row: ring).

## Behaviour and a11y

A real `<table>` with column headers; each name is a link (Enter follows; dispatch `kesai:run`
`{value}` and preventDefault); every button named; visible focus ring. No axe violations (the muted
text must meet 4.5:1).

## Test hooks

Standing part: `data-kesai-part="survey-list"` on the card; `data-kesai-item` on each body row;
`data-kesai-target="hover"` on the second row.
Checks (tools/verify/src, table module): rows-are-a-table, row-links-reachable, buttons-named,
focus-visible.
