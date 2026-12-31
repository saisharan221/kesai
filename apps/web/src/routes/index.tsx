import { midSentence } from "@cc/core";
import { createFileRoute } from "@tanstack/react-router";
import {
  AiLook,
  Apart,
  Board,
  Brands,
  Compare,
  Connect,
  Hero,
  Papers,
  Studied,
  World,
} from "../components/home/index.ts";
import { Questions } from "../components/Questions.tsx";
import { FAQ } from "../content/faq.ts";
import { DESCRIPTION, PROMISE, WHAT_IT_IS } from "../content/purpose.ts";
import { preloadPhone } from "../lib/preload.ts";
import { faqPageJsonLd, identityJsonLd, jsonLdScript, seo } from "../lib/seo.ts";
import { site } from "../lib/site.ts";
import homeStylesheet from "../styles/home.css?url";

export const Route = createFileRoute("/")({
  head: () => {
    const meta = seo({
      siteUrl: site.SITE_URL,
      siteName: site.SITE_NAME,
      title: `${site.SITE_NAME}: ${midSentence(PROMISE)}`,
      description: DESCRIPTION,
    });
    return {
      ...meta,
      links: [
        ...meta.links,
        { rel: "stylesheet", href: homeStylesheet },
        ...preloadPhone("/media/home/opening", "47.99rem"),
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
      <World>
        <Hero />
        <Studied />
      </World>
      <Apart />
      <Brands />
      <AiLook />
      <Board />
      <Papers />
      <Compare />
      <Questions items={FAQ} />
      <Connect />
    </>
  );
}
