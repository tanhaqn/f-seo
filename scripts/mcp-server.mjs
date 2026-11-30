#!/usr/bin/env node
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  BOT_REGISTRY,
  auditTarget,
  crawlSite,
  generateSiteKit,
  loadTarget,
  toAgentMarkdown
} from '../src/index.js';

const SUPPORTED_PROTOCOLS = ['2025-03-26', '2024-11-05'];

export const MCP_TOOLS = [
  {
    name: 'audit_page',
    description:
      'Audit a live URL, local HTML file, or build directory across technical SEO, SSR bot visibility, AEO answer-first formatting, GEO citation signals, JSON-LD schema, and Core Web Vitals readiness.',
    inputSchema: {
      type: 'object',
      properties: {
        target: {
          type: 'string',
          description: 'HTTP(S) URL or local path to an HTML file or build directory'
        },
        timeoutMs: {
          type: 'number',
          description: 'Optional network timeout in milliseconds (default: 12000)'
        }
      },
      required: ['target']
    }
  },
  {
    name: 'crawl_site',
    description:
      'Crawl internal links and XML sitemaps across a live domain or static build directory to detect broken links, redirect chains, duplicate titles, H1 cannibalization, orphan pages, and near-duplicate content.',
    inputSchema: {
      type: 'object',
      properties: {
        target: {
          type: 'string',
          description: 'Root HTTP(S) URL or local build directory (e.g. ./dist, ./out)'
        },
        maxPages: {
          type: 'number',
          description: 'Maximum pages to visit (default: 30)'
        },
        concurrency: {
          type: 'number',
          description: 'Parallel fetch workers (default: 4)'
        }
      },
      required: ['target']
    }
  },
  {
    name: 'extract_markdown',
    description:
      'Convert a URL or HTML file into clean agent-ready Markdown and calculate token reduction relative to raw HTML.',
    inputSchema: {
      type: 'object',
      properties: {
        target: {
          type: 'string',
          description: 'HTTP(S) URL or local HTML file path'
        }
      },
      required: ['target']
    }
  },
  {
    name: 'generate_site_kit',
    description:
      'Generate production robots.txt, llms.txt, @graph JSON-LD structured data, and an IndexNow verification key file.',
    inputSchema: {
      type: 'object',
      properties: {
        domain: { type: 'string', description: 'Canonical site origin (e.g. https://example.com)' },
        brand: { type: 'string', description: 'Organization or product name' },
        type: {
          type: 'string',
          enum: ['corporate', 'ecommerce', 'saas', 'local', 'blog'],
          description: 'Site category profile'
        },
        policy: {
          type: 'string',
          enum: ['balanced', 'open-growth', 'strict-search'],
          description: 'Crawler access policy'
        },
        outDir: { type: 'string', description: 'Directory where generated files will be written' }
      },
      required: ['domain', 'brand', 'outDir']
    }
  },
  {
    name: 'list_crawlers',
    description:
      'Return the reference matrix of search engine and AI crawlers, JavaScript rendering support, and recommended robots.txt policies.',
    inputSchema: {
      type: 'object',
      properties: {}
    }
  }
];

async function invokeTool(name, args = {}) {
  switch (name) {
    case 'audit_page': {
      if (!args.target || typeof args.target !== 'string') {
        const err = new Error('Missing required string parameter: target');
        err.code = -32602;
        throw err;
      }
      const { targetInfo, parsed, scored } = await auditTarget(args.target, {
        timeoutMs: Number(args.timeoutMs) || 12000
      });
      return {
        target: targetInfo.target,
        status: targetInfo.status,
        score: scored.totalScore,
        grade: scored.grade,
        counts: scored.counts,
        pillars: scored.pillars,
        wordCount: parsed.content.wordCount,
        schemaTypes: parsed.schema.types,
        findings: scored.findings.filter((f) => f.severity !== 'PASS')
      };
    }

    case 'crawl_site': {
      if (!args.target || typeof args.target !== 'string') {
        const err = new Error('Missing required string parameter: target');
        err.code = -32602;
        throw err;
      }
      return await crawlSite(args.target, {
        maxPages: Number(args.maxPages) || 30,
        concurrency: Number(args.concurrency) || 4
      });
    }

    case 'extract_markdown': {
      if (!args.target || typeof args.target !== 'string') {
        const err = new Error('Missing required string parameter: target');
        err.code = -32602;
        throw err;
      }
      const info = await loadTarget(args.target);
      return toAgentMarkdown(info.html, info.target);
    }

    case 'generate_site_kit': {
      if (!args.domain || !args.brand || !args.outDir) {
        const err = new Error('Missing required parameters: domain, brand, outDir');
        err.code = -32602;
        throw err;
      }
      return await generateSiteKit(args);
    }

    case 'list_crawlers':
      return { crawlers: BOT_REGISTRY };

    default: {
      const err = new Error(`Unknown tool: ${name}`);
      err.code = -32602;
      throw err;
    }
  }
}

export async function handleRpcMessage(msg) {
  if (!msg || typeof msg !== 'object') {
    return { jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Invalid Request' } };
  }

  if (msg.id === undefined || msg.id === null) {
    return null;
  }

  try {
    if (msg.method === 'initialize') {
      const requested = msg.params?.protocolVersion;
      const protocolVersion = SUPPORTED_PROTOCOLS.includes(requested)
        ? requested
        : SUPPORTED_PROTOCOLS[0];
      return {
        jsonrpc: '2.0',
        id: msg.id,
        result: {
          protocolVersion,
          capabilities: { tools: {} },
          serverInfo: { name: 'f-seo', version: '1.0.0' }
        }
      };
    }

    if (msg.method === 'ping') {
      return { jsonrpc: '2.0', id: msg.id, result: {} };
    }

    if (msg.method === 'tools/list') {
      return { jsonrpc: '2.0', id: msg.id, result: { tools: MCP_TOOLS } };
    }

    if (msg.method === 'tools/call') {
      const { name, arguments: toolArgs } = msg.params || {};
      const result = await invokeTool(name, toolArgs || {});
      return {
        jsonrpc: '2.0',
        id: msg.id,
        result: {
          content: [{ type: 'text', text: JSON.stringify(result, null, 2) }]
        }
      };
    }

    return {
      jsonrpc: '2.0',
      id: msg.id,
      error: { code: -32601, message: `Method not found: ${msg.method}` }
    };
  } catch (err) {
    if (err.code === -32602) {
      return {
        jsonrpc: '2.0',
        id: msg.id,
        error: { code: -32602, message: err.message }
      };
    }
    return {
      jsonrpc: '2.0',
      id: msg.id,
      result: {
        isError: true,
        content: [{ type: 'text', text: err.message }]
      }
    };
  }
}

/**
 * Binary-safe framing parser supporting both LSP-style `Content-Length` headers
 * (accurate across multi-byte UTF-8 payloads) and newline-delimited JSON-RPC.
 */
export function createStdioTransport(onMessage, writeFn = (buf) => process.stdout.write(buf)) {
  let rawBuffer = Buffer.alloc(0);
  let framedMode = false;
  const HEADER_SEP = Buffer.from('\r\n\r\n', 'ascii');

  const send = (payload) => {
    const jsonBuf = Buffer.from(JSON.stringify(payload), 'utf8');
    if (framedMode) {
      const header = Buffer.from(`Content-Length: ${jsonBuf.length}\r\n\r\n`, 'ascii');
      writeFn(Buffer.concat([header, jsonBuf]));
    } else {
      writeFn(Buffer.concat([jsonBuf, Buffer.from('\n', 'ascii')]));
    }
  };

  const pushChunk = async (chunk) => {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, 'utf8');
    rawBuffer = Buffer.concat([rawBuffer, buf]);

    while (rawBuffer.length > 0) {
      const leading = rawBuffer.subarray(0, 20).toString('ascii').trimStart();
      if (leading.toLowerCase().startsWith('content-length:')) {
        framedMode = true;
        const sepIdx = rawBuffer.indexOf(HEADER_SEP);
        if (sepIdx === -1) break;

        const headerText = rawBuffer.subarray(0, sepIdx).toString('ascii');
        const match = headerText.match(/Content-Length:\s*(\d+)/i);
        if (!match) {
          rawBuffer = rawBuffer.subarray(sepIdx + 4);
          continue;
        }

        const contentLen = Number(match[1]);
        const bodyStart = sepIdx + 4;
        if (rawBuffer.length < bodyStart + contentLen) break;

        const jsonSlice = rawBuffer.subarray(bodyStart, bodyStart + contentLen).toString('utf8');
        rawBuffer = rawBuffer.subarray(bodyStart + contentLen);

        let parsed;
        try {
          parsed = JSON.parse(jsonSlice);
        } catch {
          send({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } });
          continue;
        }
        const reply = await onMessage(parsed);
        if (reply) send(reply);
      } else {
        const nlIdx = rawBuffer.indexOf(0x0a);
        if (nlIdx === -1) break;

        const line = rawBuffer.subarray(0, nlIdx).toString('utf8').trim();
        rawBuffer = rawBuffer.subarray(nlIdx + 1);
        if (!line) continue;

        let parsed;
        try {
          parsed = JSON.parse(line);
        } catch {
          send({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } });
          continue;
        }
        const reply = await onMessage(parsed);
        if (reply) send(reply);
      }
    }
  };

  return { pushChunk, send };
}

const isMain =
  process.argv[1] &&
  path.resolve(fileURLToPath(import.meta.url)) === path.resolve(process.argv[1]);

if (isMain) {
  const transport = createStdioTransport(handleRpcMessage);
  let queue = Promise.resolve();
  process.stdin.on('data', (chunk) => {
    queue = queue.then(() => transport.pushChunk(chunk)).catch((err) => {
      process.stderr.write(`f-seo mcp error: ${err.message}\n`);
    });
  });
}
