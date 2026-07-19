import { describe, expect, it } from "vitest";

import { mapFindings, parseCheckerJson } from "../src/check.js";
import type { Rule } from "../src/types.js";

const RULES: Rule[] = [
  {
    id: "CAP-3.7",
    category: "Misleading",
    title: "Substantiation",
    summary: "Absolute claims need evidence.",
    triggerKeywords: [],
    examples: [],
    citationUrl: "https://example.com/cap-3-7",
    applicableVerticals: ["general"],
    defaultSeverity: "high",
  },
  {
    id: "CAP-3.32",
    category: "Prices",
    title: "Scarcity",
    summary: "Scarcity claims must be true.",
    triggerKeywords: [],
    examples: [],
    citationUrl: "https://example.com/cap-3-32",
    applicableVerticals: ["general"],
    defaultSeverity: "advisory",
  },
];

describe("parseCheckerJson", () => {
  it("parses a well-formed response", () => {
    const text = JSON.stringify({
      findings: [
        {
          ruleId: "CAP-3.7",
          quotedPhrase: "Clinically proven",
          severity: "high",
          reasoning: "no clinical evidence provided",
          suggestedRewrite: "May help improve wellbeing",
        },
      ],
      overallReasoning: "One high-risk health claim without substantiation.",
      modelConfidence: 0.82,
    });
    const parsed = parseCheckerJson(text);
    expect(parsed.findings).toHaveLength(1);
    expect(parsed.modelConfidence).toBe(0.82);
  });

  it("clamps modelConfidence to 0..1", () => {
    const text = JSON.stringify({ findings: [], overallReasoning: "", modelConfidence: 42 });
    expect(parseCheckerJson(text).modelConfidence).toBe(1);
  });

  it("throws on non-JSON output", () => {
    expect(() => parseCheckerJson("i can't do that")).toThrow(/non-JSON/);
  });
});

describe("mapFindings — grounding gate", () => {
  it("keeps findings whose ruleId matches a provided rule", () => {
    const out = mapFindings(
      [
        {
          ruleId: "CAP-3.7",
          quotedPhrase: "Clinically proven",
          severity: "high",
          reasoning: "no evidence",
          suggestedRewrite: "May help",
        },
      ],
      RULES,
    );
    expect(out).toHaveLength(1);
    expect(out[0]!.citationUrl).toBe("https://example.com/cap-3-7");
    expect(out[0]!.ruleTitle).toBe("Substantiation");
  });

  it("drops findings referencing a rule id NOT in the provided set (anti-hallucination)", () => {
    const out = mapFindings(
      [
        {
          ruleId: "CAP-999.99",
          quotedPhrase: "made up",
          severity: "high",
          reasoning: "invented rule",
          suggestedRewrite: "",
        },
      ],
      RULES,
    );
    expect(out).toHaveLength(0);
  });

  it("drops findings with empty quotedPhrase", () => {
    const out = mapFindings(
      [
        {
          ruleId: "CAP-3.7",
          quotedPhrase: "",
          severity: "high",
          reasoning: "no phrase",
          suggestedRewrite: "",
        },
      ],
      RULES,
    );
    expect(out).toHaveLength(0);
  });

  it("falls back to rule default severity when the model returns an unrecognised severity", () => {
    const out = mapFindings(
      [
        {
          ruleId: "CAP-3.7",
          quotedPhrase: "Clinically proven",
          severity: "medium",             // invalid
          reasoning: "",
          suggestedRewrite: "",
        },
      ],
      RULES,
    );
    expect(out[0]!.severity).toBe("high");
  });
});
