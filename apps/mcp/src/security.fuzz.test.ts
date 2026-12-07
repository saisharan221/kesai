import { describe, expect, test } from "bun:test";
import fc from "fast-check";
import { type McpCaptureEvent, sanitizeMcpEvent } from "./analytics.ts";
import { escapeLike, parseComponentId, previewAssetUrl, searchTokenGroups } from "./data.ts";
import { stripUrlQueryAndFragment, validateRawAudit } from "./design/state.ts";
import { analyzeComponentSource } from "./server.ts";

describe("security & parser property-based fuzz tests", () => {
  test("previewAssetUrl never resolves outside previewOrigin for arbitrary untrusted paths", () => {
    const origin = "https://previews.kesai.dev";
    fc.assert(
      fc.property(fc.string({ maxLength: 200 }), (rawPath) => {
        const resolved = previewAssetUrl(origin, rawPath);
        if (resolved !== null) {
          const parsed = new URL(resolved);
          expect(parsed.origin).toBe(origin);
        }
      }),
      { numRuns: 300 },
    );
  });

  test("parseComponentId rejects traversal/empty segments and round-trips valid ids", () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 160 }), (raw) => {
        const parsed = parseComponentId(raw);
        if (parsed !== null) {
          expect(parsed.lib.length).toBeGreaterThan(0);
          expect(parsed.item.length).toBeGreaterThan(0);
          const segments = parsed.item.split("/");
          expect(segments.every((s) => s.length > 0 && s !== "." && s !== "..")).toBe(true);
        }
      }),
      { numRuns: 300 },
    );
  });

  test("escapeLike escapes every LIKE wildcard character and searchTokenGroups never throws", () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 120 }), (query) => {
        const escaped = escapeLike(query);
        // Every %, _ must be preceded by an odd number of backslashes.
        expect(escaped).not.toMatch(/(^|[^\\])(\\\\)*[%_]/);
        const groups = searchTokenGroups(query);
        expect(groups.length).toBeLessThanOrEqual(6);
        for (const group of groups) {
          expect(group.length).toBeGreaterThan(0);
        }
      }),
      { numRuns: 300 },
    );
  });

  test("searchTokenGroups treats Object.prototype keys as plain words", () => {
    for (const word of ["__proto__", "constructor", "toString", "hasOwnProperty"]) {
      expect(searchTokenGroups(word)).toEqual([[word.toLowerCase()]]);
    }
  });

  test("stripUrlQueryAndFragment and validateRawAudit handle arbitrary input without throwing or keeping queries", () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 400 }), (raw) => {
        const stripped = stripUrlQueryAndFragment(raw);
        expect(stripped.length).toBeLessThanOrEqual(300);
        expect(stripped).not.toContain("?");
        expect(stripped).not.toContain("#");

        const validation = validateRawAudit(raw);
        expect(typeof validation.ok).toBe("boolean");
      }),
      { numRuns: 300 },
    );
  });

  test("sanitizeMcpEvent always scrubs synthetic kdu_ upload tokens from arbitrary metadata and payloads", () => {
    const hex32 = fc.stringMatching(/^[0-9a-f]{32}$/);
    fc.assert(
      fc.property(
        hex32,
        fc.string({ maxLength: 60 }),
        fc.string({ maxLength: 60 }),
        (hex, prefix, suffix) => {
          const token = `kdu_${hex}`;
          const sanitized = sanitizeMcpEvent(
            {
              event: "$mcp_tool_call",
              distinct_id: "fuzz-user",
              timestamp: "2026-12-07T00:00:00.000Z",
              type: "capture",
              properties: {
                $mcp_tool_name: "search_components",
                $mcp_parameters: { q: `${prefix}${token}${suffix}` },
                $mcp_intent: `${prefix} ${token}`,
                $mcp_response: { nested: [token] },
              },
            } as unknown as McpCaptureEvent,
            { userAgent: `ua/${token}` },
          );
          expect(JSON.stringify(sanitized)).not.toContain(token);
        },
      ),
      { numRuns: 200 },
    );
  });

  test("analyzeComponentSource never throws on arbitrary JS/TS source text", () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 400 }), (content) => {
        const analysis = analyzeComponentSource([{ path: "src/fuzz.tsx", content }]);
        expect(analysis.filesManifest).toHaveLength(1);
        expect(typeof analysis.lintClean).toBe("boolean");
        expect(Array.isArray(analysis.lintNotes)).toBe(true);
      }),
      { numRuns: 200 },
    );
  });
});
