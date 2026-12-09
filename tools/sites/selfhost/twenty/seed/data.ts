// Fictional seed data for the Twenty capture instance. Every company, person, address and domain
// here is invented. Domains use the reserved `.example` TLD (RFC 2606), so nothing resolves and no
// real logo or person is ever fetched. Keep it that way: no real names, no real companies.

export interface SeedCompany {
  key: string;
  name: string;
  domain: string;
  city: string;
  /** Annual revenue in EUR (Twenty's `annualRevenue` currency field). */
  annualRevenue: number;
}

export const COMPANIES: SeedCompany[] = [
  {
    key: "northwind",
    name: "Northwind Robotics",
    domain: "northwind-robotics.example",
    city: "Rotterdam",
    annualRevenue: 1_850_000,
  },
  {
    key: "bluefjord",
    name: "Bluefjord Analytics",
    domain: "bluefjord.example",
    city: "Bergen",
    annualRevenue: 640_000,
  },
  {
    key: "copperleaf",
    name: "Copperleaf Foods",
    domain: "copperleaf-foods.example",
    city: "Lyon",
    annualRevenue: 2_400_000,
  },
  {
    key: "halcyon",
    name: "Halcyon Freight",
    domain: "halcyon-freight.example",
    city: "Hamburg",
    annualRevenue: 3_900_000,
  },
  {
    key: "marigold",
    name: "Marigold Health",
    domain: "marigold-health.example",
    city: "Leeds",
    annualRevenue: 980_000,
  },
  {
    key: "quartzline",
    name: "Quartzline Energy",
    domain: "quartzline.example",
    city: "Porto",
    annualRevenue: 1_320_000,
  },
  {
    key: "tidewater",
    name: "Tidewater Studio",
    domain: "tidewater-studio.example",
    city: "Galway",
    annualRevenue: 120_000,
  },
  {
    key: "ironbark",
    name: "Ironbark Security",
    domain: "ironbark-sec.example",
    city: "Tallinn",
    annualRevenue: 720_000,
  },
  {
    key: "saffron",
    name: "Saffron Lane Retail",
    domain: "saffron-lane.example",
    city: "Milan",
    annualRevenue: 5_100_000,
  },
  {
    key: "pinecrest",
    name: "Pinecrest Learning",
    domain: "pinecrest-learning.example",
    city: "Ghent",
    annualRevenue: 210_000,
  },
  {
    key: "aurora",
    name: "Aurora Kiln Ceramics",
    domain: "aurora-kiln.example",
    city: "Aarhus",
    annualRevenue: 45_000,
  },
  {
    key: "lumen",
    name: "Lumen Harbor Bank",
    domain: "lumen-harbor.example",
    city: "Luxembourg",
    annualRevenue: 4_250_000,
  },
];

export interface SeedPerson {
  key: string;
  first: string;
  last: string;
  company: string;
  jobTitle: string;
}

export const PEOPLE: SeedPerson[] = [
  {
    key: "ines",
    first: "Ines",
    last: "Vandermolen",
    company: "northwind",
    jobTitle: "Head of Operations",
  },
  {
    key: "tobias",
    first: "Tobias",
    last: "Krell",
    company: "northwind",
    jobTitle: "Procurement Lead",
  },
  { key: "sigrid", first: "Sigrid", last: "Aaland", company: "bluefjord", jobTitle: "CTO" },
  { key: "omar", first: "Omar", last: "Haddadi", company: "bluefjord", jobTitle: "Data Engineer" },
  {
    key: "celine",
    first: "Céline",
    last: "Marchetti",
    company: "copperleaf",
    jobTitle: "VP Supply Chain",
  },
  { key: "jonas", first: "Jonas", last: "Ebner", company: "halcyon", jobTitle: "Fleet Director" },
  { key: "mara", first: "Mara", last: "Okonkwo", company: "halcyon", jobTitle: "IT Manager" },
  {
    key: "priya",
    first: "Priya",
    last: "Ramaswamy",
    company: "marigold",
    jobTitle: "Clinical Systems Lead",
  },
  {
    key: "duarte",
    first: "Duarte",
    last: "Pinheiro",
    company: "quartzline",
    jobTitle: "Finance Director",
  },
  { key: "aoife", first: "Aoife", last: "Brennagh", company: "tidewater", jobTitle: "Founder" },
  {
    key: "kaspar",
    first: "Kaspar",
    last: "Tamm",
    company: "ironbark",
    jobTitle: "Security Architect",
  },
  {
    key: "giulia",
    first: "Giulia",
    last: "Ferraresi",
    company: "saffron",
    jobTitle: "Head of E-commerce",
  },
  {
    key: "pieter",
    first: "Pieter",
    last: "Claeysen",
    company: "pinecrest",
    jobTitle: "Operations Manager",
  },
  { key: "freja", first: "Freja", last: "Lindholt", company: "aurora", jobTitle: "Owner" },
  {
    key: "hugo",
    first: "Hugo",
    last: "Weyland-Diaz",
    company: "lumen",
    jobTitle: "Chief Risk Officer",
  },
  {
    key: "nadia",
    first: "Nadia",
    last: "Brannstrom",
    company: "lumen",
    jobTitle: "Digital Programme Lead",
  },
];

export type Stage = "NEW" | "SCREENING" | "MEETING" | "PROPOSAL" | "CUSTOMER";

export interface SeedOpportunity {
  key: string;
  name: string;
  company: string;
  contact: string;
  amount: number;
  stage: Stage;
  /** Days from the seed date. */
  closeInDays: number;
}

export const OPPORTUNITIES: SeedOpportunity[] = [
  {
    key: "nw-fleet",
    name: "Northwind warehouse fleet rollout",
    company: "northwind",
    contact: "ines",
    amount: 240_000,
    stage: "PROPOSAL",
    closeInDays: 21,
  },
  {
    key: "nw-pilot",
    name: "Northwind picking pilot",
    company: "northwind",
    contact: "tobias",
    amount: 38_000,
    stage: "CUSTOMER",
    closeInDays: -30,
  },
  {
    key: "bf-platform",
    name: "Bluefjord platform licence",
    company: "bluefjord",
    contact: "sigrid",
    amount: 96_000,
    stage: "MEETING",
    closeInDays: 45,
  },
  {
    key: "cl-tracking",
    name: "Copperleaf cold-chain tracking",
    company: "copperleaf",
    contact: "celine",
    amount: 180_000,
    stage: "SCREENING",
    closeInDays: 60,
  },
  {
    key: "hf-renewal",
    name: "Halcyon annual renewal",
    company: "halcyon",
    contact: "jonas",
    amount: 410_000,
    stage: "PROPOSAL",
    closeInDays: 14,
  },
  {
    key: "hf-expansion",
    name: "Halcyon Bremen depot expansion",
    company: "halcyon",
    contact: "mara",
    amount: 75_000,
    stage: "NEW",
    closeInDays: 90,
  },
  {
    key: "mh-records",
    name: "Marigold records migration",
    company: "marigold",
    contact: "priya",
    amount: 120_000,
    stage: "MEETING",
    closeInDays: 35,
  },
  {
    key: "qe-forecast",
    name: "Quartzline forecasting module",
    company: "quartzline",
    contact: "duarte",
    amount: 64_000,
    stage: "SCREENING",
    closeInDays: 50,
  },
  {
    key: "ts-starter",
    name: "Tidewater starter plan",
    company: "tidewater",
    contact: "aoife",
    amount: 6_000,
    stage: "CUSTOMER",
    closeInDays: -12,
  },
  {
    key: "ib-audit",
    name: "Ironbark audit workspace",
    company: "ironbark",
    contact: "kaspar",
    amount: 52_000,
    stage: "PROPOSAL",
    closeInDays: 28,
  },
  {
    key: "sl-loyalty",
    name: "Saffron Lane loyalty integration",
    company: "saffron",
    contact: "giulia",
    amount: 330_000,
    stage: "NEW",
    closeInDays: 120,
  },
  {
    key: "pl-campus",
    name: "Pinecrest campus licences",
    company: "pinecrest",
    contact: "pieter",
    amount: 18_500,
    stage: "MEETING",
    closeInDays: 40,
  },
  {
    key: "lh-onboarding",
    name: "Lumen Harbor client onboarding",
    company: "lumen",
    contact: "hugo",
    amount: 520_000,
    stage: "SCREENING",
    closeInDays: 75,
  },
  {
    key: "lh-portal",
    name: "Lumen Harbor partner portal",
    company: "lumen",
    contact: "nadia",
    amount: 145_000,
    stage: "NEW",
    closeInDays: 100,
  },
];

export interface SeedNote {
  key: string;
  title: string;
  body: string;
  /** Record keys this note is attached to (company, person or opportunity keys). */
  on: { companies?: string[]; people?: string[]; opportunities?: string[] };
}

export const NOTES: SeedNote[] = [
  {
    key: "n1",
    title: "Discovery call recap",
    body: "Two warehouses go live first. They want the dashboard in Dutch and English. Next step: security questionnaire.",
    on: { companies: ["northwind"], people: ["ines"], opportunities: ["nw-fleet"] },
  },
  {
    key: "n2",
    title: "Pricing objections",
    body: "Finance asked for quarterly billing. Offered annual with a 6% discount instead; waiting on their answer.",
    on: { opportunities: ["hf-renewal"], people: ["jonas"] },
  },
  {
    key: "n3",
    title: "Data residency",
    body: "All records must stay in the EU. Confirmed our Frankfurt region covers this.",
    on: { companies: ["lumen"], opportunities: ["lh-onboarding"] },
  },
  {
    key: "n4",
    title: "Champion changed teams",
    body: "Omar moved to the data platform team; Sigrid is now the main contact.",
    on: { companies: ["bluefjord"], people: ["sigrid", "omar"] },
  },
  {
    key: "n5",
    title: "Trade show follow-up",
    body: "Met at the logistics fair. Interested in the routing add-on for spring.",
    on: { companies: ["quartzline"], people: ["duarte"] },
  },
];

export interface SeedTask {
  key: string;
  title: string;
  body: string;
  status: "TODO" | "IN_PROGRESS" | "DONE";
  dueInDays: number;
  on: { companies?: string[]; people?: string[]; opportunities?: string[] };
}

export const TASKS: SeedTask[] = [
  {
    key: "t1",
    title: "Send security questionnaire",
    body: "Use the 2026 template.",
    status: "TODO",
    dueInDays: 2,
    on: { opportunities: ["nw-fleet"] },
  },
  {
    key: "t2",
    title: "Prepare renewal deck",
    body: "Include usage by depot.",
    status: "IN_PROGRESS",
    dueInDays: 5,
    on: { opportunities: ["hf-renewal"] },
  },
  {
    key: "t3",
    title: "Book onsite demo",
    body: "Leeds office, any Tuesday.",
    status: "TODO",
    dueInDays: 9,
    on: { companies: ["marigold"], people: ["priya"] },
  },
  {
    key: "t4",
    title: "Confirm EU data residency in writing",
    body: "Legal wants it in the order form.",
    status: "TODO",
    dueInDays: -1,
    on: { opportunities: ["lh-onboarding"] },
  },
  {
    key: "t5",
    title: "Share case study",
    body: "The cold-chain one from last year.",
    status: "DONE",
    dueInDays: -6,
    on: { companies: ["copperleaf"] },
  },
  {
    key: "t6",
    title: "Intro call with new champion",
    body: "Sigrid, 30 minutes.",
    status: "TODO",
    dueInDays: 3,
    on: { people: ["sigrid"] },
  },
];
