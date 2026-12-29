// What /skill says about the Kesai skill. The skill itself is skill-files.json, written from
// skills/kesai by `bun --filter @cc/design-tool skill:build`, so the page can't show an old one.
import type { QA } from "./faq.ts";
import { RUN, RUN_PROMPT } from "./run.ts";

export const SKILL_COMMAND = "npx skills add saisharan221/kesai";

/** An app Claude Code built with Kesai from one prompt, in one file nobody has edited since. */
export interface SkillResult {
  id: string;
  label: string;
  app: string;
  /** The page itself, and its pictures: `<picture>-{dark,light}[-phone].webp`. */
  build: string;
  picture: string;
  alt: string;
  /** The photo it stands on (public/media/stage). */
  light: string;
  prompt: readonly string[];
}

export const SKILL_RESULTS: readonly SkillResult[] = [
  {
    id: "members",
    label: "Members page",
    app: "Northstar",
    build: "/media/design/builds/2026-12-29/members.html",
    picture: "/media/run/members",
    alt: "Northstar's Members page: seats in use, search and a role filter above a list of people with their role and when they were last active",
    light: "dawn",
    prompt: [
      "Build the Members page in the settings of Northstar, a CRM for small sales teams. An admin opens it to add people, change what they can do, and remove those who left.",
      "It needs: the list of members with role and last active; inviting people by email with a role; changing a role; removing someone, with a confirmation; pending invites that can be resent or cancelled; and search. It sits inside the app's settings, next to pages like Profile, Workspace, Billing and API keys.",
      "Build it in this project (React, Tailwind, shadcn), as the app's only screen, with realistic sample data. It should work in light and dark and on a phone, and look like a product people pay for. Check your work in a browser before you finish.",
    ],
  },
  {
    id: "dashboard",
    label: "Dashboard",
    app: "Kelpline",
    build: RUN.build,
    picture: "/media/run/built",
    alt: "Kelpline's dashboard: five numbers with their change, a bar chart of the last 30 days, top pages and a map of visitors by country",
    light: "overcast",
    prompt: RUN_PROMPT,
  },
];

/** What each file is for, by its path in skill-files.json. */
export const SKILL_FILE_NOTES: Readonly<Record<string, string>> = {
  "SKILL.md": "The method in nine steps",
  "references/workflow.md": "Each step in full",
  "references/tells.md": "30 signs of AI slop and their fixes",
};

export const SKILL_FAQ: readonly QA[] = [
  {
    q: "What is a skill?",
    a: "Instructions your agent keeps at hand and reads when a task calls for them. This one is three Markdown files. There is nothing to run and nothing to configure.",
  },
  {
    q: "When does my agent use it?",
    a: "On its own, whenever it builds, changes or reviews a screen, or picks a component library. You can also ask for it by name: “use the Kesai skill”.",
  },
  {
    q: "Which agents can use it?",
    a: "Claude Code, Cursor, Codex, OpenCode and more than 70 others. The command asks which ones you use and puts the files where each of them looks.",
    more: { to: "/docs", label: "Setup guides" },
  },
  {
    q: "Do I need the MCP server too?",
    a: "No. On its own the skill gives your agent the method and the list of signs to look for. With the server it can also open real product screens, install their parts and measure the finished page.",
  },
  {
    q: "Does it send anything anywhere?",
    a: "The skill is text, so it sends nothing. If you add the server, its check gets measurements of the page such as sizes and colours, never your code, and they expire after a day.",
  },
  {
    q: "How do I update or remove it?",
    a: "Run npx skills update kesai to get the latest version, or npx skills remove kesai to take it out again.",
  },
];
