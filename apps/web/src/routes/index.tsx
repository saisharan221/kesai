import { typeLabel } from "@cc/core";
import { createFileRoute } from "@tanstack/react-router";
import {
  BoardStage,
  ClosingCta,
  CommandDemo,
  Faq,
  Features,
  ForAi,
  Hero,
  LibraryWall,
  landingStylesheet,
  Proof,
  SwipeCompare,
  TypeExplorer,
} from "../components/landing/index.ts";
import { FAQ } from "../content/faq.ts";
import { fetchLandingData } from "../lib/catalog.functions.ts";
import { faqPageJsonLd, jsonLdScript, seo, webSiteJsonLd } from "../lib/seo.ts";
import { site } from "../lib/site.ts";

/** The board's type when nothing is published yet (the section shows its empty callout). */
const DEFAULT_STAGE_TYPE = "card";
const HOME_DESCRIPTION =
  "Move beyond your AI agent's default UI. Compare real components live across libraries, choose what fits your product, and let your agent install your pick.";

export const Route = createFileRoute("/")({
  loader: () => fetchLandingData(),
  head: () => {
    const meta = seo({
      siteUrl: site.SITE_URL,
      siteName: site.SITE_NAME,
      title: "Build distinctive UI. Compare real components",
      description: HOME_DESCRIPTION,
    });
    return {
      ...meta,
      links: [...meta.links, { rel: "stylesheet", href: landingStylesheet }],
      scripts: [
        jsonLdScript([
          webSiteJsonLd(site.SITE_URL, site.SITE_NAME, HOME_DESCRIPTION),
          faqPageJsonLd(FAQ),
        ]),
      ],
    };
  },
  component: Home,
});

function Home() {
  const data = Route.useLoaderData();
  const { stats, stage, featureTour } = data;
  const stageType = stage?.type ?? DEFAULT_STAGE_TYPE;
  const stageLabel = stage?.label ?? typeLabel(DEFAULT_STAGE_TYPE);

  return (
    <>
      <Hero
        tiles={data.heroTiles}
        libraryCount={stats.libraries}
        previewCount={stats.previews}
        previewLibraryCount={stats.previewLibraryCount}
      />
      <BoardStage
        entries={stage?.entries ?? []}
        type={stageType}
        label={stageLabel}
        total={stage?.totalCount ?? 0}
      />
      <ForAi groups={data.explorerGroups} />
      <Proof stats={stats} />
      <SwipeCompare pairs={data.swipePairs} />
      <TypeExplorer groups={data.explorerGroups} total={stats.compareSets} skipType={stageType} />
      <Features data={featureTour} factsType={stageType} factsLabel={stageLabel} />
      <CommandDemo previewCount={stats.previews} libraryCount={stats.libraries} />
      <LibraryWall libraries={data.wallLibraries} total={stats.libraries} />
      <Faq items={FAQ} />
      <ClosingCta />
    </>
  );
}
