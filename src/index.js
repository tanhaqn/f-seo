import fs from 'node:fs/promises';
import path from 'node:path';
import { parseHtml } from './analyzers/html.js';
import { evaluateRobotsTxt, fetchUrl, loadTarget, matchRobotsPattern } from './analyzers/fetcher.js';
import { scorePage } from './analyzers/scorer.js';
import { crawlSite } from './analyzers/crawler.js';
import { toAgentMarkdown } from './converters/markdown.js';
import { generateRobotsTxt } from './generators/robots.js';
import { generateLlmsTxt } from './generators/llms.js';
import { generateSchemaGraph } from './generators/schema.js';
import { buildIndexNowPayload, generateIndexNowKey, submitIndexNow } from './protocols/indexnow.js';
import { BOT_REGISTRY, DEPRECATED_SERP_SCHEMAS } from './data/bots.js';

export {
  BOT_REGISTRY,
  DEPRECATED_SERP_SCHEMAS,
  parseHtml,
  loadTarget,
  fetchUrl,
  evaluateRobotsTxt,
  matchRobotsPattern,
  scorePage,
  crawlSite,
  toAgentMarkdown,
  generateRobotsTxt,
  generateLlmsTxt,
  generateSchemaGraph,
  generateIndexNowKey,
  buildIndexNowPayload,
  submitIndexNow
};

export async function auditTarget(target, options = {}) {
  const targetInfo = await loadTarget(target, options);
  const parsed = parseHtml(targetInfo.html, targetInfo.mode === 'remote' ? targetInfo.target : '');
  const scored = scorePage(parsed, targetInfo);
  return {
    targetInfo,
    parsed: {
      ...parsed,
      content: { ...parsed.content, shingles: undefined }
    },
    scored
  };
}

export async function generateSiteKit({
  domain = 'https://example.com',
  brand = 'Acme',
  type = 'corporate',
  policy = 'balanced',
  outDir
}) {
  const normalizedDomain = /^https?:\/\//i.test(domain) ? domain : `https://${domain}`;
  const resolvedOut = path.resolve(outDir || './seo-kit');
  const indexNowKey = generateIndexNowKey();

  const robotsTxt = generateRobotsTxt({ domain: normalizedDomain, policy });
  const llmsTxt = generateLlmsTxt({ domain: normalizedDomain, brand, type });
  const schemaGraph = generateSchemaGraph({ domain: normalizedDomain, brand, type });

  await fs.mkdir(resolvedOut, { recursive: true });
  await Promise.all([
    fs.writeFile(path.join(resolvedOut, 'robots.txt'), robotsTxt, 'utf8'),
    fs.writeFile(path.join(resolvedOut, 'llms.txt'), llmsTxt, 'utf8'),
    fs.writeFile(path.join(resolvedOut, 'schema-graph.json'), `${JSON.stringify(schemaGraph, null, 2)}\n`, 'utf8'),
    fs.writeFile(path.join(resolvedOut, `${indexNowKey}.txt`), indexNowKey, 'utf8')
  ]);

  return {
    outDir: resolvedOut,
    indexNowKey,
    files: ['robots.txt', 'llms.txt', 'schema-graph.json', `${indexNowKey}.txt`]
  };
}
