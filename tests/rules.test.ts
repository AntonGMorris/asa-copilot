import { describe, expect, it } from "vitest";

import { loadAllRules, rulesForVertical } from "../src/rules/index.js";

describe("rules corpus", () => {
  it("loads all rule files without error", async () => {
    const rules = await loadAllRules();
    expect(rules.length).toBeGreaterThanOrEqual(20);
  });

  it("every rule has an id, title, summary, citation URL, and severity", async () => {
    const rules = await loadAllRules();
    for (const r of rules) {
      expect(r.id).toMatch(/^CAP-\d+/);
      expect(r.title.length).toBeGreaterThan(0);
      expect(r.summary.length).toBeGreaterThan(20);
      expect(r.citationUrl).toMatch(/^https:\/\/www\.asa\.org\.uk/);
      expect(["advisory", "likely", "high"]).toContain(r.defaultSeverity);
      expect(r.applicableVerticals.length).toBeGreaterThan(0);
    }
  });

  it("rule ids are unique across the corpus", async () => {
    const rules = await loadAllRules();
    const ids = rules.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("rulesForVertical returns general + specific rules for a chosen vertical", async () => {
    const all = await loadAllRules();
    const finance = rulesForVertical(all, "finance");
    expect(finance.some((r) => r.applicableVerticals.includes("finance"))).toBe(true);
    expect(finance.some((r) => r.applicableVerticals.includes("general"))).toBe(true);

    const generalOnly = rulesForVertical(all, "general");
    // Finance-only rules should NOT show up in general.
    expect(generalOnly.every((r) => r.applicableVerticals.includes("general"))).toBe(true);
    expect(generalOnly.some((r) => r.applicableVerticals.includes("finance") && !r.applicableVerticals.includes("general"))).toBe(false);
  });
});
