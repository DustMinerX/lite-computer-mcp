#!/usr/bin/env node
// lite-computer-mcp: starts the MCP server built into the lite.computer Mac app
// and passes messages straight through. It adds nothing and sends nothing anywhere.
'use strict';

const { spawn } = require('node:child_process');
const { existsSync } = require('node:fs');

const APP = '/Applications/lite.computer.app/Contents/MacOS/lite-computer';
const STORE = 'https://apps.apple.com/app/id6829410903';

if (process.platform === 'darwin' && existsSync(APP)) {
  const child = spawn(APP, ['--mcp-stdio'], { stdio: 'inherit' });
  for (const sig of ['SIGINT', 'SIGTERM', 'SIGHUP']) process.on(sig, () => child.kill(sig));
  child.on('error', err => { process.stderr.write(`lite-computer-mcp: ${err.message}\n`); process.exit(1); });
  child.on('exit', (code, sig) => process.exit(code ?? (sig ? 1 : 0)));
} else {
  // No app: answer as an MCP server with no tools, so the client shows why.
  const why = process.platform === 'darwin'
    ? `lite.computer is not installed on this Mac. Get it on the App Store: ${STORE}`
    : `lite.computer is a Mac app (macOS 14 or later, Apple Silicon). Get it on the App Store: ${STORE}`;
  process.stderr.write(why + '\n');
  const reply = (id, result) => process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id, result }) + '\n');
  let buf = '';
  process.stdin.setEncoding('utf8');
  process.stdin.on('data', chunk => {
    buf += chunk;
    let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i).trim();
      buf = buf.slice(i + 1);
      if (!line) continue;
      let msg;
      try { msg = JSON.parse(line); } catch { continue; }
      if (msg.id === undefined) continue; // notifications need no reply
      if (msg.method === 'initialize') {
        reply(msg.id, {
          protocolVersion: msg.params?.protocolVersion ?? '2025-06-18',
          capabilities: { tools: {} },
          serverInfo: { name: 'lite-computer', version: require('./package.json').version },
          instructions: why,
        });
      } else if (msg.method === 'tools/list') {
        reply(msg.id, { tools: [] });
      } else if (msg.method === 'ping') {
        reply(msg.id, {});
      } else {
        process.stdout.write(JSON.stringify({ jsonrpc: '2.0', id: msg.id, error: { code: -32601, message: why } }) + '\n');
      }
    }
  });
}
