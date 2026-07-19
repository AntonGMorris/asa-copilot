export type Vertical = "general" | "finance" | "health" | "gambling" | "alcohol";

export type Severity = "advisory" | "likely" | "high";

export interface Rule {
  id: string;                // e.g. "CAP-3.1", "CAP-3.7"
  category: string;          // human-readable category label
  title: string;             // short description
  summary: string;           // 1-3 sentence plain-English summary (own words)
  triggerKeywords: string[]; // hints that MAY indicate this rule is relevant
  examples: string[];        // example phrases that would breach
  citationUrl: string;       // link back to CAP / ASA official text
  applicableVerticals: Vertical[];  // ["general"] = always relevant
  defaultSeverity: Severity;
}

export interface Finding {
  ruleId: string;
  ruleTitle: string;
  citationUrl: string;
  severity: Severity;
  quotedPhrase: string;    // verbatim excerpt from the copy under review
  reasoning: string;        // 1-2 sentences tying the quote to the rule
  suggestedRewrite: string; // safer alternative
}

export interface CheckResult {
  vertical: Vertical;
  copySample: string;       // first ~200 chars of the copy for context
  wordCount: number;
  findings: Finding[];
  overallVerdict: "clean" | "advisory" | "review-recommended" | "high-risk";
  overallReasoning: string;
  modelConfidence: number;
}
