import { type CompareEntry, midSentence, plural } from "@cc/core";
import { DESCRIPTION_MAX } from "./seo.ts";

interface ComparisonMetadataInput {
  type: string;
  label: string;
  libraryCount: number;
  entries: ReadonlyArray<Pick<CompareEntry, "library" | "adapter">>;
}

/**
 * "React date picker": the word most people search for with it. Every preview is React, unless it
 * is plain HTML.
 */
export function kindOf(label: string, entries: ComparisonMetadataInput["entries"]): string {
  const react = entries.length > 0 && entries.every((e) => e.adapter !== "html");
  return react ? `React ${midSentence(label)}` : label;
}

/** The libraries on the page in its own order, each once. */
function libraryNames(entries: ReadonlyArray<{ library: string }>): string[] {
  return [...new Set(entries.map((e) => e.library))];
}

/**
 * "Mantine, Radix and Ant Design", or "Mantine, Radix, Ant Design and 21 more". `total` is how many
 * there are when `names` holds only the first of them.
 */
function listed(names: readonly string[], max: number, total = names.length): string {
  const first = names.slice(0, max);
  const more = Math.max(total, names.length) - first.length;
  if (more > 0) return `${first.join(", ")} and ${more} more`;
  return first.length < 2
    ? (first[0] ?? "")
    : `${first.slice(0, -1).join(", ")} and ${first.at(-1)}`;
}

/** A description that names up to three of the libraries: as many as it has room for. */
function naming(names: readonly string[], total: number, say: (libraries: string) => string) {
  const said = [3, 2, 1].map((n) => say(listed(names, n, total)));
  return said.find((text) => text.length <= DESCRIPTION_MAX) ?? said.at(-1);
}

/** Keep comparison metadata grounded in the libraries actually loaded on the page. */
export function comparisonMetadata({
  type,
  label,
  libraryCount,
  entries,
}: ComparisonMetadataInput) {
  const hasShadcn = entries.some((entry) => entry.library.toLowerCase() === "shadcn/ui");
  if (type === "accordion" && libraryCount > 1 && hasShadcn) {
    return {
      title: "shadcn/ui accordion alternatives compared live",
      description:
        "Compare shadcn/ui accordion with alternatives side by side. Try live previews and review primitives, measured size, licences and install commands.",
    };
  }
  const names = libraryNames(entries);
  return {
    title: libraryCount
      ? `${kindOf(label, entries)}: ${plural(libraryCount, "library", "libraries")} compared live`
      : `${label} components compared`,
    description: names.length
      ? naming(
          names,
          names.length,
          (who) =>
            `${kindOf(label, entries)} components from ${who}, live and side by side. Licence, install command and measured size for each.`,
        )
      : `Compare ${midSentence(label)} components across open-source UI libraries.`,
  };
}

interface TypeMetadataInput extends ComparisonMetadataInput {
  previewCount: number;
}

/** The page with every preview of one type: how many there are, whose, and what each one gives you. */
export function componentTypeMetadata({
  type,
  label,
  previewCount,
  libraryCount,
  entries,
}: TypeMetadataInput) {
  if (type === "badge") {
    return {
      title: "React badge components: compare libraries",
      description: `Compare ${previewCount} live React badge previews across ${libraryCount} libraries. Explore status labels, unread indicators, removable tags and color variants.`,
    };
  }
  const noun = `${midSentence(label)} component`;
  const names = libraryNames(entries);
  return {
    title:
      libraryCount > 1
        ? `${kindOf(label, entries)} components from ${libraryCount} libraries`
        : `${kindOf(label, entries)} components`,
    description: names.length
      ? naming(
          names,
          libraryCount,
          (who) =>
            `${plural(previewCount, noun)} from ${who}, running live. Open one for its install command, source and licence.`,
        )
      : `${label} components from open-source UI libraries, running live.`,
  };
}

/** "11 build on Radix UI, 7 on Base UI and 1 on Ark UI." Only the first count carries the verb. */
export function builtOn(primitives: ReadonlyArray<{ name: string; count: number }>): string {
  const [first, ...rest] = primitives;
  if (!first) return "";
  const parts = [
    `${first.count} ${first.count === 1 ? "builds" : "build"} on ${first.name}`,
    ...rest.map((p) => `${p.count} on ${p.name}`),
  ];
  return `${listed(parts, parts.length)}.`;
}

type ComparedEntry = Pick<CompareEntry, "library" | "facts" | "sizeKB" | "licence">;

const OPEN_LICENCE = /MIT|Apache|BSD|ISC|MPL/i;

/**
 * What the entries on a comparison have in common and where they differ, in a few sentences: who
 * is in it, what they are built on, how large they are and how many are open source.
 */
export function comparisonFacts(label: string, entries: readonly ComparedEntry[]): string[] {
  if (!entries.length) return [];
  const names = libraryNames(entries);
  const facts = [
    `${plural(entries.length, `${midSentence(label)} preview`)} from ${listed(names, 8)}, ${entries.length === 1 ? "" : "each "}rendered from its own source in its default styling.`,
  ];

  const bases = new Map<string, number>();
  let headless = 0;
  for (const e of entries) {
    if (e.facts.primitives.length) headless++;
    for (const base of e.facts.primitives) bases.set(base, (bases.get(base) ?? 0) + 1);
  }
  const [base, uses] = [...bases].sort((a, b) => b[1] - a[1])[0] ?? [];
  const without = entries.length - headless;
  if (base && uses) {
    facts.push(
      `${base} is the most common base, in ${uses} of them${without ? `; ${without} ${without === 1 ? "uses" : "use"} no headless library` : ""}.`,
    );
  } else {
    facts.push("None of them uses a headless library.");
  }

  const sized = entries
    .flatMap((e) => (e.sizeKB ? [{ library: e.library, size: e.sizeKB }] : []))
    .sort((a, b) => a.size - b.size);
  const [smallest, largest] = [sized[0], sized.at(-1)];
  if (smallest && largest && largest.size > smallest.size) {
    facts.push(
      `Gzipped, the previews run from ${smallest.size} KB (${smallest.library}) to ${largest.size} KB (${largest.library}).`,
    );
  }

  const open = entries.filter((e) => OPEN_LICENCE.test(e.licence)).length;
  facts.push(
    open === entries.length
      ? "All of them have an open-source licence."
      : `${open} of ${entries.length} have an open-source licence.`,
  );
  return facts;
}

/** A comparison by the size of its components: the lightest first, and last what nobody measured. */
export function bySize<T extends Pick<CompareEntry, "sizeKB">>(entries: readonly T[]): T[] {
  return [...entries].sort(
    (a, b) => (a.sizeKB ?? Number.POSITIVE_INFINITY) - (b.sizeKB ?? Number.POSITIVE_INFINITY) || 0,
  );
}
