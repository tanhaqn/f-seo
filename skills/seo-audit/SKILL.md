---
name: seo-audit
description: >-
  Audit, crawl, and optimize web projects for Google Search, Discover, and AI
  answer citations (ChatGPT Search, Perplexity, Claude, AI Overviews). Use when
  auditing SEO, fixing metadata, configuring robots.txt or llms.txt, authoring
  JSON-LD schema, or diagnosing SSR and Core Web Vitals issues.
---

## Workflow

1. **Run a deterministic baseline check first** (via the bundled `audit_page` / `crawl_site` MCP tools or `node ../../bin/f-seo.js` relative to this skill directory):
   - Single page or route: `audit_page` on the live URL or built HTML file.
   - Multi-page static export (`dist/`, `out/`, `public/`) or live domain: `crawl_site` to surface broken links, orphan pages, duplicate titles, H1 cannibalization, and thin programmatic duplicates.

2. **Remediate findings in strict priority order**:
   - **Critical (`P0`)**:
     - Ensure primary copy, headings, internal `<a href>` links, and JSON-LD ship in the initial server HTML response (`OAI-SearchBot`, `ClaudeBot`, and `PerplexityBot` do not execute client-side JavaScript).
     - Fix accidental `noindex`, `nosnippet`, `max-image-preview:none`, or `canonical` + `noindex` conflicts.
     - Unblock retrieval crawlers (`Googlebot`, `Bingbot`, `OAI-SearchBot`, `Claude-SearchBot`, `PerplexityBot`) in `robots.txt`.
     - Remove any back-button hijacking scripts or hidden text / prompt-injection patterns.
   - **High (`P1`)**:
     - Enforce unique 50–60 character `<title>` tags, 130–155 character meta descriptions, self-referencing canonical URLs, and sequential `H1 -> H2 -> H3` hierarchy.
     - Add explicit `width`/`height` on `<img>` elements to prevent CLS, use `fetchpriority="high"` (never `loading="lazy"`) on the hero LCP image, and `defer` external `<head>` scripts to protect `INP <= 200ms`.
     - Embed a valid `@graph` JSON-LD block (`Organization`/`LocalBusiness` with `sameAs`, `WebSite` with `SearchAction`, `BreadcrumbList`, and `Article`+`Person` or `Product`). Avoid deprecated Google `HowTo` markup and do not rely on `FAQPage` for SERP accordions.
   - **Medium (`P2`)**:
     - Declare `max-image-preview:large` on public indexable pages.
     - Front-load concrete metrics in the opening 30% of the page, place 40–60 word direct answers immediately after question `<h2>` headings, and summarize multi-attribute comparisons in semantic HTML `<table>` elements.
     - Publish `/llms.txt` and configure `Vary: Accept` whenever negotiating `Accept: text/markdown`.

3. **Re-verify**: Re-run `audit_page` or `crawl_site` to confirm zero `P0` issues and a score of `85+` before finishing.
