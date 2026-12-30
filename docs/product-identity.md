# What Kesai is, in words

One source for how Kesai is described on GitHub, in directories, on social profiles and in replies. The website reads the same sentences from [`apps/web/src/content/purpose.ts`](../apps/web/src/content/purpose.ts); change them there first, then here.

## The promise

Real product UI for your coding agent.

## Short bio (under 160 characters)

Kesai gives Claude Code, Cursor and Codex real product UI: screens to study, component libraries to compare and a check for the AI look. Free MCP and skill.

## Description

Kesai shows a coding agent how shipped products solve a screen, gives it the code to build with, and checks the finished page for signs of AI slop. It also compares open-source component libraries, live and side by side. It is free and open source, and works as an MCP server and as a skill.

## Longer description

Coding agents design from memory, so their screens come out looking alike. Kesai gives them something real to work from. The agent studies screens from products people use every day, with measured type, spacing and colours. It installs working parts of those products, such as tables, filters, charts and calendars, with their licence and credit. For everything else it compares components from open-source libraries by size, primitive and licence. Then it checks the page it built for 30 signs of AI slop, accessibility basics and drift from its own specs. Neither the site nor the MCP server needs an account or an API key; a free sign-in raises the request limit.

## Words we use

| Say                | Not                             | Why                                                                   |
| ------------------ | ------------------------------- | --------------------------------------------------------------------- |
| real product UI    | inspiration, references library | It is code and measurements, not a mood board                         |
| part               | kit, block                      | "Kit" is our internal word                                            |
| signs of AI slop   | tells                           | People search for the first one; "tells" stays in URLs and in the MCP |
| compare components | component directory             | Comparing is a tool inside Kesai, not what Kesai is                   |

## What to keep true

- Kesai is not a component library or a design system. It gives agents parts and components from other projects, with their credit.
- The products and libraries on Kesai are independent. Being listed does not mean they are partners or that they endorse Kesai.
- Some parts are a product's own code (Umami and Medusa are MIT-licensed). Others are written from scratch to behave the same way. Never call every part "the original code".
- Kesai's own code is MIT-licensed. Components from other projects keep their licence, and it is shown before anything is installed.
- Not every listed library has live previews.
- Say what was measured, not more: no "accessible", "fastest" or "works everywhere" for the catalogue as a whole.
- Don't claim that pages built with Kesai look better until people have compared them without knowing which is which. `tools/design` has the set-up for that test (`human-set`).
- A product's part counts as published only after a person has approved it, so check the number on [kesai.dev/sites](https://kesai.dev/sites) before quoting one.

## Checking a profile

For every profile the project controls, note its address and the date you checked it. The name is "Kesai", the link is `https://kesai.dev`, and the text is one of the versions above. Correct any description that still calls Kesai a component library or a comparison site.
