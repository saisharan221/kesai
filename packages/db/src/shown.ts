// `showsComponent` and `isCompareExcluded` from @cc/core as WHERE conditions, so a count, a list and
// a page always agree on which previews there are.
import { ICON_PACK_LIBRARIES, MISFILED_PREVIEWS, PREVIEW_QUALITY } from "@cc/core";
import { notInArray, type SQL, sql } from "drizzle-orm";
import { previews } from "./schema.ts";

/** One content box, with a JSON `null` read as "not measured" too. */
const boxOf = (state: "closed" | "open") =>
  sql`nullif(${previews.frame} -> ${sql.raw(`'${state}'`)}, 'null'::jsonb)`;

/** The box of the capture a tile shows (`shownBox` in @cc/core). */
const shownBox = sql`coalesce(case when ${previews.autoOpen} then ${boxOf("open")} end, ${boxOf("closed")})`;

/** Every type's smallest useful size, as one JSON object of `[width, height]`. */
const smallest = sql`(${JSON.stringify(PREVIEW_QUALITY.smallest)}::text)::jsonb`;

const atLeast = (side: "w" | "h") => {
  const index = side === "w" ? 0 : 1;
  const floor = sql.raw(String(PREVIEW_QUALITY.nothing[index]));
  return sql`(${shownBox} ->> ${sql.raw(`'${side}'`)})::numeric >= coalesce((${smallest} -> ${previews.componentType} ->> ${sql.raw(String(index))})::numeric, ${floor})`;
};

/** The preview's capture shows the component it is named after (`showsComponent`). */
export function shownPreview(): SQL {
  return sql`(${notInArray(previews.librarySlug, [...PREVIEW_QUALITY.unshowableLibraries])} and ${notInArray(previews.id, [...PREVIEW_QUALITY.brokenCaptures])} and (${shownBox} is null or (${atLeast("w")} and ${atLeast("h")})))`;
}

/**
 * A shown preview that is a true example of its type: no glyph from an icon pack, nothing filed
 * under the wrong type. For everything that puts previews of one type next to each other.
 */
export function comparablePreview(): SQL {
  return sql`(${shownPreview()} and ${notInArray(previews.librarySlug, [...ICON_PACK_LIBRARIES])} and ${notInArray(previews.id, [...MISFILED_PREVIEWS])})`;
}
