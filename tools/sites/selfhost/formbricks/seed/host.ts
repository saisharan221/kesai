// The local Formbricks sign-in and the fixed ids capture routes use (loopback only, never a real
// account). Shared by seed.ts (run inside the checkout) and session.ts (run by the capture tools).

export const HOST = {
  name: "Ines Varga-Holm",
  email: "ines@quillfern.example",
  password: "Kesai-local-only#1",
} as const;

export const IDS = {
  organization: "kqforg00000000000000001",
  host: "kqfuser0000000000000001",
  teammates: ["kqfuser0000000000000002", "kqfuser0000000000000003"],
  workspace: "kqfwsapp000000000000001",
  workspaceWeb: "kqfwsweb000000000000001",
  surveys: {
    nps: "kqfsvnps000000000000001",
    feedback: "kqfsvfeedback0000000001",
    onboarding: "kqfsvonboard00000000001",
    exit: "kqfsvexit00000000000001",
    pricing: "kqfsvpricing00000000001",
    waitlist: "kqfsvwaitlist0000000001",
  },
} as const;
