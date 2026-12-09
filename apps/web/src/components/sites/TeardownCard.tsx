// A teardown as a card: the product's part, large, its name and at most two short lines. Used by
// /sites (one card per product) and a pattern page with few entries (one card per product's part).
import { Link } from "@tanstack/react-router";
import { createElement } from "react";
import type { GalleryPart, LogoView } from "../../lib/sites.server.ts";
import { partSlug } from "../../lib/sites.ts";
import { CropStage } from "./Crop.tsx";
import { SiteLogo } from "./SiteLogo.tsx";

const STAGE = "aspect-[16/10] shadow-tile transition-shadow duration-200 group-hover:shadow-lift";

/**
 * The part a card shows on a dark page: the card's own part when it has a dark capture, else the
 * first of `others` that does (a light capture glares on a dark page), else the card's own part.
 */
export function darkPartFor(part: GalleryPart, others: readonly GalleryPart[]): GalleryPart {
  if (part.crop.dark) return part;
  return others.find((p) => p.crop.dark) ?? part;
}

export function TeardownCard({
  slug,
  name,
  logo,
  part,
  darkPart = part,
  reviewed,
  lead,
  detail,
  eager = false,
  heading = "span",
  opens = "product",
}: {
  slug: string;
  name: string;
  logo: LogoView | null;
  /** The part the card links to and shows on a light page. */
  part: GalleryPart;
  /** The part shown on a dark page (`darkPartFor`). */
  darkPart?: GalleryPart;
  reviewed: boolean;
  /** "3 parts, 1 kit ready" */
  lead: string;
  /** A muted second line, when there is one. */
  detail?: string | null;
  eager?: boolean;
  /** The element for the product name: "h2" or "h3" when cards are a page's sections. */
  heading?: "span" | "h2" | "h3";
  /** Where the card goes: the product's page of components, or this part's own page. */
  opens?: "product" | "part";
}) {
  const stage = (p: GalleryPart) => (
    <CropStage
      crop={p.crop}
      alt={`${name}: ${p.label}`}
      eager={eager}
      pad="p-6"
      fit
      className={STAGE}
    />
  );
  return (
    <Link
      to={opens === "part" ? "/sites/$slug/$part" : "/sites/$slug"}
      params={opens === "part" ? { slug, part: partSlug(part.key) } : { slug }}
      className="group flex min-w-0 flex-col gap-4 rounded-card outline-offset-4"
    >
      {darkPart === part ? (
        stage(part)
      ) : (
        <>
          <div className="dark:hidden">{stage(part)}</div>
          <div className="hidden dark:block">{stage(darkPart)}</div>
        </>
      )}
      <span className="flex min-w-0 flex-col gap-1 px-1">
        <span className="flex min-w-0 items-center gap-2">
          <SiteLogo name={name} logo={logo} size={16} />
          {createElement(
            heading,
            { className: "truncate text-ui font-medium tracking-normal text-fg" },
            name,
          )}
          {reviewed && <span className="shrink-0 text-meta text-fg-muted">Reviewed</span>}
        </span>
        <span className="text-ui text-fg">{lead}</span>
        {detail && <span className="text-caption text-fg-muted">{detail}</span>}
      </span>
    </Link>
  );
}
