import { DEPRECATED_SERP_SCHEMAS, SEARCH_AND_CITATION_BOTS } from '../data/bots.js';

export function scorePage(parsed, targetInfo) {
  const findings = [];
  const report = (severity, pillar, title, detail, fix = '') => {
    findings.push({ severity, pillar, title, detail, fix });
  };

  const { document: doc, content, linksAndMedia, geo, schema, spamAndSecurity, uxAndAgents } = parsed;
  const isNoindex = /noindex/i.test(doc.metaRobots) || /noindex/i.test(targetInfo.headers?.xRobotsTag || '');

  // 1. SEO Foundations (25 pts)
  let seo = 0;

  if (!doc.title) {
    report('P0', 'SEO', 'Missing <title> tag', 'No <title> element was found in the initial HTML.', 'Add a concise 50-60 character <title> starting with the primary topic.');
  } else if (doc.titleLength >= 35 && doc.titleLength <= 65) {
    seo += 4.5;
    report('PASS', 'SEO', 'Optimal <title> length', `"${doc.title}" (${doc.titleLength} chars).`);
  } else {
    seo += 2.5;
    report('P1', 'SEO', 'Suboptimal <title> length', `Current length is ${doc.titleLength} chars (recommended: 50-60).`, 'Keep titles between 50 and 60 characters to prevent SERP truncation.');
  }

  if (!doc.metaDescription) {
    report('P1', 'SEO', 'Missing meta description', 'No <meta name="description"> tag found.', 'Provide a 130-155 character summary aligned with search intent.');
  } else if (doc.metaDescriptionLength >= 110 && doc.metaDescriptionLength <= 165) {
    seo += 3.5;
    report('PASS', 'SEO', 'Optimal meta description', `${doc.metaDescriptionLength} chars.`);
  } else {
    seo += 2;
    report('P2', 'SEO', 'Meta description length outside target window', `Current length is ${doc.metaDescriptionLength} chars (recommended: 130-155).`, 'Adjust description length to 130-155 characters.');
  }

  if (doc.canonical) {
    if (isNoindex) {
      report('P0', 'SEO', 'Conflicting canonical and noindex directives', 'Page declares both rel="canonical" and noindex.', 'Remove noindex on canonical targets, or use a 301 redirect instead.');
    } else {
      seo += 2.5;
    }
  } else {
    report('P1', 'SEO', 'Missing canonical link', 'No <link rel="canonical"> element found.', 'Specify an absolute self-referencing canonical URL.');
  }

  if (doc.lang) {
    seo += 1.5;
  } else {
    report('P2', 'SEO', 'Missing lang attribute on <html>', 'The root <html> element has no language code.', 'Set <html lang="en"> (or the primary document language).');
  }

  if (doc.hasRestrictiveSnippet) {
    report('P0', 'SEO', 'Restrictive snippet/preview directive detected', 'Robots meta contains nosnippet, max-snippet:0, or max-image-preview:none.', 'Use `index, follow, max-image-preview:large, max-snippet:-1` on public pages.');
  } else if (doc.hasMaxImagePreviewLarge) {
    seo += 1;
    report('PASS', 'SEO', 'max-image-preview:large enabled', 'Eligible for full-width thumbnails in Google Discover and AI Overviews.');
  } else {
    seo += 0.5;
    report('P2', 'SEO', 'max-image-preview:large not explicitly declared', 'Large image previews improve CTR on Mobile SERPs and Google Discover.', 'Add `<meta name="robots" content="index, follow, max-image-preview:large">`.');
  }

  if (doc.hreflangs.length > 0 && !doc.hasXDefaultHreflang) {
    report('P2', 'SEO', 'Hreflang set missing x-default fallback', `${doc.hreflangs.length} hreflang tags found without x-default.`, 'Include `<link rel="alternate" hreflang="x-default" href="...">`.');
  }

  if (content.h1Count === 1) {
    seo += 3;
    report('PASS', 'SEO', 'Single semantic <h1>', `"${content.h1Text}"`);
  } else if (content.h1Count === 0) {
    report('P0', 'SEO', 'Missing <h1> heading in static HTML', 'No primary heading found before client scripts run.', 'Render exactly one <h1> matching the primary topic.');
  } else {
    seo += 1.5;
    report('P1', 'SEO', `Multiple <h1> headings (${content.h1Count})`, 'Multiple top-level headings dilute document hierarchy.', 'Keep one <h1> and demote secondary headings to <h2>/<h3>.');
  }

  if (content.h2Count >= 2 && content.headingSkips.length === 0) {
    seo += 2;
  } else {
    if (content.h2Count < 2) {
      report('P1', 'SEO', 'Insufficient <h2> section structure', `Found ${content.h2Count} <h2> element(s).`, 'Break long-form pages into descriptive <h2> and <h3> sections.');
    } else {
      seo += 1;
    }
    if (content.headingSkips.length > 0) {
      report('P2', 'SEO', `Skipped heading levels (${content.headingSkips.join(', ')})`, 'Non-sequential heading jumps weaken outline parsing.', 'Maintain sequential H1 -> H2 -> H3 hierarchy.');
    }
  }

  if (linksAndMedia.internalLinks >= 3 && linksAndMedia.weakAnchors === 0) {
    seo += 2.5;
  } else {
    if (linksAndMedia.internalLinks < 3) {
      report('P1', 'SEO', 'Low internal link count', `Found ${linksAndMedia.internalLinks} internal link(s).`, 'Link to 3-5 related pages in the same topic cluster with descriptive anchor text.');
    } else {
      seo += 1.5;
    }
    if (linksAndMedia.weakAnchors > 0) {
      report('P2', 'SEO', `${linksAndMedia.weakAnchors} generic or empty anchor(s)`, 'Links using "#" or generic phrases ("click here", "read more") lose entity context.', 'Use descriptive anchor text that names the destination topic.');
    }
  }

  if (linksAndMedia.totalImages === 0 || linksAndMedia.missingAlt === 0) {
    seo += 2.5;
  } else {
    seo += 1;
    report('P1', 'SEO', `${linksAndMedia.missingAlt}/${linksAndMedia.totalImages} image(s) missing alt text`, 'Missing alt attributes hurt accessibility and multimodal indexing.', 'Add descriptive alt attributes, or alt="" for purely decorative images.');
  }

  if (doc.openGraph.title && doc.openGraph.image) {
    seo += 2;
  } else {
    report('P2', 'SEO', 'Incomplete Open Graph metadata', 'Missing og:title or og:image.', 'Add og:title, og:description, og:image, and twitter:card tags.');
  }

  // 2. Bot & Crawl Infrastructure — BCO (20 pts)
  let bco = 0;

  if (targetInfo.status >= 200 && targetInfo.status < 300 && !isNoindex) {
    bco += 4;
    if ((targetInfo.redirects || 0) >= 2) {
      bco -= 1.5;
      report('P1', 'BCO', `Multi-hop redirect chain (${targetInfo.redirects} hops)`, 'Redirect chains add latency and waste crawl budget.', 'Update links to point directly to the final destination URL.');
    }
  } else if (isNoindex) {
    report('P0', 'BCO', 'Page blocked by noindex directive', 'Detected noindex in meta robots or X-Robots-Tag header.', 'Remove noindex if this page should rank in search engines.');
  } else {
    report('P0', 'BCO', `Non-200 HTTP status (${targetInfo.status})`, 'Target did not return a clean 2xx response.', 'Ensure canonical URLs resolve directly with HTTP 200.');
  }

  if (content.isCsrShell) {
    report(
      'P0',
      'BCO',
      'Client-side rendered (CSR) empty shell detected',
      `Initial HTML contains only ${content.wordCount} words alongside ${content.externalScriptCount} JS bundle(s). OAI-SearchBot, ClaudeBot, and PerplexityBot do not execute JavaScript.`,
      'Use SSR, SSG, or ISR so primary copy, links, and JSON-LD ship in the initial HTML payload.'
    );
  } else if (content.wordCount >= 250) {
    bco += 7;
    report('PASS', 'BCO', 'Static HTML content parity verified', `${content.wordCount} words (~${content.cleanTokens} clean tokens, ${content.textToHtmlRatio}% text/HTML ratio).`);
    if (content.textToHtmlRatio >= 8) {
      bco += 1;
    } else {
      report('P2', 'BCO', `Low text-to-HTML ratio (${content.textToHtmlRatio}%)`, `Raw HTML (~${content.rawTokens} tokens) carries heavy markup/inline script overhead.`, 'Externalize large inline styles/SVGs and consider supporting `Accept: text/markdown`.');
    }
  } else {
    bco += 3.5;
    report('P1', 'BCO', 'Thin static HTML body copy', `Only ${content.wordCount} visible words detected in initial HTML.`, 'Expand substantive topic coverage or move client-fetched text to server rendering.');
  }

  if (spamAndSecurity.promptInjection) {
    bco = 0;
    report('P0', 'BCO', 'Hidden prompt injection / AI cloaking pattern detected', 'HTML contains adversarial instruction text targeting LLMs.', 'Remove all hidden prompt instructions; keep bot and user content identical in substance.');
  }
  if (spamAndSecurity.backButtonHijack) {
    bco = Math.max(0, bco - 6);
    report('P0', 'BCO', 'Back-button hijacking script pattern detected', 'Inline script manipulates history.pushState + popstate redirects, violating Google spam policy.', 'Remove history hijacking scripts immediately.');
  }
  if (spamAndSecurity.hiddenTextStuffing) {
    bco = Math.max(0, bco - 3);
    report('P1', 'BCO', `Large hidden text block (${spamAndSecurity.hiddenWords} words via inline CSS)`, 'Hiding large text blocks via display:none or font-size:0 risks cloaking/spam demotion.', 'Render disclosures with semantic `<details><summary>` elements instead.');
  }

  const disc = targetInfo.discovery;
  if (disc.checked) {
    if (disc.hasRobotsTxt && disc.robots) {
      const blocked = SEARCH_AND_CITATION_BOTS.filter((bot) => disc.robots.botAccess[bot] === false);
      if (blocked.length === 0) {
        bco += 3;
        report('PASS', 'BCO', 'Search and AI citation crawlers permitted in robots.txt', 'Googlebot, Bingbot, OAI-SearchBot, Claude-SearchBot, and PerplexityBot are allowed.');
      } else {
        report('P0', 'BCO', `Search/citation crawlers blocked in robots.txt: ${blocked.join(', ')}`, 'Blocking retrieval bots prevents indexing and citations in AI search answers.', 'Allow OAI-SearchBot, Claude-SearchBot, PerplexityBot, Googlebot, and Bingbot; restrict only training bots (e.g. GPTBot, CCBot) if desired.');
      }
    } else {
      report('P1', 'BCO', 'Missing robots.txt', 'No valid /robots.txt found.', 'Generate a granular robots.txt with `f-seo init`.');
    }

    if (disc.hasSitemapXml) {
      bco += 2.5;
    } else {
      report('P1', 'BCO', 'Missing XML sitemap', 'Neither /sitemap.xml nor a Sitemap directive in robots.txt was detected.', 'Publish /sitemap.xml with accurate <lastmod> timestamps.');
    }

    if (disc.hasLlmsTxt) {
      bco += 2.5;
      report('PASS', 'BCO', `/llms.txt discovery file present${disc.hasLlmsFullTxt ? ' (+ /llms-full.txt)' : ''}`, 'Provides structured Markdown navigation for LLM agents.');
    } else {
      report('P2', 'BCO', 'No /llms.txt file detected', 'Publishing /llms.txt helps coding agents and RAG tools locate canonical docs and pricing.', 'Generate a clean /llms.txt file via `f-seo init`.');
    }
  } else {
    bco += 5;
    report('P2', 'BCO', 'Standalone file audit (domain discovery files not present locally)', 'robots.txt, sitemap.xml, and llms.txt were not present alongside this HTML file.', 'Audit the full build root directory or live URL to verify domain-level discovery files.');
  }

  if (targetInfo.mode === 'remote') {
    if (!targetInfo.isHttps) {
      bco = Math.max(0, bco - 3);
      report('P0', 'BCO', 'Insecure HTTP origin', 'Target URL is not served over HTTPS.', 'Enforce HTTPS with 301 redirects and HSTS.');
    } else if (!targetInfo.headers?.strictTransportSecurity) {
      report('P2', 'BCO', 'Missing Strict-Transport-Security (HSTS) header', 'HSTS strengthens transport trust signals.', 'Add `Strict-Transport-Security: max-age=31536000; includeSubDomains`.');
    }

    if (disc.supportsAgentMarkdown) {
      if (disc.varyAcceptSet) {
        report('PASS', 'AXO', 'Supports `Accept: text/markdown` negotiation with `Vary: Accept`', 'Serves token-efficient Markdown safely behind shared caches.');
      } else {
        report('P1', 'BCO', 'Markdown negotiation missing `Vary: Accept` header', 'Returning text/markdown without `Vary: Accept` risks CDN cache poisoning for human browsers.', 'Include `Vary: Accept` on negotiated responses.');
      }
    }
  }

  if (targetInfo.ttfbMs !== null && targetInfo.ttfbMs > 800) {
    bco = Math.max(0, bco - 1.5);
    report('P1', 'BCO', `Elevated server response time (${targetInfo.ttfbMs}ms TTFB)`, 'TTFB above 800ms slows crawling and degrades LCP.', 'Enable CDN edge caching or static/ISR rendering.');
  }

  // 3. Answer Engine Optimization — AEO (15 pts)
  let aeo = 0;

  if (content.questionHeadingsCount >= 2) {
    aeo += 5;
    report('PASS', 'AEO', `${content.questionHeadingsCount} question-structured headings`, 'Aligns well with People Also Ask and conversational fan-out queries.');
  } else if (content.questionHeadingsCount === 1) {
    aeo += 2.5;
    report('P2', 'AEO', 'Only 1 question-phrased heading', 'Expanding explicit Q&A subheadings improves passage retrieval.', 'Frame 3-5 user questions as explicit <h2>/<h3> headings.');
  } else {
    report('P1', 'AEO', 'No question-phrased H2/H3 headings', 'Page lacks explicit question hooks for snippet and voice extraction.', 'Add natural question headings addressing primary user follow-ups.');
  }

  if (content.answerFirstCount >= 2) {
    aeo += 6;
    report('PASS', 'AEO', `Answer-first formatting verified in ${content.answerFirstCount} sections`, 'Direct 35-75 word lead paragraphs or structured blocks follow section headings.');
  } else if (content.answerFirstCount === 1) {
    aeo += 3;
    report('P2', 'AEO', 'Only 1 section follows answer-first sizing (40-60 words)', 'Lead paragraphs in other sections are too brief or buried in long intros.', 'Place a concise, self-contained 40-60 word answer immediately after key <h2> tags.');
  } else {
    report('P1', 'AEO', 'Missing answer-first lead paragraphs', 'No 35-75 word direct answer blocks or immediate tables/lists detected under H2/H3 headings.', 'Lead each major section with a direct 40-60 word definition or conclusion.');
  }

  if (content.tablesCount >= 1 && content.listsCount >= 1) {
    aeo += 4;
    report('PASS', 'AEO', `Extractable data structures (${content.tablesCount} table(s), ${content.listsCount} list(s))`, 'Semantic tables and lists support comparison snippets and AI synthesis.');
  } else if (content.tablesCount >= 1 || content.listsCount >= 1) {
    aeo += 2;
    if (content.tablesCount === 0) {
      report('P2', 'AEO', 'No semantic HTML <table> elements', 'Comparison tables are heavily favored by AI Overviews and Perplexity for multi-criteria queries.', 'Summarize specs, pricing, or trade-offs in a clean `<table>`.');
    }
  } else {
    report('P1', 'AEO', 'Unstructured prose (no <ul>/<ol> lists or <table>)', 'Dense walls of text reduce scannability and passage extraction.', 'Break processes and comparisons into semantic lists and tables.');
  }

  // 4. Generative & AI Search Optimization — GEO & AIO (25 pts)
  let geoScore = 0;

  if (geo.top30Stats >= 2) {
    geoScore += 6;
    report('PASS', 'GEO', `High factual density in top 30% of page (${geo.top30Stats} metrics)`, 'Front-loads verifiable numbers where RAG chunkers extract the largest share of citations.');
  } else if (geo.top30Stats === 1) {
    geoScore += 3;
    report('P2', 'GEO', 'Low metric density in opening 30% of page', 'Only 1 quantitative metric detected near the top of the document.', 'Add a concise Key Takeaways summary with concrete figures below <h1>.');
  } else {
    report('P1', 'GEO', 'No quantitative metrics in opening 30% of page', 'Generic introductions are frequently skipped during passage-level retrieval.', 'Front-load key benchmarks, pricing, percentages, or specs in the top 30%.');
  }

  if (geo.totalStats >= 4) {
    geoScore += 3.5;
  } else if (geo.totalStats >= 1) {
    geoScore += 1.5;
    report('P2', 'GEO', `Modest overall statistical density (${geo.totalStats} metrics)`, 'Specific data points measurably increase LLM citation likelihood.', 'Support claims with concrete measurements, sample sizes, or benchmarks.');
  } else {
    report('P1', 'GEO', 'No quantitative data points detected', 'Copy relies exclusively on qualitative prose.', 'Replace vague claims with verifiable numbers and specifications.');
  }

  if (geo.attributions >= 1) {
    geoScore += 3.5;
    report('PASS', 'GEO', 'Source attribution / expert quotation present', 'Named sources and quotations strengthen E-E-A-T and citation confidence.');
  } else {
    report('P2', 'GEO', 'No explicit quotations or primary source attributions', 'No <blockquote>/<cite> elements or attribution phrases detected.', 'Cite primary standards, studies, or named domain experts.');
  }

  if (schema.errors > 0) {
    report('P0', 'GEO', `Malformed JSON-LD structured data (${schema.errors} invalid block(s))`, 'Syntax errors prevent crawlers from parsing entity relationships.', 'Validate JSON-LD syntax and escape embedded characters.');
  }

  if (schema.types.length > 0 && schema.errors === 0) {
    geoScore += 4;
    if (schema.hasSameAs) {
      geoScore += 2;
    } else {
      report('P2', 'GEO', 'JSON-LD missing `sameAs` entity disambiguation links', `Detected [${schema.types.join(', ')}] without external profile references.`, 'Add `sameAs` URLs (official social profiles, GitHub, Wikidata, GBP) on Organization or Person.');
    }
    if (
      schema.hasAuthorEntity ||
      schema.types.includes('Product') ||
      schema.types.includes('LocalBusiness') ||
      schema.types.includes('SoftwareApplication')
    ) {
      geoScore += 2;
    } else {
      report('P2', 'GEO', 'JSON-LD lacks explicit Person author or primary commercial entity', 'Missing verifiable authorship or Product/SoftwareApplication typing.', 'Link editorial pages to a `Person` author node or type commercial pages accurately.');
    }

    for (const type of schema.types) {
      if (DEPRECATED_SERP_SCHEMAS[type]) {
        report(
          type === 'HowTo' ? 'P1' : 'P2',
          'SEO',
          `Deprecated Google rich result schema: ${type}`,
          DEPRECATED_SERP_SCHEMAS[type],
          type === 'HowTo'
            ? 'Remove deprecated HowTo markup and use standard semantic HTML lists + Article schema.'
            : 'Do not rely on FAQPage for Google SERP accordions; prioritize Organization, Article+Person, Product, and BreadcrumbList.'
        );
      }
    }
  } else if (schema.types.length === 0) {
    report('P1', 'GEO', 'No JSON-LD structured data found', 'Page lacks machine-readable entity markup.', 'Embed a server-rendered JSON-LD `@graph` (Organization, WebSite, BreadcrumbList, Article/Product).');
  }

  if (geo.modifiedDate) {
    const parsedDate = new Date(geo.modifiedDate);
    if (!Number.isNaN(parsedDate.getTime())) {
      const ageDays = Math.floor((Date.now() - parsedDate.getTime()) / 86_400_000);
      if (ageDays <= 90) {
        geoScore += 4;
        report('PASS', 'GEO', `Freshness signal verified (updated ${Math.max(0, ageDays)}d ago)`, 'Within the 90-day recency window favored by live RAG retrieval.');
      } else {
        geoScore += 2;
        report('P2', 'GEO', `Content timestamp older than 90 days (${geo.modifiedDate})`, `${ageDays} days since last recorded update.`, 'Review facts quarterly and update `dateModified` when substantive edits are made.');
      }
    } else {
      geoScore += 1;
    }
  } else {
    report('P2', 'GEO', 'No publication or modification timestamp exposed', 'Missing `dateModified`, `article:modified_time`, or `<time datetime>`.', 'Expose accurate publication and modification dates in both HTML and JSON-LD.');
  }

  // 5. Search & Agent Experience — SXO & AXO (15 pts)
  let sxo = 0;

  if (doc.viewport && /width\s*=\s*device-width/i.test(doc.viewport)) {
    sxo += 2;
  } else {
    report('P0', 'SXO', 'Missing mobile viewport meta tag', 'Required for mobile-first indexing and Core Web Vitals.', 'Add `<meta name="viewport" content="width=device-width, initial-scale=1">`.');
  }

  if (linksAndMedia.totalImages === 0 || linksAndMedia.missingDimensions === 0) {
    sxo += 3;
  } else {
    sxo += 1;
    report('P1', 'SXO', `${linksAndMedia.missingDimensions}/${linksAndMedia.totalImages} image(s) missing explicit dimensions`, 'Unsized images trigger Cumulative Layout Shift (CLS > 0.1).', 'Set explicit `width` and `height` attributes or CSS `aspect-ratio` on all images.');
  }

  if (linksAndMedia.heroImageLazy) {
    sxo = Math.max(0, sxo - 1);
    report('P1', 'SXO', 'First image uses loading="lazy"', 'Lazy-loading above-the-fold hero media delays Largest Contentful Paint (LCP).', 'Remove `loading="lazy"` on the hero image and add `fetchpriority="high"`.');
  }

  if (uxAndAgents.blockingHeadScripts === 0) {
    sxo += 5;
    report('PASS', 'SXO', 'Zero render-blocking scripts in <head>', 'Protects LCP and main-thread responsiveness (INP <= 200ms).');
  } else {
    sxo += 2;
    report('P1', 'SXO', `${uxAndAgents.blockingHeadScripts} synchronous script(s) in <head>`, 'Render-blocking scripts delay first paint and degrade INP.', 'Add `defer`, `async`, or `type="module"` to external head scripts.');
  }

  if (uxAndAgents.landmarks.main && uxAndAgents.landmarks.header) {
    sxo += 2.5;
  } else {
    report('P2', 'SXO', 'Missing HTML5 landmarks (<main> / <header>)', 'Landmarks help assistive tech, reader modes, and browser agents isolate primary content.', 'Wrap primary page content inside a single `<main>` element.');
  }

  if (
    uxAndAgents.nonSemanticClickables === 0 &&
    (uxAndAgents.semanticActions > 0 || schema.hasSearchAction || uxAndAgents.feedsCount > 0 || uxAndAgents.hasWebMcp)
  ) {
    sxo += 2.5;
  } else {
    sxo += 1;
    if (uxAndAgents.nonSemanticClickables > 0) {
      report('P2', 'AXO', `${uxAndAgents.nonSemanticClickables} non-semantic clickable <div>/<span> element(s)`, 'Browser agents and keyboard users rely on native `<button>` and `<a>` semantics.', 'Replace `<div onclick>` handlers with `<button type="button">` or `<a href>`.');
    } else {
      report('P2', 'AXO', 'Limited machine-actionable affordances', 'No SearchAction schema, syndication feed, or semantic interactive form detected.', 'Expose `SearchAction` in WebSite JSON-LD, RSS/JSON feeds, or labeled `<form>` controls.');
    }
  }

  const clamp = (val, max) => Math.round(Math.min(max, Math.max(0, val)) * 10) / 10;
  seo = clamp(seo, 25);
  bco = clamp(bco, 20);
  aeo = clamp(aeo, 15);
  geoScore = clamp(geoScore, 25);
  sxo = clamp(sxo, 15);

  const totalScore = Math.round(seo + bco + aeo + geoScore + sxo);
  const grade =
    totalScore >= 90 ? 'A+' :
    totalScore >= 80 ? 'A' :
    totalScore >= 70 ? 'B' :
    totalScore >= 55 ? 'C' :
    totalScore >= 40 ? 'D' : 'F';

  const order = { P0: 0, P1: 1, P2: 2, PASS: 3 };
  findings.sort((a, b) => order[a.severity] - order[b.severity]);

  return {
    totalScore,
    grade,
    pillars: {
      seo: { score: seo, max: 25, pct: Math.round((seo / 25) * 100), label: 'SEO Foundations' },
      bco: { score: bco, max: 20, pct: Math.round((bco / 20) * 100), label: 'Bot & Crawl Infra (BCO)' },
      aeo: { score: aeo, max: 15, pct: Math.round((aeo / 15) * 100), label: 'Answer Engine (AEO)' },
      geo: { score: geoScore, max: 25, pct: Math.round((geoScore / 25) * 100), label: 'Generative & AI (GEO/AIO)' },
      sxo: { score: sxo, max: 15, pct: Math.round((sxo / 15) * 100), label: 'Experience & Agents (SXO/AXO)' }
    },
    counts: {
      p0: findings.filter((f) => f.severity === 'P0').length,
      p1: findings.filter((f) => f.severity === 'P1').length,
      p2: findings.filter((f) => f.severity === 'P2').length,
      pass: findings.filter((f) => f.severity === 'PASS').length
    },
    findings
  };
}
