# Members table: clean-room spec (Docmost)

Reference: Docmost v0.98.1, commit b1008701d2902a4189f411e274a337f600aee8fe, run locally with fictional data. This
describes what the part does and how it looks, from the running product. No source code, no class
names. Build it from scratch under MIT.

Screenshots (the part cropped from a 1440x900 desktop, with 8px margin around it):
`tools/sites/content/docmost/members.members-table.<state>.<variant>.webp`; the part's box in each is in
`tools/sites/content/docmost/site.json`, with each state's note and the keyboard checks the original
passed or failed.

## Purpose and behaviour

A table of workspace members: User (30px initials avatar, name, email in grey), Status (a small blue
"ACTIVE" badge), Role (a "Member ˅" button that opens a role menu: Owner, Admin, Member), and a "..." row
button. Rows have thin dividers and a hover fill. The original's last column has an empty header
(axe `empty-table-header`) and unnamed "..." buttons: name the header (visually hidden) and each button
("Actions for <name>").

## Content (fictional, keep exactly)

Ines Calloway (Member), Mara Quillon (Owner), Rafe Ondrich (Member), Teodor Vask (Admin), Wren Hallowell (Member); emails <first>@harbourline.example.

## States to reach

default, hover (pointer over the third row).

## Keyboard checks the kit must pass

rows-are-a-table, buttons-named, focus-visible. axe 0.

## Hooks

Standing part, NO `data-kesai-trigger`. `data-kesai-part="members-table"` on the table, `data-kesai-item` on each body row.

## Look

Font: system UI stack (-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif), **antialiased**
smoothing (set it in the demo). Icons: lucide-react equivalents, thin outline style. Theme through scoped
CSS variables, light and `.dark` on <html>. Size the demo canvas to the part: the kit's
`[data-kesai-part]` box must match the root box below (size score at least 0.95, look at least 0.90).

### Light: boxes and styles (px, relative to the part's root)

```text
table 868x365 @0,0
    tr 868x46 @0,0 | border Bottom:1px rgb(222, 226, 230)
      th "User" 406x46 @0,0 | color rgb(0, 0, 0); font 14px/21.7px w700; pad 12px 10px
      th "Status" 148x46 @406,0 | color rgb(0, 0, 0); font 14px/21.7px w700; pad 12px 10px
      th "Role" 230x46 @555,0 | color rgb(0, 0, 0); font 14px/21.7px w700; pad 12px 10px
    tr 868x64 @0,46 | border Bottom:1px rgb(222, 226, 230)
            span "IC" 38x38 @10,59 | bg rgba(190, 75, 219, 0.1); color rgb(134, 46, 156); font 15.2px/23.56px w700; radius 1000px
            a "Ines Calloway" 149x20 @60,59 | color rgb(0, 0, 0); font 14px/20.3px w500
            p "ines@harbourline.example" 149x19 @60,79 | color rgb(75, 85, 99); font 12px/18.6px w400
        div 65x20 @416,69 | bg rgba(11, 96, 216, 0.1); radius 1000px; pad 0px 10px; uppercase
          span "Active" 43x18 @427,70 | color rgb(11, 96, 216); font 11px/18px w700; uppercase
        button 112x36 @565,60 | bg rgb(255, 255, 255); radius 4px; pad 0px 12px 0px 18px
            span "Member" 56x36 @583,60 | color rgb(0, 0, 0); font 14px/14px w600
              icon 16x16 @648,70 | color rgb(0, 0, 0)
            icon 20x20 @798,67 | color rgb(134, 142, 150)
    tr 868x64 @0,110 | border Bottom:1px rgb(222, 226, 230)
            span "MQ" 38x38 @10,123 | bg rgba(76, 110, 245, 0.1); color rgb(54, 79, 199); font 15.2px/23.56px w700; radius 1000px
            a "Mara Quillon" 154x20 @60,123 | color rgb(0, 0, 0); font 14px/20.3px w500
            p "mara@harbourline.example" 154x19 @60,143 | color rgb(75, 85, 99); font 12px/18.6px w400
        div 65x20 @416,133 | bg rgba(11, 96, 216, 0.1); radius 1000px; pad 0px 10px; uppercase
          span "Active" 43x18 @427,134 | color rgb(11, 96, 216); font 11px/18px w700; uppercase
        button 100x36 @565,124 | bg rgb(255, 255, 255); radius 4px; pad 0px 12px 0px 18px
            span "Owner" 44x36 @583,124 | color rgb(0, 0, 0); font 14px/14px w600
              icon 16x16 @637,134 | color rgb(0, 0, 0)
            icon 20x20 @798,131 | color rgb(134, 142, 150)
    tr 868x64 @0,174 | border Bottom:1px rgb(222, 226, 230)
            span "RO" 38x38 @10,187 | bg rgba(21, 170, 191, 0.1); color rgb(11, 114, 133); font 15.2px/23.56px w700; radius 1000px
            a "Rafe Ondrich" 148x20 @60,186 | color rgb(0, 0, 0); font 14px/20.3px w500
            p "rafe@harbourline.example" 148x19 @60,207 | color rgb(75, 85, 99); font 12px/18.6px w400
        div 65x20 @416,197 | bg rgba(11, 96, 216, 0.1); radius 1000px; pad 0px 10px; uppercase
          span "Active" 43x18 @427,198 | color rgb(11, 96, 216); font 11px/18px w700; uppercase
        button 112x36 @565,188 | bg rgb(255, 255, 255); radius 4px; pad 0px 12px 0px 18px
            span "Member" 56x36 @583,188 | color rgb(0, 0, 0); font 14px/14px w600
              icon 16x16 @648,198 | color rgb(0, 0, 0)
            icon 20x20 @798,195 | color rgb(134, 142, 150)
    tr 868x64 @0,238 | border Bottom:1px rgb(222, 226, 230)
            span "TV" 38x38 @10,251 | bg rgba(11, 96, 216, 0.1); color rgb(0, 74, 172); font 15.2px/23.56px w700; radius 1000px
            a "Teodor Vask" 163x20 @60,250 | color rgb(0, 0, 0); font 14px/20.3px w500
            p "teodor@harbourline.example" 163x19 @60,271 | color rgb(75, 85, 99); font 12px/18.6px w400
        div 65x20 @416,261 | bg rgba(11, 96, 216, 0.1); radius 1000px; pad 0px 10px; uppercase
          span "Active" 43x18 @427,262 | color rgb(11, 96, 216); font 11px/18px w700; uppercase
        button 99x36 @565,252 | bg rgb(255, 255, 255); radius 4px; pad 0px 12px 0px 18px
            span "Admin" 43x36 @583,252 | color rgb(0, 0, 0); font 14px/14px w600
              icon 16x16 @636,262 | color rgb(0, 0, 0)
            icon 20x20 @798,259 | color rgb(134, 142, 150)
            span "WH" 38x38 @10,315 | bg rgba(11, 96, 216, 0.1); color rgb(0, 74, 172); font 15.2px/23.56px w700; radius 1000px
            a "Wren Hallowell" 153x20 @60,314 | color rgb(0, 0, 0); font 14px/20.3px w500
            p "wren@harbourline.example" 153x19 @60,335 | color rgb(75, 85, 99); font 12px/18.6px w400
        div 65x20 @416,325 | bg rgba(11, 96, 216, 0.1); radius 1000px; pad 0px 10px; uppercase
          span "Active" 43x18 @427,326 | color rgb(11, 96, 216); font 11px/18px w700; uppercase
        button 112x36 @565,316 | bg rgb(255, 255, 255); radius 4px; pad 0px 12px 0px 18px
            span "Member" 56x36 @583,316 | color rgb(0, 0, 0); font 14px/14px w600
              icon 16x16 @648,326 | color rgb(0, 0, 0)
            icon 20x20 @798,323 | color rgb(134, 142, 150)
```

### Dark: colours

```text
tr | border Bottom:1px rgb(66, 66, 66)
th "User" | color rgb(201, 201, 201)
span "IC" | bg rgba(190, 75, 219, 0.15); color rgb(134, 46, 156)
p "ines@harbourline.example" | color rgb(130, 130, 130)
div | bg rgba(11, 96, 216, 0.15)
span "Active" | color rgb(110, 166, 246)
button | bg rgb(46, 46, 46)
span "Member" | color rgb(255, 255, 255)
icon | color rgb(206, 212, 218)
span "MQ" | bg rgba(76, 110, 245, 0.15); color rgb(54, 79, 199)
span "RO" | bg rgba(21, 170, 191, 0.15); color rgb(11, 114, 133)
span "TV" | bg rgba(11, 96, 216, 0.15); color rgb(0, 74, 172)
```
