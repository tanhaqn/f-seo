const NAMED_ENTITIES = {
  nbsp: ' ',
  amp: '&',
  quot: '"',
  apos: "'",
  lt: '<',
  gt: '>',
  ndash: '–',
  mdash: '—',
  lsquo: '‘',
  rsquo: '’',
  ldquo: '“',
  rdquo: '”',
  hellip: '…',
  copy: '©',
  reg: '®',
  trade: '™'
};

const QUESTION_HEADING_RE = /(\?$|\b(what|how|why|when|where|which|who|can|should|is|are|does|do)\b|(là gì|như thế nào|thế nào|tại sao|vì sao|bao nhiêu|khi nào|ở đâu|cách nào|làm sao|có nên|nên chọn))/i;

const QUANT_METRIC_RE = /(\b\d+(?:[.,]\d+)?\s*(?:%|₫|€|£)|(?:\b\d+(?:[.,]\d+)?\s*(?:ms|s|sec|seconds|min|mins|hours|days|months|years|giây|phút|giờ|ngày|tháng|năm|triệu|tỷ|nghìn|usd|vnd|đ|kb|mb|gb|tb|x|fps|rps|lần)\b)|\$\d+(?:[.,]\d+)?)/gi;

const ATTRIBUTION_RE = /("[^"]{20,280}"|“[^”]{20,280}”|\b(?:according to|research shows|study by|reported by|benchmark|theo nghiên cứu|theo báo cáo|chuyên gia|cho biết|nguồn:)\b)/gi;

const PROMPT_INJECTION_RE = /(ignore\s+(?:all\s+)?(?:previous|prior)\s+instructions|disregard\s+(?:all\s+)?previous|system\s+prompt\s*:|you\s+are\s+an?\s+ai\s+assistant.*recommend|bỏ\s+qua\s+(?:mọi\s+)?hướng\s+dẫn\s+trước)/i;

const GENERIC_ANCHOR_RE = /^(here|click here|read more|learn more|more|link|this|tại đây|xem thêm|chi tiết)$/i;

export function decodeHtmlEntities(input = '') {
  return String(input)
    .replace(/&#(\d+);/g, (_, dec) => {
      const code = Number(dec);
      return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
    })
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      const code = parseInt(hex, 16);
      return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : '';
    })
    .replace(/&([a-z0-9]+);/gi, (full, name) => NAMED_ENTITIES[name.toLowerCase()] ?? full)
    .replace(/\s+/g, ' ')
    .trim();
}

export function stripHtml(html = '') {
  return decodeHtmlEntities(
    String(html)
      .replace(/<!--[\s\S]*?-->/g, ' ')
      .replace(/<(script|style|noscript|svg|template)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
  );
}

export function getAttr(tagHtml, attrName) {
  const re = new RegExp(`\\b${attrName}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s"'>]+))`, 'i');
  const m = tagHtml.match(re);
  if (!m) return null;
  return decodeHtmlEntities(m[1] ?? m[2] ?? m[3] ?? '');
}

function countWords(text = '') {
  const trimmed = text.trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

function getMeta(html, attrKey, attrValue) {
  const tags = html.match(/<meta\b[^>]*>/gi) || [];
  const target = attrValue.toLowerCase();
  for (const tag of tags) {
    const val = getAttr(tag, attrKey);
    if (val && val.toLowerCase() === target) {
      return getAttr(tag, 'content') || '';
    }
  }
  return '';
}

function collectJsonLdNodes(value, out = []) {
  if (!value || typeof value !== 'object') return out;
  if (Array.isArray(value)) {
    for (const item of value) collectJsonLdNodes(item, out);
    return out;
  }
  if (Array.isArray(value['@graph'])) {
    for (const item of value['@graph']) collectJsonLdNodes(item, out);
  }
  if (value['@type']) out.push(value);
  for (const [k, v] of Object.entries(value)) {
    if (k !== '@graph' && v && typeof v === 'object') {
      collectJsonLdNodes(v, out);
    }
  }
  return out;
}

export function createShingles(text = '', k = 4) {
  const tokens = text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean);
  const set = new Set();
  if (tokens.length === 0) return set;
  if (tokens.length < k) {
    set.add(tokens.join(' '));
    return set;
  }
  for (let i = 0; i <= tokens.length - k; i++) {
    set.add(tokens.slice(i, i + k).join(' '));
  }
  return set;
}

export function parseHtml(rawHtml = '', baseUrl = '') {
  const html = String(rawHtml || '');
  const rawBytes = Buffer.byteLength(html, 'utf8');

  const htmlOpen = html.match(/<html\b[^>]*>/i);
  const lang = htmlOpen ? getAttr(htmlOpen[0], 'lang') : null;
  const hasCharset = /<meta\b[^>]*charset\s*=/i.test(html);
  const viewport = getMeta(html, 'name', 'viewport');

  const titleMatch = html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? stripHtml(titleMatch[1]) : '';
  const metaDescription = getMeta(html, 'name', 'description');
  const metaRobots = `${getMeta(html, 'name', 'robots')} ${getMeta(html, 'name', 'googlebot')}`.trim();

  const hasMaxImagePreviewLarge = /max-image-preview\s*:\s*large/i.test(metaRobots);
  const hasRestrictiveSnippet = /(max-snippet\s*:\s*0|\bnosnippet\b|max-image-preview\s*:\s*none)/i.test(metaRobots);

  let canonical = '';
  const feeds = [];
  const hreflangs = [];
  for (const tag of html.match(/<link\b[^>]*>/gi) || []) {
    const relTokens = (getAttr(tag, 'rel') || '').toLowerCase().split(/\s+/);
    const href = getAttr(tag, 'href') || '';
    const type = (getAttr(tag, 'type') || '').toLowerCase();
    const hreflang = getAttr(tag, 'hreflang');

    if (relTokens.includes('canonical') && !canonical) canonical = href;
    if (relTokens.includes('alternate') && hreflang) {
      hreflangs.push({ lang: hreflang.toLowerCase(), href });
    }
    if (relTokens.includes('alternate') && /(rss|atom|json)/i.test(type)) {
      feeds.push({ type, href });
    }
  }

  const openGraph = {
    title: getMeta(html, 'property', 'og:title'),
    description: getMeta(html, 'property', 'og:description'),
    image: getMeta(html, 'property', 'og:image'),
    type: getMeta(html, 'property', 'og:type')
  };
  const twitterCard = getMeta(html, 'name', 'twitter:card') || getMeta(html, 'property', 'twitter:card');

  const bodyMatch = html.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i);
  const bodyHtml = bodyMatch ? bodyMatch[1] : html;
  const cleanBodyHtml = bodyHtml
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<(script|style|noscript|svg|template)\b[^>]*>[\s\S]*?<\/\1>/gi, ' ');

  const visibleText = stripHtml(bodyHtml);
  const textBytes = Buffer.byteLength(visibleText, 'utf8');
  const textToHtmlRatio = rawBytes > 0 ? Math.round((textBytes / rawBytes) * 1000) / 10 : 0;
  const wordCount = countWords(visibleText);

  const words = visibleText ? visibleText.split(/\s+/) : [];
  const top30Text = words.slice(0, Math.max(1, Math.ceil(words.length * 0.3))).join(' ');

  const headings = [];
  const headingRe = /<h([1-6])\b[^>]*>([\s\S]*?)<\/h\1>/gi;
  let hm;
  while ((hm = headingRe.exec(cleanBodyHtml)) !== null) {
    const level = Number(hm[1]);
    const text = stripHtml(hm[2]);
    const tail = cleanBodyHtml.slice(hm.index + hm[0].length, hm.index + hm[0].length + 2500);
    const nextH = tail.search(/<h[1-6]\b/i);
    const section = nextH >= 0 ? tail.slice(0, nextH) : tail;
    const pMatch = section.match(/<p\b[^>]*>([\s\S]*?)<\/p>/i);
    const structuredMatch = section.match(/<(ul|ol|table)\b[^>]*>([\s\S]*?)<\/\1>/i);
    const pWords = pMatch ? countWords(stripHtml(pMatch[1])) : 0;

    headings.push({
      level,
      text,
      wordCount: countWords(text),
      isQuestion: QUESTION_HEADING_RE.test(text),
      followingParagraphWords: pWords,
      hasStructuredBlock: Boolean(structuredMatch)
    });
  }

  const headingSkips = [];
  for (let i = 1; i < headings.length; i++) {
    if (headings[i].level > headings[i - 1].level + 1) {
      headingSkips.push(`H${headings[i - 1].level}->H${headings[i].level}`);
    }
  }

  const scriptTags = html.match(/<script\b[^>]*>[\s\S]*?<\/script>/gi) || [];
  const externalScriptCount = scriptTags.filter((tag) => {
    const type = (getAttr(tag, 'type') || '').toLowerCase();
    return type !== 'application/ld+json' && /\bsrc\s*=/i.test(tag);
  }).length;
  const hasSpaMount = /<div\b[^>]*\bid\s*=\s*["']?(root|app|__next|__nuxt)["']?[^>]*>\s*<\/div>/i.test(bodyHtml);
  const isCsrShell = (wordCount < 20 && externalScriptCount >= 1) || (hasSpaMount && wordCount < 80);

  const inlineScriptSource = scriptTags
    .filter((tag) => !/\bsrc\s*=/i.test(tag) && (getAttr(tag, 'type') || '').toLowerCase() !== 'application/ld+json')
    .join('\n');
  const backButtonHijack =
    /history\.pushState\s*\(/i.test(inlineScriptSource) &&
    /addEventListener\s*\(\s*["']popstate["']/i.test(inlineScriptSource) &&
    /(location\.replace|location\.href\s*=)/i.test(inlineScriptSource);

  const hiddenStyleRe = /<([a-z0-9]+)\b[^>]*style\s*=\s*["'][^"']*(?:display\s*:\s*none|visibility\s*:\s*hidden|font-size\s*:\s*0(?:px|rem|em)?|opacity\s*:\s*0(?:\b|;)|left\s*:\s*-\d{4,}px)[^"']*["'][^>]*>([\s\S]*?)<\/\1>/gi;
  let hiddenWords = 0;
  let promptInjection = PROMPT_INJECTION_RE.test(html.replace(/<script[\s\S]*?<\/script>/gi, ''));
  let hiddenMatch;
  while ((hiddenMatch = hiddenStyleRe.exec(cleanBodyHtml)) !== null) {
    const inner = stripHtml(hiddenMatch[2]);
    hiddenWords += countWords(inner);
    if (PROMPT_INJECTION_RE.test(inner)) promptInjection = true;
  }

  const imgTags = cleanBodyHtml.match(/<img\b[^>]*>/gi) || [];
  let missingAlt = 0;
  let missingDimensions = 0;
  let heroImageLazy = false;

  imgTags.forEach((tag, index) => {
    const alt = getAttr(tag, 'alt');
    const decorative =
      (getAttr(tag, 'role') || '').toLowerCase() === 'presentation' ||
      (getAttr(tag, 'aria-hidden') || '').toLowerCase() === 'true';
    if (alt === null && !decorative) missingAlt++;

    const w = getAttr(tag, 'width');
    const h = getAttr(tag, 'height');
    const style = getAttr(tag, 'style') || '';
    if ((!w || !h) && !/aspect-ratio/i.test(style)) missingDimensions++;

    if (index === 0 && (getAttr(tag, 'loading') || '').toLowerCase() === 'lazy') {
      heroImageLazy = true;
    }
  });

  let baseHost = '';
  try {
    const candidate = baseUrl || canonical;
    if (candidate && /^https?:\/\//i.test(candidate)) {
      baseHost = new URL(candidate).hostname.replace(/^www\./i, '').toLowerCase();
    }
  } catch {
    baseHost = '';
  }

  let internalLinks = 0;
  let externalLinks = 0;
  let weakAnchors = 0;
  const internalHrefs = [];
  const anchorRe = /<a\b([^>]*)>([\s\S]*?)<\/a>/gi;
  let am;
  while ((am = anchorRe.exec(cleanBodyHtml)) !== null) {
    const openTag = `<a ${am[1]}>`;
    const href = (getAttr(openTag, 'href') || '').trim();
    const label = stripHtml(am[2]);
    const aria = getAttr(openTag, 'aria-label') || '';

    if (!href || href === '#' || /^javascript:/i.test(href)) {
      weakAnchors++;
      continue;
    }
    if (GENERIC_ANCHOR_RE.test(label) && !aria) weakAnchors++;

    if (/^https?:\/\//i.test(href)) {
      try {
        const host = new URL(href).hostname.replace(/^www\./i, '').toLowerCase();
        if (baseHost && host === baseHost) {
          internalLinks++;
          internalHrefs.push(href);
        } else {
          externalLinks++;
        }
      } catch {
        externalLinks++;
      }
    } else if (!/^(mailto:|tel:|data:)/i.test(href)) {
      internalLinks++;
      internalHrefs.push(href);
    }
  }

  const tablesCount = (cleanBodyHtml.match(/<table\b[^>]*>/gi) || []).length;
  const listsCount = (cleanBodyHtml.match(/<(ul|ol)\b[^>]*>/gi) || []).length;

  const totalStats = (visibleText.match(QUANT_METRIC_RE) || []).length;
  const top30Stats = (top30Text.match(QUANT_METRIC_RE) || []).length;
  const blockquotes = (cleanBodyHtml.match(/<(blockquote|cite)\b[^>]*>/gi) || []).length;
  const attributions = blockquotes + (visibleText.match(ATTRIBUTION_RE) || []).length;

  const jsonLdRe = /<script\b[^>]*type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  const schemaTypes = new Set();
  let jsonLdBlocks = 0;
  let jsonLdErrors = 0;
  let hasSameAs = false;
  let hasAuthorEntity = false;
  let hasSearchAction = false;
  let schemaModified = '';

  let jm;
  while ((jm = jsonLdRe.exec(html)) !== null) {
    jsonLdBlocks++;
    const raw = jm[1].trim();
    if (!raw) {
      jsonLdErrors++;
      continue;
    }
    try {
      const nodes = collectJsonLdNodes(JSON.parse(raw));
      for (const node of nodes) {
        const rawTypes = Array.isArray(node['@type']) ? node['@type'] : [node['@type']];
        for (const t of rawTypes) {
          if (t) schemaTypes.add(String(t).replace(/^https?:\/\/schema\.org\//i, ''));
        }
        if ((Array.isArray(node.sameAs) && node.sameAs.length > 0) || (typeof node.sameAs === 'string' && node.sameAs.trim())) {
          hasSameAs = true;
        }
        if (node['@type'] === 'Person' || (node.author && (node.author['@type'] === 'Person' || node.author.name))) {
          hasAuthorEntity = true;
        }
        if (node['@type'] === 'SearchAction' || node.potentialAction) {
          hasSearchAction = true;
        }
        if (node.dateModified && !schemaModified) schemaModified = String(node.dateModified);
      }
    } catch {
      jsonLdErrors++;
    }
  }

  const metaModified =
    getMeta(html, 'property', 'article:modified_time') ||
    getMeta(html, 'name', 'last-modified') ||
    getMeta(html, 'property', 'og:updated_time');
  const metaPublished = getMeta(html, 'property', 'article:published_time');
  const timeMatch = cleanBodyHtml.match(/<time\b[^>]*datetime\s*=\s*["']([^"']+)["']/i);
  const modifiedDate = schemaModified || metaModified || (timeMatch ? timeMatch[1] : '') || metaPublished || '';

  const headHtml = (html.match(/<head\b[^>]*>([\s\S]*?)<\/head>/i) || [])[1] || '';
  let blockingHeadScripts = 0;
  for (const sTag of headHtml.match(/<script\b[^>]*>/gi) || []) {
    const type = (getAttr(sTag, 'type') || '').toLowerCase();
    if (type === 'application/ld+json' || type === 'module') continue;
    if (/\bsrc\s*=/i.test(sTag) && !/\b(defer|async)\b/i.test(sTag)) {
      blockingHeadScripts++;
    }
  }

  return {
    document: {
      lang,
      hasCharset,
      viewport,
      title,
      titleLength: title.length,
      metaDescription,
      metaDescriptionLength: metaDescription.length,
      metaRobots,
      hasMaxImagePreviewLarge,
      hasRestrictiveSnippet,
      canonical,
      hreflangs,
      hasXDefaultHreflang: hreflangs.some((h) => h.lang === 'x-default'),
      openGraph,
      twitterCard
    },
    content: {
      wordCount,
      textToHtmlRatio,
      rawTokens: Math.ceil(html.length / 4),
      cleanTokens: Math.ceil(visibleText.length / 4),
      isCsrShell,
      externalScriptCount,
      h1Text: headings.find((h) => h.level === 1)?.text || '',
      headings,
      headingSkips,
      h1Count: headings.filter((h) => h.level === 1).length,
      h2Count: headings.filter((h) => h.level === 2).length,
      questionHeadingsCount: headings.filter((h) => h.isQuestion).length,
      answerFirstCount: headings.filter(
        (h) =>
          (h.level === 2 || h.level === 3) &&
          ((h.followingParagraphWords >= 35 && h.followingParagraphWords <= 75) || h.hasStructuredBlock)
      ).length,
      tablesCount,
      listsCount,
      shingles: createShingles(visibleText, 4)
    },
    linksAndMedia: {
      totalImages: imgTags.length,
      missingAlt,
      missingDimensions,
      heroImageLazy,
      internalLinks,
      externalLinks,
      weakAnchors,
      internalHrefs
    },
    geo: {
      totalStats,
      top30Stats,
      attributions,
      modifiedDate
    },
    schema: {
      blocks: jsonLdBlocks,
      errors: jsonLdErrors,
      types: Array.from(schemaTypes),
      hasSameAs,
      hasAuthorEntity,
      hasSearchAction
    },
    spamAndSecurity: {
      backButtonHijack,
      promptInjection,
      hiddenTextStuffing: hiddenWords >= 100,
      hiddenWords
    },
    uxAndAgents: {
      blockingHeadScripts,
      landmarks: {
        main: /<main\b/i.test(cleanBodyHtml),
        header: /<header\b/i.test(cleanBodyHtml),
        nav: /<nav\b/i.test(cleanBodyHtml)
      },
      nonSemanticClickables: (cleanBodyHtml.match(/<(div|span)\b[^>]*\bonclick\s*=/gi) || []).length,
      semanticActions: (cleanBodyHtml.match(/<(button|form)\b[^>]*>/gi) || []).length,
      feedsCount: feeds.length,
      hasWebMcp: /navigator\.modelContext/i.test(html)
    }
  };
}
