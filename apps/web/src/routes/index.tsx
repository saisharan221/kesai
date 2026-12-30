import { createFileRoute } from "@tanstack/react-router";
import { AiLook, Brands, Compare, Connect, Hero, Keys } from "../components/home/index.ts";
import { Questions } from "../components/Questions.tsx";
import { FAQ } from "../content/faq.ts";
import { DESCRIPTION, PROMISE, WHAT_IT_IS } from "../content/purpose.ts";
import { preloadScreen } from "../lib/preload.ts";
import { faqPageJsonLd, identityJsonLd, jsonLdScript, seo } from "../lib/seo.ts";
import { site } from "../lib/site.ts";
import { PARTS } from "../parts.gen.ts";
import homeStylesheet from "../styles/home.css?url";

export const Route = createFileRoute("/")({
  head: () => {
    const meta = seo({
      siteUrl: site.SITE_URL,
      siteName: site.SITE_NAME,
      title: PROMISE,
      description: DESCRIPTION,
    });
    return {
      ...meta,
      links: [
        ...meta.links,
        { rel: "stylesheet", href: homeStylesheet },
        ...preloadScreen("/media/stage/analytics"),
      ],
      scripts: [
        jsonLdScript([
          ...identityJsonLd({
            siteUrl: site.SITE_URL,
            siteName: site.SITE_NAME,
            description: DESCRIPTION,
            about: WHAT_IT_IS,
            githubRepo: site.GITHUB_REPO,
          }),
          faqPageJsonLd(FAQ),
        ]),
      ],
    };
  },
  component: Home,
});

function Home() {
  return (
    <>
      <Hero parts={PARTS} />
      <Brands />
      <Keys />
      <AiLook />
      <Compare />
      <Questions items={FAQ} />
      <Connect />
    </>
  );
}
