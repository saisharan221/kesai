// /skill, the Kesai skill on its own page: what it led to, the whole text, and whether to add the
// server too.
import { createFileRoute } from "@tanstack/react-router";
import { Questions } from "../components/Questions.tsx";
import { Choice, Command, Reader, Results } from "../components/skill/index.ts";
import { SKILL_FAQ, SKILL_RESULTS } from "../content/skill-page.ts";
import { preloadScreen } from "../lib/preload.ts";
import { breadcrumbJsonLd, faqPageJsonLd, jsonLdScript, seo, webPageJsonLd } from "../lib/seo.ts";
import { site } from "../lib/site.ts";
import { OPEN_PARTS } from "../parts.gen.ts";
import skillStylesheet from "../styles/skill.css?url";

const TITLE = "UI design skill for Claude Code, Cursor and Codex";
const DESCRIPTION =
  "A free skill that has your coding agent build screens from real product UI and look for 30 signs of AI slop. One command adds it. Read all of it first.";

export const Route = createFileRoute("/skill")({
  head: () => {
    const meta = seo({
      siteUrl: site.SITE_URL,
      siteName: site.SITE_NAME,
      title: TITLE,
      description: DESCRIPTION,
      path: "/skill",
    });
    return {
      ...meta,
      links: [
        ...meta.links,
        { rel: "stylesheet", href: skillStylesheet },
        ...preloadScreen(SKILL_RESULTS[0]?.picture ?? ""),
        ...preloadScreen("/media/stage/hole"),
      ],
      scripts: [
        jsonLdScript([
          webPageJsonLd(site.SITE_URL, {
            type: "TechArticle",
            name: TITLE,
            path: "/skill",
            description: DESCRIPTION,
          }),
          breadcrumbJsonLd(site.SITE_URL, [{ name: "Skill", path: "/skill" }]),
          faqPageJsonLd(SKILL_FAQ),
        ]),
      ],
    };
  },
  component: SkillPage,
});

function SkillPage() {
  return (
    <>
      <section aria-labelledby="skill-title" className="frame page-hero">
        <div className="page-hero-head">
          <div>
            <h1 id="skill-title" className="page-title page-rise">
              A design skill for your coding agent
            </h1>
            <p className="page-lede page-rise mt-5 [--step:1]">
              It learns to build screens from real product UI, and to look for signs of AI slop
              before it calls one done.
            </p>
          </div>
          <Command className="page-rise [--step:2]" />
        </div>
        <Results />
      </section>
      <Reader />
      <Choice parts={OPEN_PARTS} />
      <Questions items={SKILL_FAQ} />
    </>
  );
}
