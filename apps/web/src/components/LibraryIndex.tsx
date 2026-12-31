// Every library by its first letter, under the cards of /libraries. The cards come in steps, so this
// is also what leads a search engine to the page of every one of them.
import { Icon } from "@cc/ui";
import type { LibrarySummary } from "../lib/catalog.server.ts";
import { encodePathSegment } from "../lib/seo.ts";
import { groupTitle } from "./GroupHeading.tsx";

type Named = Pick<LibrarySummary, "slug" | "name">;

/** The letter a name is filed under; "#" for the ones that start with a number or a sign. */
const letterOf = (name: string) => {
  const first = name
    .normalize("NFD")
    .replace(/^[^\p{L}\p{N}]+/u, "")
    .charAt(0)
    .toUpperCase();
  return /[A-Z]/.test(first) ? first : "#";
};

export function byLetter(libraries: readonly Named[]): [letter: string, libraries: Named[]][] {
  const letters = new Map<string, Named[]>();
  for (const lib of [...libraries].sort((a, b) => a.name.localeCompare(b.name, "en"))) {
    const letter = letterOf(lib.name);
    letters.set(letter, [...(letters.get(letter) ?? []), lib]);
  }
  return [...letters].sort(([a], [b]) => a.localeCompare(b, "en"));
}

export function LibraryIndex({ libraries }: { libraries: readonly Named[] }) {
  return (
    <details className="group mt-20">
      <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-2.5 [&::-webkit-details-marker]:hidden">
        <h2 className={groupTitle}>All {libraries.length} libraries, A to Z</h2>
        <Icon
          name="chevronDown"
          size={16}
          className="text-fg-subtle transition-transform duration-200 group-open:rotate-180 motion-reduce:transition-none"
        />
      </summary>
      <div className="mt-8 space-y-10">
        {byLetter(libraries).map(([letter, listed]) => (
          <section
            key={letter}
            aria-label={letter}
            className="grid grid-cols-[2rem_minmax(0,1fr)] gap-x-4"
          >
            <h3 className="text-ui font-medium text-fg-subtle">{letter}</h3>
            <ul className="gap-x-8 text-ui sm:columns-2 lg:columns-3 xl:columns-4">
              {listed.map((lib) => (
                // Plain links: hundreds of router links would slow the page down as it starts.
                <li key={lib.slug} className="break-inside-avoid pb-2.5">
                  <a
                    href={`/libraries/${encodePathSegment(lib.slug)}`}
                    className="text-fg-muted transition-colors [overflow-wrap:anywhere] hover:text-fg"
                  >
                    {lib.name}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </details>
  );
}
