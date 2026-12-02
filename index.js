#!/usr/bin/env node
// lite-computer-mcp: starts the MCP server built into the lite.computer Mac app
// and passes messages straight through. It adds nothing and sends nothing anywhere.
'use strict';

const { spawn } = require('node:child_process');
const { existsSync } = require('node:fs');
const { constants } = require('node:os');

const APP = '/Applications/lite.computer.app/Contents/MacOS/lite-computer';
const STORE = 'https://apps.apple.com/app/id6829410903';

if (process.platform === 'darwin' && existsSync(APP)) {
  const child = spawn(APP, ['--mcp-stdio'], { stdio: 'inherit' });
  for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) {
    process.on(sig, () => {
      child.kill(sig);
      setTimeout(() => child.kill('SIGKILL'), 5000).unref(); // never hang on shutdown
    });
  }
  child.on('error', err => { process.stderr.write(`lite-computer-mcp: ${err.message}\n`); process.exit(1); });
  child.on('exit', (code, sig) => process.exit(code ?? 128 + (constants.signals[sig] || 0)));
} else {
  // No app: answer as an MCP server with no tools, so the client shows why.
  const why = process.platform === 'darwin'
    ? `lite.computer is not installed on this Mac. Get it on the App Store: ${STORE}`
    : `lite.computer is a Mac app (macOS 14 or later, Apple Silicon). Get it on the App Store: ${STORE}`;
  const VERSIONS = ['2025-11-25', '2025-06-18']; // single-message stdio only
  const MAX_LINE = 1024 * 1024;
  process.stderr.write(why + '\n');
  const send = msg => process.stdout.write(JSON.stringify({ jsonrpc: '2.0', ...msg }) + '\n');
  const fail = (id, code, message) => send({ id, error: { code, message } });

  const handle = line => {
    let msg;
    try { msg = JSON.parse(line); } catch { return fail(null, -32700, 'Parse error'); }
    const okId = id => id === undefined || id === null || typeof id === 'string' || Number.isFinite(id);
    if (!msg || typeof msg !== 'object' || Array.isArray(msg) || msg.jsonrpc !== '2.0' || typeof msg.method !== 'string' || !okId(msg.id) ||
        ('params' in msg && (msg.params === null || typeof msg.params !== 'object'))) {
      return fail(msg && typeof msg === 'object' && okId(msg.id) && msg.id !== undefined ? msg.id : null, -32600, 'Invalid Request');
    }
    if (msg.id === undefined) return; // notifications need no reply
    if (msg.method === 'initialize') {
      const asked = msg.params?.protocolVersion;
      if (typeof asked !== 'string') return fail(msg.id, -32602, 'protocolVersion is required');
      return send({ id: msg.id, result: {
        protocolVersion: VERSIONS.includes(asked) ? asked : VERSIONS[0],
        capabilities: { tools: {} },
        serverInfo: { name: 'lite-computer', version: require('./package.json').version },
        instructions: why,
      } });
    }
    if (msg.method === 'tools/list') return send({ id: msg.id, result: { tools: [] } });
    if (msg.method === 'ping') return send({ id: msg.id, result: {} });
    fail(msg.id, -32601, why);
  };

  let buf = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', chunk => {
    buf += chunk;
    let i;
    const tooLong = () => { process.stderr.write('lite-computer-mcp: message too long\n'); process.exit(1); };
    while ((i = buf.indexOf('\n')) >= 0) {
      if (Buffer.byteLength(buf.slice(0, i), 'utf8') > MAX_LINE) tooLong();
      const line = buf.slice(0, i).trim();
      buf = buf.slice(i + 1);
      if (line) handle(line);
    }
    if (Buffer.byteLength(buf, 'utf8') > MAX_LINE) tooLong();
  });
}
