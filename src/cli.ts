#!/usr/bin/env node
import { promises as fs } from "node:fs";
import { createHash } from "node:crypto";
import * as path from "node:path";

import Anthropic from "@anthropic-ai/sdk";
import { AuditLog, FileStore } from "@antonmorris/audit-log-llm";

import { ClaudeChecker } from "./check.js";
import { defaultConfig } from "./config.js";
import { renderMarkdown } from "./report.js";
import { loadAllRules } from "./rules/index.js";
import type { CheckResult, Vertical } from "./types.js";

async function main(): Promise<void> {
  const [command, ...rest] = process.argv.slice(2);
  if (!command || command === "help" || command === "--help" || command === "-h") {
    printHelp();
    return;
  }

  switch (command) {
    case "check":
      return checkCmd(parseArgs(rest));
    case "list-rules":
      return listRulesCmd(parseArgs(rest));
    default:
      console.error(`unknown command: ${command}\n`);
      printHelp();
      process.exit(1);
  }
}

function printHelp(): void {
  console.log(`asacopilot — pre-publication UK marketing-copy check

Usage:
  asacopilot check --file copy.md  [--vertical general|finance|health|gambling|alcohol]  [--out reports/]
  asacopilot check --text "..."   [--vertical general]
  asacopilot list-rules            [--vertical general]

Required env:
  ANTHROPIC_API_KEY   Claude API key

Optional env:
  ASACOPILOT_MODEL    Override the Claude model (default: claude-sonnet-4-6)
`);
}

async function checkCmd(args: Record<string, string>): Promise<void> {
  const copy = await resolveCopy(args);
  const vertical = (args.vertical ?? "general") as Vertical;
  const outDir = args.out ?? "./reports";

  const rules = await loadAllRules();
  const config = defaultConfig();
  const client = new Anthropic();
  const audit = new AuditLog({ storage: new FileStore(config.auditDbPath) });

  const rawChecker = new ClaudeChecker(client, config.model, rules);
  const auditedCheck = audit.wrap<[{ copy: string; vertical: Vertical }], CheckResult>(
    (arg) => rawChecker.check(arg.copy, arg.vertical),
    {
      system: "asa-copilot.check",
      promptVersion: "v0.1",
      model: config.model,
      extract: (out) => ({ model: config.model, confidence: out.modelConfidence }),
    },
  );

  const sessionId = "check_" + shortHash(copy);
  const result = await auditedCheck({ sessionId }, { copy, vertical });

  const md = renderMarkdown(result);
  console.log("");
  console.log(md);

  const stamp = new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
  await fs.mkdir(outDir, { recursive: true });
  const mdPath = path.join(outDir, `report-${stamp}.md`);
  const jsonPath = path.join(outDir, `report-${stamp}.json`);
  await fs.writeFile(mdPath, md, "utf8");
  await fs.writeFile(jsonPath, JSON.stringify(result, null, 2), "utf8");

  console.error(`\n→ ${mdPath}`);
  console.error(`→ ${jsonPath}`);

  if (result.overallVerdict === "high-risk") process.exit(1);
}

async function listRulesCmd(args: Record<string, string>): Promise<void> {
  const rules = await loadAllRules();
  const vertical = (args.vertical ?? "general") as Vertical;
  const filtered = rules.filter(
    (r) => r.applicableVerticals.includes(vertical) || r.applicableVerticals.includes("general"),
  );
  console.log(`asa-copilot corpus — ${filtered.length} rules applicable to vertical=${vertical}\n`);
  for (const r of filtered) {
    console.log(`  ${r.id.padEnd(10)} [${r.defaultSeverity.padEnd(8)}]  ${r.category} · ${r.title}`);
  }
}

async function resolveCopy(args: Record<string, string>): Promise<string> {
  if (args.file) return fs.readFile(args.file, "utf8");
  if (args.text) return args.text;
  console.error("asacopilot check: pass --file <path> or --text \"...\"");
  process.exit(1);
}

function shortHash(text: string): string {
  return createHash("sha256").update(text).digest("hex").slice(0, 10);
}

function parseArgs(tokens: string[]): Record<string, string> {
  const out: Record<string, string> = {};
  for (let i = 0; i < tokens.length; i++) {
    const tok = tokens[i]!;
    if (!tok.startsWith("--")) continue;
    const key = tok.slice(2);
    const next = tokens[i + 1];
    if (next && !next.startsWith("--")) {
      out[key] = next;
      i++;
    } else {
      out[key] = "true";
    }
  }
  return out;
}

main().catch((err: unknown) => {
  const message = err instanceof Error ? err.stack ?? err.message : String(err);
  console.error("asacopilot:", message);
  process.exit(1);
});
