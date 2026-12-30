import { describe, expect, test } from "bun:test";
import { PATTERNS } from "./design-playbook.ts";
import { UX_RULES, uxRulesForPattern } from "./ux-rules.ts";

describe("UX_RULES", () => {
  test("every playbook pattern has at least one pattern-specific rule plus global rules", () => {
    const ids = new Set<string>();
    for (const r of UX_RULES) {
      expect(ids.has(r.id)).toBe(false);
      ids.add(r.id);
      expect(r.title.length).toBeGreaterThan(8);
      expect(r.rule.length).toBeGreaterThan(20);
      expect(r.why.length).toBeGreaterThan(15);
      expect(r.avoid.length).toBeGreaterThan(10);
    }

    for (const pattern of PATTERNS) {
      const specific = uxRulesForPattern(pattern, false);
      expect(specific.length).toBeGreaterThan(0);
      const withGlobal = uxRulesForPattern(pattern, true);
      expect(withGlobal.length).toBeGreaterThan(specific.length);
    }
  });
});
