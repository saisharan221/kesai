// The home page's questions, also published as FAQPage data. Short answers, and only what is true
// today: /design/tells, the docs and tools/sites hold the details behind them.

export interface QA {
  q: string;
  a: string;
  /** Where to read more. Shown on the page, left out of the structured data. */
  more?: { label: string } & (
    | { to: "/about/methodology" | "/compare" | "/design/tells" | "/docs" | "/skill" | "/submit" }
    | { to: "/docs/$slug"; params: { slug: string } }
  );
}

export const FAQ: readonly QA[] = [
  {
    q: "What does my agent get?",
    a: "Three things. Screens from well-made products, with their measured type, spacing and colours. The code and install command for real open-source components. And a check it runs on the finished page, which lists what to fix.",
  },
  {
    q: "Which agents does it work with?",
    a: "Any agent that supports MCP, including Claude Code, Cursor, Codex, VS Code, Claude Desktop, Antigravity, Kiro and OpenCode. For the ones that don't, the Kesai skill carries the method and the checklist.",
    more: { to: "/skill", label: "What's in the skill" },
  },
  {
    q: "How do I stop AI-made UI looking AI-made?",
    a: "Give the agent real screens to work from before it writes any code, then check the page it made. Kesai looks for 30 habits that give generated UI away, such as gradient headings, cards inside cards and a small label above every title, and each one comes with its fix.",
    more: { to: "/design/tells", label: "See all 30" },
  },
  {
    q: "Is this the products' own code?",
    a: "Some of it. Umami and Medusa are MIT-licensed, so their parts are their own code. Twenty, Plane, Cal.com and Docmost use the AGPL, which can require your app to be open source too, so those parts are written from scratch to behave the same way.",
  },
  {
    q: "Can I use the parts in a commercial product?",
    a: "Yes. Every part on this page is MIT-licensed, so closed-source products can use it. Everything else on Kesai shows its licence before you install it.",
  },
  {
    q: "Does Kesai see my code?",
    a: "No. The check sends measurements of the page: sizes, spacing, colours and short bits of text such as button labels. None of it is kept longer than a day.",
  },
  {
    q: "Is it free?",
    a: "Yes, and you don't need an account, an API key or a card to use the site or connect your agent. A free sign-in raises the request limit and saves your shortlists.",
  },
  {
    q: "Which component libraries can I compare?",
    a: "shadcn/ui, MUI, Mantine, Chakra UI, Ant Design, HeroUI, Radix Themes, React Aria and many smaller ones. Pick a component and see it from many of them side by side, live, with its size, its licence and what it is built on.",
    more: { to: "/compare", label: "Compare components" },
  },
];
