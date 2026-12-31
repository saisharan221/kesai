// The questions on the catalogue's overview pages and its form, also published as FAQPage data.
// Only what is true for every library or component there: /about/methodology holds the details.
import type { QA } from "./faq.ts";

/** On /compare: how comparing works. */
export const COMPARING: readonly QA[] = [
  {
    q: "Are these the real components?",
    a: "Yes. Each one is built from its library's published code and runs in a frame of its own, so you can click, type and open it without installing anything. A picture stands in until you point at it or tap it, which keeps the page fast.",
  },
  {
    q: "What can I compare?",
    a: "The same component from many libraries, where a gallery shows one at a time. How it looks and works in light, in dark and at phone width, and what comes with it: its gzipped size, the headless library it is built on, the packages it adds and its licence.",
  },
  {
    q: "How do I settle on one?",
    a: "Open the type you need, try the ones you like and star them. The starred ones stand side by side in your shortlist, which you can send to someone as a link.",
  },
  {
    q: "What order are they in?",
    a: "Featured libraries first, then by a ranking of GitHub stars, recent activity and place in the shadcn registry index. Nobody can pay for a place, and we don't rank by taste.",
    more: { to: "/about/methodology", label: "How previews are made" },
  },
  {
    q: "Are the components restyled?",
    a: "No. Every library appears in its own default styling. You can try your own theme on components from shadcn registries, and the page says so while it is on.",
  },
  {
    q: "Can my coding agent compare them too?",
    a: "Yes. Through Kesai's MCP server it searches the same components by type, gzipped size, headless library and licence, and gets the install command or the source with its credit.",
    more: { to: "/docs/$slug", params: { slug: "component-search" }, label: "How it searches" },
  },
];

/** On /libraries: what is listed, and on what terms. */
export const LISTING: readonly QA[] = [
  {
    q: "Do all of these have live previews?",
    a: "No. Every library is listed with its source, and those whose components we can build have live previews too. More follow as their components build and pass our checks.",
    more: { to: "/about/methodology", label: "How previews are made" },
  },
  {
    q: "What is a shadcn registry?",
    a: "A library you install one component at a time. Its command copies the component's source into your project, where it is yours to change. An npm package stays a dependency that you update, and an HTML kit is markup and CSS to paste in.",
  },
  {
    q: "Can I use them in a commercial product?",
    a: "Most are MIT-licensed, and that licence allows it. Every library shows its licence here, and so does every component before you copy it. Where a library states none, its page says so.",
  },
  {
    q: "Are they all for React?",
    a: "Nearly all. The few for Vue, Svelte and Solid are listed without previews, because previews are built with React.",
  },
  {
    q: "How often is the list updated?",
    a: "Every Monday. The registries are read again and the previews are rebuilt from source. A component's page shows the package versions it was built with.",
  },
  {
    q: "How do I add, correct or remove a library?",
    a: "Send it to us with the form. You can submit a library, claim the page of your own, or have it taken down. A removal needs no reason.",
    more: { to: "/submit", label: "Open the form" },
  },
];

/** On /submit: what becomes of a request. */
export const REQUESTS: readonly QA[] = [
  {
    q: "What can I submit?",
    a: "Any open-source UI library: a shadcn registry, an npm package, or an HTML and CSS kit. You don't need to be its author, and you don't need an account.",
  },
  {
    q: "What happens after I send it?",
    a: "A person reads it. A library we add gets its own page, with its licence, its components and how to install them. Each React component that builds and passes our checks also gets a live preview.",
    more: { to: "/about/methodology", label: "What the checks are" },
  },
  {
    q: "How do I show that a library is mine?",
    a: "Through its repository, where we check who maintains it. After that we correct its details, feature the components you choose or add its logo.",
  },
  {
    q: "What does opting out do?",
    a: "We remove the library's previews and stop indexing it. You don't have to give a reason.",
  },
];
