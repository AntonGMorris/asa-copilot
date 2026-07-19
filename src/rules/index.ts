import { promises as fs } from "node:fs";
import * as path from "node:path";
import { fileURLToPath } from "node:url";

import { parse as parseYaml } from "yaml";

import type { Rule, Vertical } from "../types.js";

const RULES_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "rules");

interface RuleFile {
  category: string;
  description: string;
  citation_root: string;
  rules: Array<{
    id: string;
    title: string;
    summary: string;
    trigger_keywords?: string[];
    /**
     * Ships as a YAML literal-block string (one example per line) to avoid
     * quoting hell around apostrophes + inline double quotes. The loader
     * splits it into an array.
     */
    examples?: string;
    citation_url?: string;
    applicable_verticals: Vertical[];
    default_severity: Rule["defaultSeverity"];
  }>;
}

export async function loadAllRules(): Promise<Rule[]> {
  const entries = await fs.readdir(RULES_DIR, { withFileTypes: true });
  const rules: Rule[] = [];
  for (const entry of entries) {
    if (!entry.isFile()) continue;
    if (!entry.name.endsWith(".yml") && !entry.name.endsWith(".yaml")) continue;
    const raw = await fs.readFile(path.join(RULES_DIR, entry.name), "utf8");
    const parsed = parseYaml(raw) as RuleFile;
    for (const r of parsed.rules) {
      const examples = (r.examples ?? "")
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter((line) => line.length > 0);
      rules.push({
        id: r.id,
        category: parsed.category,
        title: r.title,
        summary: r.summary.trim(),
        triggerKeywords: r.trigger_keywords ?? [],
        examples,
        citationUrl: r.citation_url ?? parsed.citation_root,
        applicableVerticals: r.applicable_verticals,
        defaultSeverity: r.default_severity,
      });
    }
  }
  rules.sort((a, b) => a.id.localeCompare(b.id));
  return rules;
}

export function rulesForVertical(all: Rule[], vertical: Vertical): Rule[] {
  return all.filter(
    (r) => r.applicableVerticals.includes(vertical) || r.applicableVerticals.includes("general"),
  );
}
