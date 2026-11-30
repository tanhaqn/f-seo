import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { auditTarget, crawlSite, submitIndexNow } from '../src/index.js';

function startTestServer() {
  let lastIndexNowBody = null;

  const server = http.createServer((req, res) => {
    const host = req.headers.host;
    const origin = `http://${host}`;
    const accept = req.headers.accept || '';

    if (req.method === 'POST' && req.url === '/indexnow') {
      let body = '';
      req.on('data', (chunk) => { body += chunk; });
      req.on('end', () => {
        lastIndexNowBody = JSON.parse(body);
        res.writeHead(202, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ accepted: true }));
      });
      return;
    }

    if (req.url === '/robots.txt') {
      res.writeHead(200, { 'Content-Type': 'text/plain' });
      res.end(`User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`);
      return;
    }

    if (req.url === '/llms.txt') {
      res.writeHead(200, { 'Content-Type': 'text/plain' });
      res.end(`# Test Docs\n\n> Canonical test documentation index.\n\n- [Home](${origin}/)\n`);
      return;
    }

    // Sitemap index pointing to a child sitemap that exposes an unlinked orphan page
    if (req.url === '/sitemap.xml') {
      res.writeHead(200, { 'Content-Type': 'application/xml' });
      res.end(`<?xml version="1.0" encoding="UTF-8"?>
        <sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
          <sitemap><loc>${origin}/sitemap-pages.xml</loc></sitemap>
        </sitemapindex>`);
      return;
    }

    if (req.url === '/sitemap-pages.xml') {
      res.writeHead(200, { 'Content-Type': 'application/xml' });
      res.end(`<?xml version="1.0" encoding="UTF-8"?>
        <urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
          <url><loc>${origin}/</loc></url>
          <url><loc>${origin}/orphan-page</loc></url>
        </urlset>`);
      return;
    }

    if (req.url === '/hop-1') {
      res.writeHead(301, { Location: '/hop-2' });
      res.end();
      return;
    }

    if (req.url === '/hop-2') {
      res.writeHead(302, { Location: '/dup-page' });
      res.end();
      return;
    }

    if (req.url === '/') {
      if (accept.includes('text/markdown') && !accept.includes('text/html')) {
        res.writeHead(200, {
          'Content-Type': 'text/markdown; charset=utf-8',
          Vary: 'Accept',
          'x-markdown-tokens': '42'
        });
        res.end('# Home Markdown\n');
        return;
      }

      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', Vary: 'Accept' });
      res.end(`<!doctype html><html lang="en"><head>
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title>Shared Duplicate Title Across Test Server Routes</title>
        <meta name="description" content="Complete technical description with sufficient length to satisfy the standard 130 to 155 character window cleanly in tests.">
        <link rel="canonical" href="${origin}/">
      </head><body><main>
        <h1>Shared Cannibalized H1</h1>
        <p>Server-rendered copy with 42% lower latency and 180ms p75 response across 50 test runs in staging environments today, verifying deterministic template rendering and low overhead for search crawlers across distributed edge regions.</p>
        <a href="/dup-page">Duplicate Sibling</a>
        <a href="/hop-1">Redirect Hop Link</a>
        <a href="/broken-404">Broken Link</a>
      </main></body></html>`);
      return;
    }

    if (req.url === '/dup-page') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(`<!doctype html><html lang="en"><head>
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title>Shared Duplicate Title Across Test Server Routes</title>
      </head><body><main>
        <h1>Shared Cannibalized H1</h1>
        <p>Server-rendered copy with 42% lower latency and 180ms p75 response across 50 test runs in staging environments today, verifying deterministic template rendering and low overhead for search crawlers across distributed edge regions.</p>
      </main></body></html>`);
      return;
    }

    if (req.url === '/orphan-page') {
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(`<!doctype html><html lang="en"><head>
        <meta name="viewport" content="width=device-width, initial-scale=1">
        <title>Standalone Orphan Page Listed Only In XML Sitemap</title>
      </head><body><main>
        <h1>Unique Orphan Heading</h1>
        <p>Completely distinct technical documentation body about index partitioning strategies.</p>
      </main></body></html>`);
      return;
    }

    res.writeHead(404, { 'Content-Type': 'text/plain' });
    res.end('Not found');
  });

  return new Promise((resolve) => {
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({
        origin: `http://127.0.0.1:${port}`,
        getLastIndexNow: () => lastIndexNowBody,
        close: () => new Promise((r) => server.close(r))
      });
    });
  });
}

test('audits remote HTTP origin including Accept: text/markdown + Vary: Accept negotiation and redirect hops', async () => {
  const srv = await startTestServer();
  try {
    const rootAudit = await auditTarget(`${srv.origin}/`);
    assert.equal(rootAudit.targetInfo.discovery.hasRobotsTxt, true);
    assert.equal(rootAudit.targetInfo.discovery.hasSitemapXml, true);
    assert.equal(rootAudit.targetInfo.discovery.hasLlmsTxt, true);
    assert.equal(rootAudit.targetInfo.discovery.supportsAgentMarkdown, true);
    assert.equal(rootAudit.targetInfo.discovery.varyAcceptSet, true);

    const redirectedAudit = await auditTarget(`${srv.origin}/hop-1`);
    assert.equal(redirectedAudit.targetInfo.redirects, 2);
    const hopFinding = redirectedAudit.scored.findings.find((f) => f.title.includes('Multi-hop redirect chain'));
    assert.ok(hopFinding, 'Expected redirect chain finding');
  } finally {
    await srv.close();
  }
});

test('crawls live HTTP site, resolves <sitemapindex>, and detects orphans, 404s, redirects, duplicates, and near-duplicates', async () => {
  const srv = await startTestServer();
  try {
    const report = await crawlSite(`${srv.origin}/`, { maxPages: 20, concurrency: 3 });
    assert.ok(report.pagesCrawled >= 3);
    assert.ok(report.issues.brokenLinks.some((b) => b.to.endsWith('/broken-404') && b.status === 404));
    assert.ok(report.issues.redirectChains.some((r) => r.hops === 2));
    assert.equal(report.issues.duplicateTitles.length, 1);
    assert.equal(report.issues.h1Cannibalization.length, 1);
    assert.ok(report.issues.orphanPages.some((u) => u.endsWith('/orphan-page')));
    assert.ok(report.issues.nearDuplicates.length >= 1);

    // Also verify real HTTP POST for submitIndexNow
    const idxRes = await submitIndexNow(
      { host: 'example.com', key: 'abcdef1234567890', urls: ['/updated-doc'] },
      { endpoint: `${srv.origin}/indexnow` }
    );
    assert.equal(idxRes.ok, true);
    assert.equal(idxRes.status, 202);
    assert.equal(srv.getLastIndexNow().urlList[0], 'https://example.com/updated-doc');
  } finally {
    await srv.close();
  }
});
