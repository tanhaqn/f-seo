---
trigger: glob
globs: "**/robots.txt, **/robots.ts, **/sitemap*.xml, **/sitemap.ts, **/llms*.txt, **/layout.tsx, **/page.tsx, **/*.astro, **/*.html"
description: Technical SEO, crawler governance, Schema.org, and Core Web Vitals guardrails for web templates and discovery files
---

- Keep primary copy, `<title>`, `<h1>`, canonical links, internal `<a href>` navigation, and `<script type="application/ld+json">` in server-rendered HTML so non-JS AI retrieval crawlers (`OAI-SearchBot`, `Claude-SearchBot`, `PerplexityBot`) can index the page.
- Never pair `noindex` with `rel="canonical"` on the same response, and include `max-image-preview:large` on public indexable pages.
- In `robots.txt`, separate model-training tokens (`GPTBot`, `ClaudeBot`, `Google-Extended`, `CCBot`) from search/citation crawlers (`Googlebot`, `Bingbot`, `OAI-SearchBot`, `Claude-SearchBot`, `PerplexityBot`) rather than blocking all AI user-agents indiscriminately.
- Do not introduce deprecated `HowTo` JSON-LD markup; prefer connected `@graph` entities (`Organization`, `WebSite`, `BreadcrumbList`, `Article` + `Person`, `Product`, `SoftwareApplication`, `LocalBusiness`).
- Always specify `width` and `height` (or CSS `aspect-ratio`) on `<img>` tags, avoid `loading="lazy"` on above-the-fold LCP images, and attach `Vary: Accept` if serving negotiated `text/markdown` responses.
