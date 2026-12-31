// /design/tells: the signs of AI slop, each with a live example drawn as the AI default and as the
// fix. The list is the playbook's own (@cc/core/design-playbook TELLS), the same one
// get_design_playbook serves agents, so the page and the MCP never drift. People search for "AI
// slop"; agents and the code call each one a tell.
import { TELLS } from "@cc/core/design-playbook";
import { createFileRoute, Link, type SearchSchemaInput, useNavigate } from "@tanstack/react-router";
import { MEASURED, TELLS_PATH, tellAnchor } from "../components/tells/groups.ts";
import { type Measure, TellsCatalogue } from "../components/tells/TellsCatalogue.tsx";
import { OG_IMAGES } from "../lib/og-images.ts";
import { breadcrumbJsonLd, itemListJsonLd, jsonLdScript, seo, webPageJsonLd } from "../lib/seo.ts";
import { site } from "../lib/site.ts";

interface TellsSearch {
  q?: string;
  measure?: Exclude<Measure, "all">;
}

const HEADING = `${TELLS.length} signs of AI slop in UI`;
const TITLE = `${HEADING} design, and how to fix each`;
const DESCRIPTION = `Accent stripes, icon tiles, eyebrows and ${TELLS.length - 3} more habits that make an interface look AI-generated. See each one beside its fix, with why it reads as slop.`;

export const Route = createFileRoute("/design_/tells")({
  validateSearch: (search: Record<string, unknown> & SearchSchemaInput): TellsSearch => ({
    ...(typeof search.q === "string" && search.q.trim() ? { q: search.q.slice(0, 80) } : {}),
    ...(search.measure === "measured" || search.measure === "judged"
      ? { measure: search.measure }
      : {}),
  }),
  head: () => ({
    ...seo({
      siteUrl: site.SITE_URL,
      siteName: site.SITE_NAME,
      title: TITLE,
      description: DESCRIPTION,
      path: TELLS_PATH,
      image: `${site.SITE_URL.replace(/\/+$/, "")}${OG_IMAGES.tells}`,
      imageWidth: 1200,
      imageHeight: 630,
    }),
    scripts: [
      jsonLdScript([
        webPageJsonLd(site.SITE_URL, {
          type: "TechArticle",
          name: TITLE,
          path: TELLS_PATH,
          description: DESCRIPTION,
        }),
        breadcrumbJsonLd(site.SITE_URL, [
          { name: "How it works", path: "/design" },
          { name: "AI slop signs", path: TELLS_PATH },
        ]),
        itemListJsonLd(
          site.SITE_URL,
          "Signs of AI slop in UI design",
          TELLS.map((t) => ({ name: t.name, path: `${TELLS_PATH}#${tellAnchor(t.id)}` })),
        ),
      ]),
    ],
  }),
  component: TellsPage,
});

function TellsPage() {
  const { q = "", measure = "all" } = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  return (
    <div className="frame pt-16 pb-28 md:pt-20">
      <h1 className="section-title max-w-[18ch] text-fg">{HEADING}</h1>
      <p className="mt-6 max-w-2xl text-lg leading-relaxed text-fg-muted">
        Each one drawn twice, as AI makes it and fixed.{" "}
        <Link
          to="/design"
          className="text-fg underline decoration-line-strong underline-offset-4 hover:decoration-accent"
        >
          An agent that uses Kesai
        </Link>{" "}
        measures {MEASURED} of them on its finished page and judges the rest from a screenshot.
      </p>
      <TellsCatalogue
        q={q}
        measure={measure}
        onChange={(next) =>
          navigate({
            search: (prev) => {
              const q2 = next.q ?? prev.q ?? "";
              const m2 = next.measure ?? prev.measure ?? "all";
              return {
                ...(q2.trim() ? { q: q2 } : {}),
                ...(m2 !== "all" ? { measure: m2 } : {}),
              };
            },
            replace: true,
            resetScroll: false,
          })
        }
      />
    </div>
  );
}
