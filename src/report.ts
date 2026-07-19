import type { CheckResult, Finding, Severity } from "./types.js";

const VERDICT_LABEL: Record<CheckResult["overallVerdict"], string> = {
  clean: "CLEAN",
  advisory: "ADVISORY",
  "review-recommended": "REVIEW RECOMMENDED",
  "high-risk": "HIGH RISK",
};

const SEVERITY_LABEL: Record<Severity, string> = {
  advisory: "advisory",
  likely: "LIKELY BREACH",
  high: "HIGH RISK",
};

export function renderMarkdown(result: CheckResult): string {
  const lines: string[] = [];
  lines.push(`# asa-copilot report`);
  lines.push("");
  lines.push(`- **Overall verdict:** ${VERDICT_LABEL[result.overallVerdict]}`);
  lines.push(`- **Vertical:** ${result.vertical}`);
  lines.push(`- **Word count:** ${result.wordCount}`);
  lines.push(`- **Model confidence:** ${result.modelConfidence.toFixed(2)}`);
  lines.push("");
  lines.push(`> ${result.overallReasoning}`);
  lines.push("");

  if (result.findings.length === 0) {
    lines.push("## Findings");
    lines.push("");
    lines.push("_No findings on the checked rule set._");
    lines.push("");
    return trailingLegal(lines);
  }

  const counts = countBySeverity(result.findings);
  lines.push(`## Findings · ${result.findings.length} total`);
  lines.push("");
  lines.push(
    `${counts.high} high-risk · ${counts.likely} likely · ${counts.advisory} advisory`,
  );
  lines.push("");

  const ordered = [...result.findings].sort((a, b) => severityWeight(b.severity) - severityWeight(a.severity));
  for (const f of ordered) {
    lines.push(`### ${SEVERITY_LABEL[f.severity]} · ${f.ruleId} — ${f.ruleTitle}`);
    lines.push("");
    lines.push(`> **Quoted phrase:** "${f.quotedPhrase}"`);
    lines.push("");
    lines.push(`**Why it's a risk:** ${f.reasoning}`);
    lines.push("");
    if (f.suggestedRewrite) {
      lines.push(`**Suggested rewrite:** ${f.suggestedRewrite}`);
      lines.push("");
    }
    lines.push(`**Rule citation:** [${f.ruleId}](${f.citationUrl})`);
    lines.push("");
  }

  return trailingLegal(lines);
}

function trailingLegal(lines: string[]): string {
  lines.push("---");
  lines.push("");
  lines.push(
    "_asa-copilot v0.1 — pre-publication check tool. Not a legal opinion. Verify against the full CAP Code and consult a lawyer for high-risk categories._",
  );
  return lines.join("\n");
}

function countBySeverity(findings: Finding[]): Record<Severity, number> {
  const out: Record<Severity, number> = { advisory: 0, likely: 0, high: 0 };
  for (const f of findings) out[f.severity]++;
  return out;
}

function severityWeight(s: Severity): number {
  return s === "high" ? 3 : s === "likely" ? 2 : 1;
}
