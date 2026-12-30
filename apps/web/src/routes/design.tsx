// /design, "How it works" in the menu: one real run, from the prompt to the finished screen, told in
// the order it happened. The run is content/run.ts; its record is in tools/design/eval/runs.
import { createFileRoute } from "@tanstack/react-router";
import { useEffect } from "react";
import { Again, Checked, Installed, Prompted, Studied } from "../components/run/index.ts";
import { TELLS_PATH } from "../components/tells/groups.ts";
import { OG_IMAGES } from "../lib/og-images.ts";
import { preloadScreen } from "../lib/preload.ts";
import { breadcrumbJsonLd, jsonLdScript, seo, webPageJsonLd } from "../lib/seo.ts";
import { site } from "../lib/site.ts";
import { INSTALLS } from "../parts.gen.ts";
import runStylesheet from "../styles/run.css?url";

const TITLE = "How Claude Code designs a dashboard with Kesai";
const DESCRIPTION =
  "One prompt, 18 minutes, one finished dashboard. See the product screen Claude Code studied with Kesai, the parts it installed and what the design check made it fix.";

export const Route = createFileRoute("/design")({
  head: () => {
    const meta = seo({
      siteUrl: site.SITE_URL,
      siteName: site.SITE_NAME,
      title: TITLE,
      description: DESCRIPTION,
      path: "/design",
      image: `${site.SITE_URL.replace(/\/+$/, "")}${OG_IMAGES.design}`,
      imageWidth: 1200,
      imageHeight: 630,
    });
    return {
      ...meta,
      links: [
        ...meta.links,
        { rel: "stylesheet", href: runStylesheet },
        ...preloadScreen("/media/run/built"),
        ...preloadScreen("/media/stage/hole"),
      ],
      scripts: [
        jsonLdScript([
          webPageJsonLd(site.SITE_URL, {
            type: "TechArticle",
            name: TITLE,
            path: "/design",
            description: DESCRIPTION,
          }),
          breadcrumbJsonLd(site.SITE_URL, [{ name: "How it works", path: "/design" }]),
        ]),
      ],
    };
  },
  component: DesignPage,
});

function DesignPage() {
  // Links shared before the signs had their own page (/design#tell-dots) still land on the sign.
  useEffect(() => {
    if (/^#tell-[a-z-]+$/.test(location.hash)) location.replace(`${TELLS_PATH}${location.hash}`);
  }, []);
  return (
    <>
      <Prompted />
      <Studied />
      <Installed installs={INSTALLS} />
      <Checked />
      <Again />
    </>
  );
}
