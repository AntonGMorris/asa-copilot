import Anthropic from "@anthropic-ai/sdk";

import type { CheckResult, Finding, Rule, Severity, Vertical } from "./types.js";
import { rulesForVertical } from "./rules/index.js";

const CHECKER_SYSTEM = `You are a strict UK marketing-copy compliance analyst.

You are given:
- A vertical (general, finance, health, gambling, alcohol) that determines which rule set applies.
- A list of RULES from the CAP Code + related codes — each with an id, title, summary, trigger examples, and citation URL.
- A piece of MARKETING COPY that a user wants to publish.

Your job: find phrases in the copy that risk breaching one or more of the given rules. Return exactly one JSON object matching this schema and nothing else:

{
  "findings": [
    {
      "ruleId": "<must be an id from the RULES list — do not invent>",
      "quotedPhrase": "<verbatim excerpt from the copy — as-written, not paraphrased>",
      "severity": "advisory" | "likely" | "high",
      "reasoning": "<1-2 sentences tying the quote to the specific rule>",
      "suggestedRewrite": "<safer alternative that removes the breach risk>"
    }
  ],
  "overallReasoning": "<one paragraph — biggest risks and general read of the copy>",
  "modelConfidence": <0.0 to 1.0>
}

Rules for you:
- ruleId MUST be from the provided RULES list. If nothing applies, return "findings": [].
- quotedPhrase MUST be verbatim from the copy. Do not paraphrase.
- Do not flag every hypothetical risk — focus on the phrases a reasonable ASA case officer would question.
- Severity mapping: 'advisory' = might be tightened; 'likely' = probable breach on current guidance; 'high' = clear breach or previously-upheld pattern.
- Lower modelConfidence if the copy is very short, ambiguous, or if you're uncertain which rule applies.
- Do not invent case law or adjudication references outside what's in the RULES list.`;

export interface Checker {
  check(copy: string, vertical: Vertical): Promise<CheckResult>;
}

export class ClaudeChecker implements Checker {
  constructor(
    private readonly client: Anthropic,
    private readonly model: string,
    private readonly allRules: Rule[],
  ) {}

  async check(copy: string, vertical: Vertical): Promise<CheckResult> {
    const applicableRules = rulesForVertical(this.allRules, vertical);
    const rulesPayload = applicableRules.map((r) => ({
      id: r.id,
      category: r.category,
      title: r.title,
      summary: r.summary,
      triggerKeywords: r.triggerKeywords,
      examples: r.examples,
      defaultSeverity: r.defaultSeverity,
    }));

    const userMessage = [
      `VERTICAL: ${vertical}`,
      "",
      "RULES (only reference these ids):",
      JSON.stringify(rulesPayload, null, 2),
      "",
      "MARKETING COPY:",
      copy,
      "",
      "Analyse now.",
    ].join("\n");

    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: 2500,
      system: CHECKER_SYSTEM,
      messages: [{ role: "user", content: userMessage }],
    });

    const text = extractText(response);
    const parsed = parseCheckerJson(text);
    const findings = mapFindings(parsed.findings, applicableRules);

    return {
      vertical,
      copySample: copy.slice(0, 200),
      wordCount: copy.split(/\s+/).filter(Boolean).length,
      findings,
      overallVerdict: overallVerdict(findings),
      overallReasoning: parsed.overallReasoning,
      modelConfidence: parsed.modelConfidence,
    };
  }
}

function extractText(response: Anthropic.Message): string {
  return response.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("")
    .trim();
}

interface RawFinding {
  ruleId: string;
  quotedPhrase: string;
  severity: string;
  reasoning: string;
  suggestedRewrite: string;
}

interface ParsedResponse {
  findings: RawFinding[];
  overallReasoning: string;
  modelConfidence: number;
}

export function parseCheckerJson(text: string): ParsedResponse {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end === -1) {
    throw new Error(`checker returned non-JSON output: ${text.slice(0, 200)}`);
  }
  const parsed = JSON.parse(text.slice(start, end + 1)) as {
    findings?: unknown;
    overallReasoning?: unknown;
    modelConfidence?: unknown;
  };
  const findings: RawFinding[] = Array.isArray(parsed.findings)
    ? parsed.findings.map((raw) => {
        const r = raw as Record<string, unknown>;
        return {
          ruleId: String(r.ruleId ?? ""),
          quotedPhrase: String(r.quotedPhrase ?? ""),
          severity: String(r.severity ?? "advisory"),
          reasoning: String(r.reasoning ?? ""),
          suggestedRewrite: String(r.suggestedRewrite ?? ""),
        };
      })
    : [];
  return {
    findings,
    overallReasoning: String(parsed.overallReasoning ?? "").trim(),
    modelConfidence: clamp01(Number(parsed.modelConfidence ?? 0)),
  };
}

/**
 * Drop findings whose ruleId is not in the provided rule set — this is the
 * grounding gate. Every finding that ships back to the caller must map to a
 * real rule with a real citation URL.
 */
export function mapFindings(raw: RawFinding[], applicableRules: Rule[]): Finding[] {
  const byId = new Map(applicableRules.map((r) => [r.id, r]));
  const out: Finding[] = [];
  for (const f of raw) {
    const rule = byId.get(f.ruleId);
    if (!rule) continue; // model hallucinated a rule id — drop it
    if (!f.quotedPhrase) continue;
    out.push({
      ruleId: rule.id,
      ruleTitle: rule.title,
      citationUrl: rule.citationUrl,
      severity: normaliseSeverity(f.severity, rule.defaultSeverity),
      quotedPhrase: f.quotedPhrase,
      reasoning: f.reasoning,
      suggestedRewrite: f.suggestedRewrite,
    });
  }
  return out;
}

function normaliseSeverity(input: string, fallback: Severity): Severity {
  const lower = input.toLowerCase();
  if (lower === "advisory" || lower === "likely" || lower === "high") return lower;
  return fallback;
}

function overallVerdict(findings: Finding[]): CheckResult["overallVerdict"] {
  if (findings.length === 0) return "clean";
  if (findings.some((f) => f.severity === "high")) return "high-risk";
  if (findings.some((f) => f.severity === "likely")) return "review-recommended";
  return "advisory";
}

function clamp01(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return Math.max(0, Math.min(1, n));
}
