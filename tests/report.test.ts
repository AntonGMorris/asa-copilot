import { describe, expect, it } from "vitest";

import { renderMarkdown } from "../src/report.js";
import type { CheckResult } from "../src/types.js";

function base(overrides: Partial<CheckResult> = {}): CheckResult {
  return {
    vertical: "general",
    copySample: "Sample copy...",
    wordCount: 20,
    findings: [],
    overallVerdict: "clean",
    overallReasoning: "Nothing obvious.",
    modelConfidence: 0.9,
    ...overrides,
  };
}

describe("renderMarkdown", () => {
  it("renders a clean report", () => {
    const md = renderMarkdown(base());
    expect(md).toContain("**Overall verdict:** CLEAN");
    expect(md).toContain("_No findings on the checked rule set._");
  });

  it("renders findings sorted with high-risk first", () => {
    const md = renderMarkdown(
      base({
        overallVerdict: "high-risk",
        findings: [
          {
            ruleId: "CAP-3.32",
            ruleTitle: "Scarcity",
            severity: "advisory",
            quotedPhrase: "only 3 left",
            reasoning: "check inventory",
            suggestedRewrite: "limited stock available",
            citationUrl: "https://x/32",
          },
          {
            ruleId: "CAP-3.7",
            ruleTitle: "Substantiation",
            severity: "high",
            quotedPhrase: "clinically proven",
            reasoning: "no evidence",
            suggestedRewrite: "may help",
            citationUrl: "https://x/7",
          },
        ],
      }),
    );
    const highIdx = md.indexOf("clinically proven");
    const advisoryIdx = md.indexOf("only 3 left");
    expect(highIdx).toBeGreaterThan(-1);
    expect(advisoryIdx).toBeGreaterThan(highIdx);   // high comes first
    expect(md).toContain("HIGH RISK · CAP-3.7");
  });

  it("includes rule citation URLs", () => {
    const md = renderMarkdown(
      base({
        findings: [
          {
            ruleId: "CAP-3.7",
            ruleTitle: "Substantiation",
            severity: "high",
            quotedPhrase: "clinically proven",
            reasoning: "no evidence",
            suggestedRewrite: "may help",
            citationUrl: "https://x/citation",
          },
        ],
        overallVerdict: "high-risk",
      }),
    );
    expect(md).toContain("[CAP-3.7](https://x/citation)");
  });
});
