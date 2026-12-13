# Scoring Methodology & Technical Specification

`f-seo` evaluates pages on a deterministic **100-point rubric** grouped into five operational pillars, paired with site-wide graph diagnostics when running `crawl`.

## Pillar Weights

| Pillar | Max Points | Scope |
| :--- | :---: | :--- |
| **1. SEO Foundations** | `25` | `<title>` (50–60 chars), meta description (130–155 chars), self-referencing canonical, `<html lang>`, `max-image-preview:large`, `hreflang` + `x-default`, single `<h1>`, sequential heading outline, internal links & anchor text, image `alt` attributes, Open Graph tags |
| **2. Bot & Crawl Infra (BCO)** | `20` | HTTP 200 & redirect hop budget, Zero-JS static body parity, text-to-HTML token efficiency, RFC 9309 `robots.txt` access for search & AI citation crawlers, `/sitemap.xml`, `/llms.txt`, HTTPS/HSTS, `Vary: Accept` cache safety on `text/markdown` negotiation, anti-cloaking & back-button hijack checks |
| **3. Answer Engine (AEO)** | `15` | Question-phrased `<h2>`/`<h3>` headings, 35–75 word answer-first lead paragraphs, semantic `<table>` and `<ul>`/`<ol>` extractability |
| **4. Generative & AI (GEO/AIO)** | `25` | Quantitative metric density in the opening 30% of the document, document-wide statistical backing, quotations/source attributions, valid JSON-LD `@graph` with `sameAs` and authorship/entity typing, 90-day modification recency |
| **5. Experience & Agents (SXO/AXO)** | `15` | Mobile viewport, explicit image dimensions (CLS), hero image LCP priority (`fetchpriority="high"` without `loading="lazy"`), zero synchronous `<head>` scripts (INP/LCP), HTML5 landmarks (`<main>`, `<header>`), native `<button>`/`<form>`/`SearchAction` affordances |

## Verify a finding on a bilingual site

Take a pair of translated pages and record their final URLs after redirects. Check that each page points to itself as canonical and that the two language links point back to each other. A language switcher that works in the browser can still mask a canonical pointing both versions at the same URL.

For a concrete example, compare the [English checklist](https://tanhastudio.com/en/guides/seo-geo-aeo-website-checklist/) and [Vietnamese checklist](https://tanhastudio.com/huong-dan/chuan-seo-geo-aeo-website/) from TanHa Studio. Save the HTML for each language and compare the canonical and alternate links with the URLs in the crawl report. If they disagree, record the final response URL and the exact link tag before changing the template.

## Key Technical Rationale

### 1. Static HTML Parity vs. Client-Side Rendering
While `Googlebot` and `Bingbot` run headless Chromium rendering queues, AI retrieval crawlers (`OAI-SearchBot`, `Claude-SearchBot`, `PerplexityBot`) inspect raw initial server HTML without executing client JavaScript bundles. Pages returning an empty `<div id="root"></div>` mount node with `< 60` visible words are flagged as `P0` blockers.

### 2. Three-Tier Crawler Governance (RFC 9309)
AI operators separate user-agents into three distinct roles:
1. **Search & Citation Indexers** (`OAI-SearchBot`, `Claude-SearchBot`, `PerplexityBot`, `Googlebot`, `Bingbot`) — index pages to surface clickable citations in search results.
2. **User-Initiated Fetchers** (`ChatGPT-User`, `Perplexity-User`, `Claude-User`) — fetch a URL on demand when a user supplies it in a prompt.
3. **Model Training Crawlers** (`GPTBot`, `ClaudeBot`, `Google-Extended`, `Applebot-Extended`, `CCBot`) — collect pre-training corpora.

Blocking all AI user-agents indiscriminately removes a domain from citation-backed search results. The default `balanced` template permits groups 1 and 2 while opting out of group 3.

### 3. Schema.org Lifecycle Accuracy
Google retired `HowTo` rich results in September 2023 and retired `FAQPage` rich results across all websites in May 2026. `f-seo` flags deprecated SERP expectations while verifying high-utility entity graphs (`Organization`, `LocalBusiness`, `WebSite`, `BreadcrumbList`, `Article` + `Person`, `Product`, `SoftwareApplication`).

### 4. Site-Wide Graph Penalties
During `f-seo crawl`, `siteHealthScore` starts from the mean page score and deducts bounded structural penalties for:
- Broken internal links (`4xx` / `5xx`)
- Exact duplicate `<title>` or `<meta name="description">` groups
- Competing pages sharing an identical `<h1>` (topic cannibalization)
- Orphan pages (`0` inbound internal links from the crawl graph)
- Pages exceeding click depth `3` from the start URL
- Near-duplicate page pairs sharing `> 40%` 4-gram Jaccard overlap (`< 60%` unique copy)
