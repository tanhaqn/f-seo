import fs from 'node:fs/promises';
import path from 'node:path';
import { parseHtml } from './html.js';
import { scorePage } from './scorer.js';
import { evaluateRobotsTxt, fetchUrl } from './fetcher.js';

const ASSET_EXT_RE = /\.(png|jpe?g|webp|avif|gif|svg|css|js|mjs|pdf|xml|txt|zip|gz|ico|woff2?|ttf|mp4|webm)$/i;

function extractLocs(xml = '') {
  const urls = [];
  const re = /<loc>\s*([^<\s]+)\s*<\/loc>/gi;
  let m;
  while ((m = re.exec(xml)) !== null) {
    urls.push(m[1].trim());
  }
  return urls;
}

async function resolveSitemapUrls(origin, initialXml, maxUrls = 100) {
  if (!initialXml) return [];
  if (/<sitemapindex\b/i.test(initialXml)) {
    const childSitemaps = extractLocs(initialXml).slice(0, 5);
    const childResponses = await Promise.all(
      childSitemaps.map((url) => fetchUrl(url, { timeoutMs: 6000 }))
    );
    const collected = [];
    for (const res of childResponses) {
      if (res.ok) collected.push(...extractLocs(res.text));
      if (collected.length >= maxUrls) break;
    }
    return collected.slice(0, maxUrls);
  }
  return extractLocs(initialXml).slice(0, maxUrls);
}

function jaccard(setA, setB) {
  if (!setA || !setB || setA.size === 0 || setB.size === 0) return 0;
  const [small, large] = setA.size <= setB.size ? [setA, setB] : [setB, setA];
  let shared = 0;
  for (const item of small) {
    if (large.has(item)) shared++;
  }
  const union = setA.size + setB.size - shared;
  return union === 0 ? 0 : shared / union;
}

async function walkHtmlFiles(dir, rootDir = dir, list = []) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (entry.name.startsWith('.') || entry.name === 'node_modules') continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      await walkHtmlFiles(fullPath, rootDir, list);
    } else if (entry.isFile() && /\.html?$/i.test(entry.name)) {
      const rel = '/' + path.relative(rootDir, fullPath).split(path.sep).join('/');
      const route = rel === '/index.html' ? '/' : rel.replace(/\/index\.html$/i, '');
      list.push({ fullPath, route });
    }
  }
  return list;
}

function resolveLocalRoute(href, fromRoute = '/') {
  try {
    const base = `https://local.invalid${fromRoute.endsWith('/') ? fromRoute : `${fromRoute}/`}`;
    const u = new URL(href, base);
    if (u.hostname !== 'local.invalid') return null;
    let pathname = u.pathname.replace(/\/+$/, '') || '/';
    pathname = pathname.replace(/\/index\.html$/i, '') || '/';
    return pathname;
  } catch {
    return null;
  }
}

export async function crawlSite(target, { maxPages = 30, concurrency = 4, timeoutMs = 10000 } = {}) {
  const isRemote = /^https?:\/\//i.test(target);
  const crawled = new Map();
  const brokenLinks = [];
  const redirectChains = [];

  if (!isRemote) {
    const rootDir = path.resolve(target);
    const stat = await fs.stat(rootDir);
    if (!stat.isDirectory()) {
      throw new Error(`crawl expects a URL or build directory (received file: ${rootDir})`);
    }

    const files = await walkHtmlFiles(rootDir);
    if (files.length === 0) {
      throw new Error(`No HTML files found in ${rootDir}`);
    }

    const readOpt = (name) => fs.readFile(path.join(rootDir, name), 'utf8').catch(() => null);
    const [robotsRaw, sitemapRaw, llmsRaw] = await Promise.all([
      readOpt('robots.txt'),
      readOpt('sitemap.xml'),
      readOpt('llms.txt')
    ]);

    const discovery = {
      checked: Boolean(robotsRaw || sitemapRaw || llmsRaw),
      hasRobotsTxt: Boolean(robotsRaw),
      robots: robotsRaw ? evaluateRobotsTxt(robotsRaw, '/') : null,
      hasSitemapXml: Boolean(sitemapRaw),
      hasLlmsTxt: Boolean(llmsRaw && llmsRaw.trim().length > 20),
      hasLlmsFullTxt: false,
      supportsAgentMarkdown: false,
      varyAcceptSet: true
    };

    const routeIndex = new Map();
    for (const file of files) {
      routeIndex.set(file.route, file);
      if (file.route.endsWith('.html')) {
        routeIndex.set(file.route.replace(/\.html$/i, '') || '/', file);
      }
    }

    const selected = files.slice(0, maxPages);
    const parsedMap = new Map();
    for (const file of selected) {
      const html = await fs.readFile(file.fullPath, 'utf8');
      const parsed = parseHtml(html, `https://local.invalid${file.route}`);
      const scored = scorePage(parsed, {
        mode: 'local',
        target: file.fullPath,
        isHttps: true,
        status: 200,
        redirects: 0,
        ttfbMs: null,
        headers: {},
        discovery
      });
      parsedMap.set(file.route, { parsed, scored });
    }

    const entryFile = routeIndex.get('/') || selected[0];
    const depths = new Map([[entryFile.route, 0]]);
    const inbound = new Map();
    const queue = [entryFile.route];
    const seen = new Set([entryFile.route]);

    while (queue.length > 0) {
      const curr = queue.shift();
      const depth = depths.get(curr) ?? 0;
      const node = parsedMap.get(curr);
      if (!node) continue;

      for (const href of node.parsed.linksAndMedia.internalHrefs) {
        if (ASSET_EXT_RE.test(href.split('?')[0])) continue;
        const resolvedKey = resolveLocalRoute(href, curr);
        if (!resolvedKey) continue;

        const targetFile = routeIndex.get(resolvedKey);
        if (!targetFile) {
          brokenLinks.push({ from: curr, to: href, status: 404 });
          continue;
        }

        const canonical = targetFile.route;
        if (canonical !== curr) {
          inbound.set(canonical, (inbound.get(canonical) || 0) + 1);
        }
        if (!seen.has(canonical) && parsedMap.has(canonical)) {
          seen.add(canonical);
          depths.set(canonical, depth + 1);
          queue.push(canonical);
        }
      }
    }

    for (const [route, data] of parsedMap.entries()) {
      crawled.set(route, {
        url: route,
        depth: depths.has(route) ? depths.get(route) : null,
        status: 200,
        redirects: 0,
        inboundLinks: inbound.get(route) || 0,
        parsed: data.parsed,
        scored: data.scored
      });
    }
  } else {
    const rootUrl = new URL(target);
    const origin = rootUrl.origin;
    const baseHost = rootUrl.hostname.replace(/^www\./i, '').toLowerCase();

    const [robotsRes, sitemapRes, llmsRes] = await Promise.all([
      fetchUrl(`${origin}/robots.txt`, { timeoutMs: 6000 }),
      fetchUrl(`${origin}/sitemap.xml`, { timeoutMs: 6000 }),
      fetchUrl(`${origin}/llms.txt`, { timeoutMs: 6000 })
    ]);

    const hasRobotsTxt = robotsRes.ok && !/<html\b/i.test(robotsRes.text.slice(0, 200));
    const robots = hasRobotsTxt ? evaluateRobotsTxt(robotsRes.text, '/') : null;
    const sitemapUrls = sitemapRes.ok ? await resolveSitemapUrls(origin, sitemapRes.text, maxPages * 2) : [];

    const discovery = {
      checked: true,
      hasRobotsTxt,
      robots,
      hasSitemapXml: sitemapUrls.length > 0 || Boolean(robots && robots.sitemaps.length > 0),
      hasLlmsTxt: llmsRes.ok && llmsRes.text.trim().length > 20 && !/<html\b/i.test(llmsRes.text.slice(0, 200)),
      hasLlmsFullTxt: false,
      supportsAgentMarkdown: false,
      varyAcceptSet: true
    };

    const normalizeUrl = (href, base = origin) => {
      try {
        const u = new URL(href, base);
        if (!/^https?:$/i.test(u.protocol)) return null;
        if (u.hostname.replace(/^www\./i, '').toLowerCase() !== baseHost) return null;
        u.hash = '';
        if (u.pathname !== '/' && u.pathname.endsWith('/')) {
          u.pathname = u.pathname.replace(/\/+$/, '');
        }
        return u.toString();
      } catch {
        return null;
      }
    };

    const startUrl = normalizeUrl(target) || target;
    const queue = [{ url: startUrl, depth: 0, source: 'start' }];
    const enqueued = new Set([startUrl]);
    const inbound = new Map();

    for (const smUrl of sitemapUrls) {
      const norm = normalizeUrl(smUrl);
      if (norm && !enqueued.has(norm)) {
        enqueued.add(norm);
        queue.push({ url: norm, depth: null, source: 'sitemap' });
      }
    }

    const poolSize = Math.max(1, Math.min(8, Number(concurrency) || 4));
    while (queue.length > 0 && crawled.size < maxPages) {
      const remainingSlots = maxPages - crawled.size;
      const batch = queue.splice(0, Math.min(poolSize, remainingSlots));

      const results = await Promise.all(
        batch.map(async (item) => {
          const res = await fetchUrl(item.url, { timeoutMs });
          return { item, res };
        })
      );

      for (const { item, res } of results) {
        if (res.redirects >= 1) {
          redirectChains.push({ from: item.url, to: res.finalUrl, hops: res.redirects });
        }
        if (res.status >= 400 || res.status === 0) {
          brokenLinks.push({ from: item.source, to: item.url, status: res.status });
          continue;
        }
        if (res.headers.contentType && !/text\/html|application\/xhtml\+xml/i.test(res.headers.contentType)) {
          continue;
        }

        const resolvedUrl = normalizeUrl(res.finalUrl) || res.finalUrl;
        if (crawled.has(resolvedUrl)) {
          const existing = crawled.get(resolvedUrl);
          existing.inboundLinks = (existing.inboundLinks || 0) + 1;
          continue;
        }

        const parsed = parseHtml(res.text, res.finalUrl);
        const pageRobots = robots ? evaluateRobotsTxt(robotsRes.text, new URL(res.finalUrl).pathname || '/') : null;
        const scored = scorePage(parsed, {
          mode: 'remote',
          target: res.finalUrl,
          isHttps: res.finalUrl.startsWith('https:'),
          status: res.status,
          redirects: res.redirects,
          ttfbMs: res.ttfbMs,
          headers: res.headers,
          discovery: { ...discovery, robots: pageRobots || discovery.robots }
        });

        crawled.set(resolvedUrl, {
          url: resolvedUrl,
          depth: item.depth,
          status: res.status,
          redirects: res.redirects,
          inboundLinks: inbound.get(resolvedUrl) || inbound.get(item.url) || 0,
          parsed,
          scored
        });

        const childDepth = item.depth === null ? 1 : item.depth + 1;
        for (const rawHref of parsed.linksAndMedia.internalHrefs) {
          if (ASSET_EXT_RE.test(rawHref.split('?')[0])) continue;
          const nextUrl = normalizeUrl(rawHref, res.finalUrl);
          if (!nextUrl) continue;

          if (nextUrl !== item.url) {
            inbound.set(nextUrl, (inbound.get(nextUrl) || 0) + 1);
            if (crawled.has(nextUrl)) {
              const existing = crawled.get(nextUrl);
              existing.inboundLinks = inbound.get(nextUrl);
              if (existing.depth === null && item.depth !== null) {
                existing.depth = item.depth + 1;
              }
            }
          }

          if (!enqueued.has(nextUrl) && enqueued.size < maxPages * 3) {
            enqueued.add(nextUrl);
            queue.push({ url: nextUrl, depth: childDepth, source: item.url });
          }
        }
      }
    }
  }

  const pageList = Array.from(crawled.values());
  const byTitle = new Map();
  const byDesc = new Map();
  const byH1 = new Map();

  for (const page of pageList) {
    const t = page.parsed.document.title.trim().toLowerCase();
    if (t) byTitle.set(t, [...(byTitle.get(t) || []), page.url]);

    const d = page.parsed.document.metaDescription.trim().toLowerCase();
    if (d) byDesc.set(d, [...(byDesc.get(d) || []), page.url]);

    const h1 = page.parsed.content.h1Text.trim().toLowerCase();
    if (h1) byH1.set(h1, [...(byH1.get(h1) || []), page.url]);
  }

  const duplicateTitles = Array.from(byTitle.entries())
    .filter(([, urls]) => urls.length > 1)
    .map(([value, urls]) => ({ value, urls }));

  const duplicateDescriptions = Array.from(byDesc.entries())
    .filter(([, urls]) => urls.length > 1)
    .map(([value, urls]) => ({ value, urls }));

  const h1Cannibalization = Array.from(byH1.entries())
    .filter(([, urls]) => urls.length > 1)
    .map(([value, urls]) => ({ value, urls }));

  const orphanPages = pageList
    .filter((p, index) => index > 0 && p.depth !== 0 && p.inboundLinks === 0)
    .map((p) => p.url);

  const deepPages = pageList
    .filter((p) => p.depth !== null && p.depth > 3)
    .map((p) => ({ url: p.url, depth: p.depth }));

  const nearDuplicates = [];
  for (let i = 0; i < pageList.length; i++) {
    for (let j = i + 1; j < pageList.length; j++) {
      if (pageList[i].parsed.content.wordCount < 25 || pageList[j].parsed.content.wordCount < 25) continue;
      const similarity = jaccard(pageList[i].parsed.content.shingles, pageList[j].parsed.content.shingles);
      if (similarity > 0.4) {
        nearDuplicates.push({
          pageA: pageList[i].url,
          pageB: pageList[j].url,
          similarityPct: Math.round(similarity * 100),
          uniquePct: Math.round((1 - similarity) * 100)
        });
      }
    }
  }

  const averagePageScore = pageList.length
    ? Math.round(pageList.reduce((acc, p) => acc + p.scored.totalScore, 0) / pageList.length)
    : 0;

  const structuralPenalty = Math.min(
    35,
    brokenLinks.length * 5 +
      duplicateTitles.length * 4 +
      h1Cannibalization.length * 4 +
      orphanPages.length * 3 +
      nearDuplicates.length * 4 +
      deepPages.length * 2
  );

  return {
    target,
    pagesCrawled: pageList.length,
    averagePageScore,
    siteHealthScore: Math.max(0, averagePageScore - structuralPenalty),
    issues: {
      brokenLinks,
      redirectChains,
      duplicateTitles,
      duplicateDescriptions,
      h1Cannibalization,
      orphanPages,
      deepPages,
      nearDuplicates
    },
    pages: pageList.map((p) => ({
      url: p.url,
      depth: p.depth,
      inboundLinks: p.inboundLinks,
      score: p.scored.totalScore,
      grade: p.scored.grade,
      p0: p.scored.counts.p0,
      p1: p.scored.counts.p1,
      wordCount: p.parsed.content.wordCount,
      title: p.parsed.document.title
    }))
  };
}
