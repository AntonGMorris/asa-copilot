# asa-copilot

[![CI](https://github.com/AntonGMorris/asa-copilot/actions/workflows/ci.yml/badge.svg)](https://github.com/AntonGMorris/asa-copilot/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/node-%3E%3D20-brightgreen.svg)](https://nodejs.org)

**Pre-publication check for UK marketing copy against the CAP Code.**

Paste an ad, landing page, or email — get back the risky phrases with the specific CAP rule each may breach, a severity rating, and a suggested rewrite. Grounded in a curated rule corpus with citation URLs on every finding, so the reasoning is defensible.

> **Status: alpha (v0.1).** CLI + ~22 rules across 8 categories. ASA-adjudication corpus and a Next.js paste-and-check UI on the roadmap.

---

## Why

General-purpose LLMs will confidently invent CAP rule numbers and cite adjudications that don't exist. A narrow tool grounded in the actual rule text with links to real ASA pages gives you a defensible answer — the whole game for compliance work is the audit trail.

## Install

```bash
git clone https://github.com/AntonGMorris/asa-copilot
cd asa-copilot
npm install
cp .env.example .env    # add ANTHROPIC_API_KEY
```

Requires Node.js 20+ and a Claude API key.

## Quick start

```bash
# Check a file
asacopilot check --file examples/copy.example.md

# Or check inline text
asacopilot check --text "Guaranteed lowest price in the UK, clinically proven to make you happier."

# Filter to a specific vertical (surfaces additional rules)
asacopilot check --file landing.md --vertical finance

# See every rule in the bundled corpus
asacopilot list-rules --vertical general
```

## What a run looks like

```
# asa-copilot report

- Overall verdict: HIGH RISK
- Vertical: general
- Word count: 42
- Model confidence: 0.87

## Findings · 3 total
2 high-risk · 1 likely · 0 advisory

### HIGH RISK · CAP-3.7 — Substantiation
> Quoted phrase: "Guaranteed lowest price in the UK"

Why it's a risk: Absolute superlatives ("guaranteed", "lowest in the UK")
require documentary substantiation the marketer holds before publication.

Suggested rewrite: Competitive pricing across our range — see our price
match guarantee for details.

Rule citation: CAP-3.7 (https://www.asa.org.uk/type/non_broadcast/code_section/03.html)
```

## Rules corpus (v0.1)

22 rules across 8 categories, curated from the CAP Code:

| Category | Rules | Applies to |
|---|---|---|
| Misleading claims | CAP-3.1, 3.3, 3.7, 3.11 | general |
| Prices, savings, offers | CAP-3.17, 3.24, 3.28, 3.32 | general |
| Comparisons | CAP-3.33, 3.42 | general |
| Testimonials & endorsements | CAP-3.45, 3.47 | general |
| Environmental claims | CAP-11.1, 11.4 | general |
| Health & beauty | CAP-12.1, 12.13, 12.20 | health |
| Financial services | CAP-14.1, 14.5, 14.15 | finance |
| Gambling | CAP-16.1, 16.3, 16.6 | gambling |

Every rule has a plain-English summary (my words, not verbatim CAP text), trigger keywords, example breaches, and a citation URL back to the official ASA page. Add your own by dropping a YAML file in `src/rules/`.

## The grounding guarantee

The checker's system prompt requires every finding to reference a rule ID from the provided corpus — no free-form invention. The post-processing layer then drops any finding whose `ruleId` doesn't match a real rule. If Claude hallucinates a rule, it's silently discarded before it reaches the report.

This is the difference between "an LLM wrote a compliance opinion" and "a compliance signal you can defend in a case-officer meeting."

## Audit trail

Every check is wrapped with [`@antonmorris/audit-log-llm`](https://github.com/AntonGMorris/audit-log-llm). Query later:

```bash
audit-log-llm query --system asa-copilot.check --confidence-lt 0.7
audit-log-llm forget-session check_<hash>       # right-to-erasure per document
```

## Roadmap

- **v0.2** — Corpus expansion to ~60 rules, including CAP Section 5 (children), Section 15 (motoring), and BCAP overlay rules for broadcast.
- **v0.3** — ASA adjudication corpus (published rulings 2020+) as retrieval-augmented context, so findings can cite prior rulings by URL alongside the rule.
- **v0.4** — Next.js paste-and-check UI. Highlight the flagged phrases inline in the source copy.
- **v0.5** — Bulk mode: point at a folder of marketing assets, get a per-file report + aggregate breach summary across the batch.

## Honest caveats

- **Not a legal opinion.** This is a pre-publication signal tool. For high-risk categories (health, finance, gambling, environmental), consult a specialist lawyer before ship.
- **Curated rule subset.** The v0.1 corpus is 22 rules — the full CAP Code has hundreds. High-severity common breaches are covered; niche cases may not be.
- **Grounded in the rule text I provided, not the full CAP Code.** If a breach lives in a rule outside the corpus, the checker won't flag it. Corpus grows in v0.2.
- **LLM confidence is not compliance confidence.** Treat the tool as a first-pass triage — spot obvious issues, save legal review for the ambiguous ones.

## Part of the AI-governance stack

This repo is one of seven that ship together as a coherent AI-governance stack. Each is standalone; they compose.

| Repo | What it is |
|---|---|
| [`companies-house-mcp`](https://github.com/AntonGMorris/companies-house-mcp) | Production-grade MCP server for the UK Companies House API. |
| [`prompt-injection-lab`](https://github.com/AntonGMorris/prompt-injection-lab) | Automated red-team suite. |
| [`hitl-review`](https://github.com/AntonGMorris/hitl-review) | Drop-in human-in-the-loop review queue + browser dashboard. |
| [`audit-log-llm`](https://github.com/AntonGMorris/audit-log-llm) | GDPR-friendly structured audit logging for LLM calls. |
| [`lead-qual-agent`](https://github.com/AntonGMorris/lead-qual-agent) | Agent that scores inbound leads and drafts first-touch outreach. |
| [`invoice-pipeline`](https://github.com/AntonGMorris/invoice-pipeline) | PDF invoices in, validated + reviewed records out. |
| [`asa-copilot`](https://github.com/AntonGMorris/asa-copilot) | **You are here.** Pre-publication UK marketing-copy check. |

Built and maintained by [Anton Morris](https://antonmorris.co.uk).

## License

MIT. See `LICENSE`.
