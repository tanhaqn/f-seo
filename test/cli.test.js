import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs/promises';
import os from 'node:os';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const CLI = path.resolve('bin/f-seo.js');

test('CLI subcommands (version, help, bots, audit, crawl, markdown, init, indexnow, fail-under) work end-to-end', async () => {
  const { stdout: ver } = await execFileAsync(process.execPath, [CLI, '--version']);
  assert.equal(ver.trim(), '1.0.0');

  const { stdout: botsOut } = await execFileAsync(process.execPath, [CLI, 'bots']);
  assert.match(botsOut, /OAI-SearchBot/);
  assert.match(botsOut, /PerplexityBot/);

  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'f-seo-cli-'));
  try {
    // 1. audit --format md --out
    const reportMdPath = path.join(tmpDir, 'report.md');
    await execFileAsync(process.execPath, [
      CLI,
      'audit',
      './examples/compliant-ssr',
      '--format',
      'md',
      '--out',
      reportMdPath,
      '--fail-under',
      '95'
    ]);
    const reportMd = await fs.readFile(reportMdPath, 'utf8');
    assert.match(reportMd, /# SEO & GEO Audit Report/);

    // 2. crawl --format json
    const { stdout: crawlJson } = await execFileAsync(process.execPath, [
      CLI,
      'crawl',
      './examples/compliant-ssr',
      '--format',
      'json',
      '--fail-under',
      '95'
    ]);
    const crawlParsed = JSON.parse(crawlJson);
    assert.equal(crawlParsed.pagesCrawled, 2);
    assert.equal(crawlParsed.issues.brokenLinks.length, 0);

    // 3. markdown --out
    const mdOutPath = path.join(tmpDir, 'extracted.md');
    await execFileAsync(process.execPath, [
      CLI,
      'markdown',
      './examples/compliant-ssr/index.html',
      '--out',
      mdOutPath
    ]);
    const extracted = await fs.readFile(mdOutPath, 'utf8');
    assert.match(extracted, /# Server-Rendered Search Architecture/);

    // 4. init
    const kitDir = path.join(tmpDir, 'kit');
    await execFileAsync(process.execPath, [
      CLI,
      'init',
      '--domain',
      'https://acme.io',
      '--brand',
      'Acme IO',
      '--type',
      'ecommerce',
      '--out',
      kitDir
    ]);
    const kitFiles = await fs.readdir(kitDir);
    assert.ok(kitFiles.includes('robots.txt'));
    assert.ok(kitFiles.includes('llms.txt'));
    assert.ok(kitFiles.includes('schema-graph.json'));

    // 5. indexnow --generate-key & --dry-run
    const { stdout: generatedKey } = await execFileAsync(process.execPath, [
      CLI,
      'indexnow',
      '--generate-key'
    ]);
    assert.match(generatedKey.trim(), /^[a-f0-9]{32}$/);

    const { stdout: dryRunOut } = await execFileAsync(process.execPath, [
      CLI,
      'indexnow',
      '--host',
      'acme.io',
      '--key',
      generatedKey.trim(),
      '--urls',
      '/products/item-1',
      '--dry-run'
    ]);
    const dryPayload = JSON.parse(dryRunOut);
    assert.equal(dryPayload.urlList[0], 'https://acme.io/products/item-1');

    // 6. --fail-under exits non-zero on failing SPA
    await assert.rejects(
      execFileAsync(process.execPath, [CLI, 'audit', './examples/client-only-spa', '--fail-under', '80'])
    );
  } finally {
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});
