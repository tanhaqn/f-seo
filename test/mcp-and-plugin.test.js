import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import fs from 'node:fs/promises';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { createStdioTransport, handleRpcMessage } from '../scripts/mcp-server.mjs';
import { validatePluginRoot } from '../scripts/validate-plugin.mjs';

test('plugin manifest, mcp_config.json, skills, agents, rules, and logo pass strict validation', async () => {
  const result = await validatePluginRoot(process.cwd());
  assert.deepEqual(result.errors, []);
  assert.deepEqual(result.warnings, []);
  assert.equal(result.ok, true);
});

test('MCP transport handles multi-byte UTF-8 Content-Length frames split mid-character across chunks', async () => {
  const outputs = [];
  const transport = createStdioTransport(handleRpcMessage, (buf) => outputs.push(buf));

  // Include multi-byte Vietnamese UTF-8 characters to ensure byte-length vs string-length safety
  const reqObj = {
    jsonrpc: '2.0',
    id: 42,
    method: 'tools/call',
    params: {
      name: 'audit_page',
      arguments: { target: './examples/compliant-ssr' },
      _note: 'Kiểm tra phân mảnh chuỗi UTF-8 đa byte — tiếng Việt chuẩn xác'
    }
  };
  const bodyBuf = Buffer.from(JSON.stringify(reqObj), 'utf8');
  const frameBuf = Buffer.concat([
    Buffer.from(`Content-Length: ${bodyBuf.length}\r\n\r\n`, 'ascii'),
    bodyBuf
  ]);

  // Split right inside the header AND inside the multi-byte UTF-8 body
  const cut1 = 10;
  const cut2 = frameBuf.length - 17;
  await transport.pushChunk(frameBuf.subarray(0, cut1));
  await transport.pushChunk(frameBuf.subarray(cut1, cut2));
  await transport.pushChunk(frameBuf.subarray(cut2));

  assert.equal(outputs.length, 1);
  const rawReply = outputs[0].toString('utf8');
  assert.match(rawReply, /^Content-Length: \d+\r\n\r\n/);
  const jsonPart = rawReply.slice(rawReply.indexOf('\r\n\r\n') + 4);
  const parsed = JSON.parse(jsonPart);
  assert.equal(parsed.id, 42);
  const toolResult = JSON.parse(parsed.result.content[0].text);
  assert.equal(toolResult.grade, 'A+');
});

test('spawned MCP server subprocess executes initialize, tools/list, generate_site_kit, and error codes over stdio', async () => {
  const serverPath = path.resolve('scripts/mcp-server.mjs');
  const child = spawn(process.execPath, [serverPath], { stdio: ['pipe', 'pipe', 'pipe'] });

  const sendLine = (obj) => {
    child.stdin.write(`${JSON.stringify(obj)}\n`);
  };

  const responses = [];
  let lineBuf = '';
  const waitForCount = (count) =>
    new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(new Error('MCP subprocess timed out')), 8000);
      const onData = (chunk) => {
        lineBuf += chunk.toString('utf8');
        let idx;
        while ((idx = lineBuf.indexOf('\n')) !== -1) {
          const line = lineBuf.slice(0, idx).trim();
          lineBuf = lineBuf.slice(idx + 1);
          if (line) responses.push(JSON.parse(line));
        }
        if (responses.length >= count) {
          clearTimeout(timer);
          child.stdout.off('data', onData);
          resolve();
        }
      };
      child.stdout.on('data', onData);
    });

  const tmpDir = await fs.mkdtemp(path.join(os.tmpdir(), 'f-seo-mcp-kit-'));
  try {
    const done = waitForCount(4);
    sendLine({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-03-26' } });
    sendLine({ jsonrpc: '2.0', method: 'notifications/initialized' }); // notification: no response expected
    sendLine({ jsonrpc: '2.0', id: 2, method: 'tools/list' });
    sendLine({
      jsonrpc: '2.0',
      id: 3,
      method: 'tools/call',
      params: {
        name: 'generate_site_kit',
        arguments: { domain: 'https://acme.dev', brand: 'Acme Dev', type: 'saas', outDir: tmpDir }
      }
    });
    sendLine({
      jsonrpc: '2.0',
      id: 4,
      method: 'tools/call',
      params: { name: 'audit_page', arguments: {} }
    });

    await done;

    assert.equal(responses[0].result.protocolVersion, '2025-03-26');
    assert.equal(responses[1].result.tools.length, 5);
    const kitData = JSON.parse(responses[2].result.content[0].text);
    assert.equal(kitData.files.includes('robots.txt'), true);
    assert.equal(responses[3].error.code, -32602);
  } finally {
    child.kill();
    await fs.rm(tmpDir, { recursive: true, force: true });
  }
});
