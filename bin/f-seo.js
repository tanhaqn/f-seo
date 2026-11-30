#!/usr/bin/env node
import fs from 'node:fs/promises';
import path from 'node:path';
import {
  BOT_REGISTRY,
  auditTarget,
  crawlSite,
  generateIndexNowKey,
  generateSiteKit,
  loadTarget,
  submitIndexNow,
  toAgentMarkdown
} from '../src/index.js';
import {
  formatAuditMarkdown,
  formatAuditText,
  formatCrawlText
} from '../src/reporters/format.js';

function parseArgv(argv) {
  const positional = [];
  const flags = {};
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token === '-h') {
      flags.help = true;
      continue;
    }
    if (token === '-v') {
      flags.version = true;
      continue;
    }
    if (token.startsWith('--')) {
      const eq = token.indexOf('=');
      if (eq !== -1) {
        flags[token.slice(2, eq)] = token.slice(eq + 1);
      } else {
        const key = token.slice(2);
        const next = argv[i + 1];
        if (next && !next.startsWith('-')) {
          flags[key] = next;
          i++;
        } else {
          flags[key] = true;
        }
      }
    } else {
      positional.push(token);
    }
  }
  return { positional, flags };
}

const USAGE = `Usage: f-seo <command> [options]

Commands:
  audit <url|path>       Audit a single URL, HTML file, or build directory
  crawl <url|dir>        Crawl internal links & sitemap across a site or build folder
  markdown <url|path>    Extract clean agent-ready Markdown and token telemetry
  init                   Generate robots.txt, llms.txt, JSON-LD @graph, and IndexNow key
  indexnow               Generate an IndexNow key or push updated URLs
  bots                   List search & AI crawler user-agents and JS execution capabilities

Options:
  --format <text|md|json>  Output format for audit/crawl (default: text)
  --out <file|dir>         Write report or generated files to disk
  --fail-under <score>     Exit with code 1 if score is below threshold or P0 errors exist
  --max-pages <n>          Maximum pages to visit during crawl (default: 30)
  --concurrency <n>        Parallel HTTP workers during crawl (default: 4)
  --timeout <ms>           Request timeout in milliseconds (default: 10000)
  --domain <url>           Canonical site origin for init (e.g. https://example.com)
  --brand <name>           Organization or product name for init
  --type <kind>            Site profile: corporate | ecommerce | saas | local | blog
  --policy <mode>          Bot policy: balanced | open-growth | strict-search
  --help, -h               Show help
  --version, -v            Print version`;

async function main() {
  const { positional, flags } = parseArgv(process.argv.slice(2));
  const cmd = positional[0];

  if (flags.version) {
    console.log('1.0.0');
    return;
  }

  if (!cmd || flags.help || cmd === 'help') {
    console.log(USAGE);
    return;
  }

  if (cmd === 'bots') {
    console.log(
      `${'USER-AGENT'.padEnd(20)} ${'VENDOR'.padEnd(13)} ${'JS'.padEnd(5)} ${'DEFAULT'.padEnd(10)} SURFACES`
    );
    for (const b of BOT_REGISTRY) {
      console.log(
        `${b.userAgent.padEnd(20)} ${b.vendor.padEnd(13)} ${(b.executesJs ? 'yes' : 'no').padEnd(5)} ${b.policy.padEnd(10)} ${b.surfaces}`
      );
    }
    return;
  }

  if (cmd === 'audit') {
    const target = positional[1] || flags.target;
    if (!target) {
      console.error('Error: missing <url|path> target for `f-seo audit`.');
      process.exitCode = 1;
      return;
    }

    const timeoutMs = flags.timeout ? Number(flags.timeout) : 12000;
    const { targetInfo, parsed, scored } = await auditTarget(target, { timeoutMs });
    const fmt = flags.json ? 'json' : flags.format || 'text';

    const payload = {
      target: targetInfo.target,
      mode: targetInfo.mode,
      status: targetInfo.status,
      ttfbMs: targetInfo.ttfbMs,
      parsed,
      scored
    };

    const rendered =
      fmt === 'json'
        ? JSON.stringify(payload, null, 2)
        : fmt === 'md'
          ? formatAuditMarkdown(targetInfo, parsed, scored)
          : formatAuditText(targetInfo, parsed, scored);

    console.log(rendered);

    if (typeof flags.out === 'string') {
      const outPath = path.resolve(flags.out);
      await fs.mkdir(path.dirname(outPath), { recursive: true });
      const fileContent = outPath.endsWith('.json')
        ? `${JSON.stringify(payload, null, 2)}\n`
        : outPath.endsWith('.md')
          ? formatAuditMarkdown(targetInfo, parsed, scored)
          : `${rendered}\n`;
      await fs.writeFile(outPath, fileContent, 'utf8');
    }

    if (flags['fail-under'] !== undefined) {
      const threshold = Number(flags['fail-under']);
      if (scored.totalScore < threshold || scored.counts.p0 > 0) {
        console.error(
          `Gate failed: score ${scored.totalScore}/100 (required >= ${threshold}), P0 issues: ${scored.counts.p0}`
        );
        process.exitCode = 1;
      }
    }
    return;
  }

  if (cmd === 'crawl') {
    const target = positional[1] || flags.target;
    if (!target) {
      console.error('Error: missing <url|dir> target for `f-seo crawl`.');
      process.exitCode = 1;
      return;
    }

    const result = await crawlSite(target, {
      maxPages: flags['max-pages'] ? Number(flags['max-pages']) : 30,
      concurrency: flags.concurrency ? Number(flags.concurrency) : 4,
      timeoutMs: flags.timeout ? Number(flags.timeout) : 10000
    });

    const fmt = flags.json ? 'json' : flags.format || 'text';
    const rendered = fmt === 'json' ? JSON.stringify(result, null, 2) : formatCrawlText(result);
    console.log(rendered);

    if (typeof flags.out === 'string') {
      const outPath = path.resolve(flags.out);
      await fs.mkdir(path.dirname(outPath), { recursive: true });
      await fs.writeFile(outPath, `${JSON.stringify(result, null, 2)}\n`, 'utf8');
    }

    if (flags['fail-under'] !== undefined) {
      const threshold = Number(flags['fail-under']);
      const broken = result.issues.brokenLinks.length;
      if (result.siteHealthScore < threshold || broken > 0) {
        console.error(
          `Gate failed: site health ${result.siteHealthScore}/100 (required >= ${threshold}), broken links: ${broken}`
        );
        process.exitCode = 1;
      }
    }
    return;
  }

  if (cmd === 'markdown') {
    const target = positional[1] || flags.target;
    if (!target) {
      console.error('Error: missing <url|path> target for `f-seo markdown`.');
      process.exitCode = 1;
      return;
    }

    const targetInfo = await loadTarget(target);
    const res = toAgentMarkdown(targetInfo.html, targetInfo.target);

    if (typeof flags.out === 'string') {
      const outPath = path.resolve(flags.out);
      await fs.mkdir(path.dirname(outPath), { recursive: true });
      await fs.writeFile(outPath, res.markdown, 'utf8');
      console.log(
        `Wrote ${outPath} (${res.markdownTokens} tokens, ${res.tokenSavingsPct}% smaller than raw HTML)`
      );
    } else {
      process.stdout.write(res.markdown);
      console.error(
        `[x-markdown-tokens: ${res.markdownTokens} | html-tokens: ${res.rawHtmlTokens} | reduction: ${res.tokenSavingsPct}%]`
      );
    }
    return;
  }

  if (cmd === 'init' || cmd === 'init-site') {
    const kit = await generateSiteKit({
      domain: flags.domain || 'https://example.com',
      brand: flags.brand || 'Acme',
      type: flags.type || 'corporate',
      policy: flags.policy || 'balanced',
      outDir: flags.out || './seo-kit'
    });
    console.log(`Generated SEO & AI discovery files in ${kit.outDir}:`);
    for (const file of kit.files) {
      console.log(`  - ${file}`);
    }
    return;
  }

  if (cmd === 'indexnow') {
    if (flags['generate-key']) {
      console.log(generateIndexNowKey());
      return;
    }

    const urls = String(flags.urls || '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    const res = await submitIndexNow(
      {
        host: flags.host,
        key: flags.key,
        keyLocation: flags['key-location'],
        urls
      },
      { dryRun: Boolean(flags['dry-run']) }
    );

    if (res.dryRun) {
      console.log(JSON.stringify(res.payload, null, 2));
    } else if (res.ok) {
      console.log(`IndexNow accepted ${res.payload.urlList.length} URL(s) (HTTP ${res.status}).`);
    } else {
      console.error(`IndexNow rejected request (HTTP ${res.status}): ${res.responseText}`);
      process.exitCode = 1;
    }
    return;
  }

  console.error(`Unknown command "${cmd}". Run \`f-seo --help\` for usage.`);
  process.exitCode = 1;
}

main().catch((err) => {
  console.error(`Error: ${err.message}`);
  process.exitCode = 1;
});
