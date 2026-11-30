# Changelog

All notable changes to this project will be documented in this file.

## [1.0.0] - 2026-11-29

### Added
- Static HTML & metadata analyzer (`src/analyzers/html.js`) with numeric/named entity decoding, heading hierarchy verification, `max-image-preview:large` checks, JSON-LD `@graph` inspection, and hidden prompt-injection / back-button hijack detection.
- RFC 9309 `robots.txt` wildcard & end-anchor evaluator (`src/analyzers/fetcher.js`), `/llms.txt` discovery check, and `Accept: text/markdown` + `Vary: Accept` negotiation probing.
- 100-point scoring rubric (`src/analyzers/scorer.js`) spanning SEO, Bot/Crawl Infrastructure (BCO), Answer Engine (AEO), Generative Engine (GEO), and Search/Agent Experience (SXO/AXO).
- Concurrent BFS site crawler (`src/analyzers/crawler.js`) for live origins (including `<sitemapindex>`) and static build folders, detecting broken links, redirect chains, duplicate titles/descriptions, H1 cannibalization, orphan pages, click depth, and near-duplicate programmatic pages.
- HTML-to-Agent Markdown converter (`src/converters/markdown.js`) and IndexNow client (`src/protocols/indexnow.js`).
- Zero-dependency `stdio` MCP server (`scripts/mcp-server.mjs`) with binary-safe `Content-Length` and NDJSON framing, plus Antigravity Plugin manifest (`plugin.json`), `/seo-audit` skill, `seo-auditor` agent, and `seo-guardrails` rule.
