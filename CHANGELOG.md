# Changelog

All notable changes to this project are documented here. Follows [Keep a Changelog](https://keepachangelog.com/) and [Semantic Versioning](https://semver.org/).

## [0.1.0] — 2026-07-19

### Added
- Curated CAP Code rules corpus: ~22 rules across 8 categories (misleading, prices, comparisons, health, environmental, finance, gambling, testimonials). Rules are my own summaries + triggers with citation URLs back to the ASA/CAP official pages — not a verbatim reproduction of the code.
- `ClaudeChecker`: sends the copy + applicable rules to Claude and gets structured findings. Enforces grounding — every finding must cite a rule ID from the provided set, or it's dropped.
- CLI: `asacopilot check --file copy.md [--vertical general|finance|health|gambling|alcohol]`, `asacopilot list-rules`.
- Markdown report renderer: verdict + reasoning per finding + suggested rewrite + citation URL. Sorted high-risk first.
- Every check wrapped with [`@antonmorris/audit-log-llm`](https://github.com/AntonGMorris/audit-log-llm).
- Vitest suite (14 tests) covering rule loading, vertical filtering, checker JSON parsing, the grounding gate (hallucinated rule IDs dropped), and report rendering.
- GitHub Actions CI on Node 20 & 22.
