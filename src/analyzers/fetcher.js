import fs from 'node:fs/promises';
import path from 'node:path';
import { BOT_REGISTRY } from '../data/bots.js';

const MAX_RESPONSE_BYTES = 5 * 1024 * 1024;

/**
 * Matches a URL path against an RFC 9309 Section 2.2.2 robots.txt pattern (`*` wildcards and `$` end anchor).
 */
export function matchRobotsPattern(pattern, targetPath = '/') {
  if (!pattern) return false;
  const anchoredEnd = pattern.endsWith('$');
  const raw = anchoredEnd ? pattern.slice(0, -1) : pattern;
  const escaped = raw
    .replace(/[.+?^${}()|[\]\\]/g, '\\$&')
    .replace(/\*/g, '.*');
  const re = new RegExp(`^${escaped}${anchoredEnd ? '$' : ''}`);
  return re.test(targetPath);
}

/**
 * Parses robots.txt per RFC 9309 and evaluates access for monitored crawlers against `targetPath`.
 */
export function evaluateRobotsTxt(robotsText = '', targetPath = '/') {
  const lines = String(robotsText || '')
    .split(/\r?\n/)
    .map((line) => line.replace(/#.*$/, '').trim())
    .filter(Boolean);

  const groups = [];
  let agents = [];
  let rules = [];
  const sitemaps = [];

  for (const line of lines) {
    const colon = line.indexOf(':');
    if (colon === -1) continue;
    const key = line.slice(0, colon).trim().toLowerCase();
    const val = line.slice(colon + 1).trim();

    if (key === 'sitemap') {
      if (val) sitemaps.push(val);
      continue;
    }
    if (key === 'user-agent') {
      if (rules.length > 0) {
        groups.push({ agents, rules });
        agents = [];
        rules = [];
      }
      agents.push(val.toLowerCase());
    } else if (key === 'allow' || key === 'disallow') {
      if (agents.length === 0) agents.push('*');
      rules.push({ type: key, pattern: val });
    }
  }
  if (agents.length > 0) groups.push({ agents, rules });

  function isAllowed(botName) {
    const token = botName.toLowerCase();
    const specific = groups.filter((g) => g.agents.includes(token)).flatMap((g) => g.rules);
    const fallback = groups.filter((g) => g.agents.includes('*')).flatMap((g) => g.rules);
    const active = specific.length > 0 ? specific : fallback;
    if (active.length === 0) return true;

    let winner = null;
    for (const rule of active) {
      if (rule.pattern === '') continue;
      if (matchRobotsPattern(rule.pattern, targetPath)) {
        const len = rule.pattern.replace(/\*/g, '').length;
        if (!winner || len > winner.len || (len === winner.len && rule.type === 'allow')) {
          winner = { type: rule.type, len };
        }
      }
    }
    return winner ? winner.type !== 'disallow' : true;
  }

  const botAccess = {};
  for (const bot of BOT_REGISTRY) {
    botAccess[bot.userAgent] = isAllowed(bot.userAgent);
  }

  return { sitemaps, botAccess };
}

async function readBoundedText(response, maxBytes = MAX_RESPONSE_BYTES) {
  if (!response.body) return await response.text();
  const reader = response.body.getReader();
  const chunks = [];
  let total = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      chunks.push(value.subarray(0, value.byteLength - (total - maxBytes)));
      await reader.cancel().catch(() => {});
      break;
    }
    chunks.push(value);
  }
  return Buffer.concat(chunks).toString('utf8');
}

export async function fetchUrl(
  url,
  {
    timeoutMs = 10000,
    accept = 'text/html,text/plain,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8'
  } = {}
) {
  const started = performance.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    let current = url;
    let redirects = 0;
    let res = null;

    while (redirects <= 5) {
      res = await fetch(current, {
        signal: controller.signal,
        redirect: 'manual',
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; f-seo/1.0; +https://github.com/f-seo)',
          Accept: accept
        }
      });

      if ([301, 302, 303, 307, 308].includes(res.status)) {
        const location = res.headers.get('location');
        if (!location) break;
        current = new URL(location, current).toString();
        redirects++;
        continue;
      }
      break;
    }

    const ttfbMs = Math.round(performance.now() - started);
    const contentType = res ? res.headers.get('content-type') || '' : '';
    const isBinary =
      res &&
      contentType &&
      !/^(text\/|application\/(xhtml\+xml|xml|rss\+xml|atom\+xml|json|ld\+json))/i.test(contentType);
    const text = res && !isBinary ? await readBoundedText(res) : '';

    const headers = res
      ? {
          xRobotsTag: res.headers.get('x-robots-tag') || '',
          contentType,
          strictTransportSecurity: res.headers.get('strict-transport-security') || '',
          xContentTypeOptions: res.headers.get('x-content-type-options') || '',
          contentSecurityPolicy: res.headers.get('content-security-policy') || '',
          vary: res.headers.get('vary') || '',
          xMarkdownTokens: res.headers.get('x-markdown-tokens') || ''
        }
      : {};

    return {
      ok: Boolean(res && res.ok),
      status: res ? res.status : 0,
      redirects,
      ttfbMs,
      finalUrl: current,
      headers,
      text
    };
  } catch (err) {
    return {
      ok: false,
      status: 0,
      redirects: 0,
      ttfbMs: Math.round(performance.now() - started),
      finalUrl: url,
      headers: {},
      text: '',
      error: err.message
    };
  } finally {
    clearTimeout(timer);
  }
}

export async function loadTarget(target, { timeoutMs = 12000 } = {}) {
  if (/^https?:\/\//i.test(target)) {
    const main = await fetchUrl(target, { timeoutMs });
    if (!main.text && main.status === 0) {
      throw new Error(`Failed to fetch ${target}: ${main.error || 'network error'}`);
    }

    const parsedUrl = new URL(main.finalUrl);
    const origin = parsedUrl.origin;

    const [robotsRes, sitemapRes, llmsRes, llmsFullRes, mdProbe] = await Promise.all([
      fetchUrl(`${origin}/robots.txt`, { timeoutMs: 6000 }),
      fetchUrl(`${origin}/sitemap.xml`, { timeoutMs: 6000 }),
      fetchUrl(`${origin}/llms.txt`, { timeoutMs: 6000 }),
      fetchUrl(`${origin}/llms-full.txt`, { timeoutMs: 6000 }),
      fetchUrl(main.finalUrl, { timeoutMs: 6000, accept: 'text/markdown' })
    ]);

    const hasRobotsTxt = robotsRes.ok && !/<html\b/i.test(robotsRes.text.slice(0, 200));
    const robots = hasRobotsTxt ? evaluateRobotsTxt(robotsRes.text, parsedUrl.pathname || '/') : null;
    const hasSitemapXml =
      (sitemapRes.ok && /<(urlset|sitemapindex)\b/i.test(sitemapRes.text)) ||
      Boolean(robots && robots.sitemaps.length > 0);
    const hasLlmsTxt = llmsRes.ok && llmsRes.text.trim().length > 20 && !/<html\b/i.test(llmsRes.text.slice(0, 200));
    const hasLlmsFullTxt =
      llmsFullRes.ok && llmsFullRes.text.trim().length > 40 && !/<html\b/i.test(llmsFullRes.text.slice(0, 200));

    const supportsAgentMarkdown = mdProbe.ok && /text\/markdown/i.test(mdProbe.headers.contentType || '');
    const varyAcceptSet = /\baccept\b/i.test(mdProbe.headers.vary || main.headers.vary || '');

    return {
      mode: 'remote',
      target: main.finalUrl,
      isHttps: parsedUrl.protocol === 'https:',
      status: main.status,
      redirects: main.redirects,
      ttfbMs: main.ttfbMs,
      headers: main.headers,
      html: main.text,
      discovery: {
        checked: true,
        hasRobotsTxt,
        robots,
        hasSitemapXml,
        hasLlmsTxt,
        hasLlmsFullTxt,
        supportsAgentMarkdown,
        varyAcceptSet
      }
    };
  }

  const resolved = path.resolve(target);
  const stat = await fs.stat(resolved);
  let htmlPath = resolved;
  let rootDir = path.dirname(resolved);

  if (stat.isDirectory()) {
    rootDir = resolved;
    const candidates = ['index.html', 'public/index.html', 'dist/index.html', 'out/index.html'];
    let matched = '';
    for (const rel of candidates) {
      const candidate = path.join(resolved, rel);
      try {
        if ((await fs.stat(candidate)).isFile()) {
          matched = candidate;
          rootDir = path.dirname(candidate);
          break;
        }
      } catch {
        // ignore missing candidate
      }
    }
    if (!matched) {
      throw new Error(`No index.html found in directory: ${resolved}`);
    }
    htmlPath = matched;
  }

  const html = await fs.readFile(htmlPath, 'utf8');
  const readOptional = (name) => fs.readFile(path.join(rootDir, name), 'utf8').catch(() => null);
  const [robotsLocal, sitemapLocal, llmsLocal, llmsFullLocal] = await Promise.all([
    readOptional('robots.txt'),
    readOptional('sitemap.xml'),
    readOptional('llms.txt'),
    readOptional('llms-full.txt')
  ]);

  const checked = Boolean(robotsLocal !== null || sitemapLocal !== null || llmsLocal !== null || llmsFullLocal !== null);
  const robots = robotsLocal ? evaluateRobotsTxt(robotsLocal, '/') : null;

  return {
    mode: 'local',
    target: htmlPath,
    rootDir,
    isHttps: true,
    status: 200,
    redirects: 0,
    ttfbMs: null,
    headers: {},
    html,
    discovery: {
      checked,
      hasRobotsTxt: Boolean(robotsLocal),
      robots,
      hasSitemapXml: Boolean(sitemapLocal) || Boolean(robots && robots.sitemaps.length > 0),
      hasLlmsTxt: Boolean(llmsLocal && llmsLocal.trim().length > 20),
      hasLlmsFullTxt: Boolean(llmsFullLocal && llmsFullLocal.trim().length > 40),
      supportsAgentMarkdown: false,
      varyAcceptSet: true
    }
  };
}
