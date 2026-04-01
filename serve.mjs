#!/usr/bin/env node

import fs from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import process from 'node:process';

const root = new URL('.', import.meta.url);
const host = process.env.CODEX_REMOTE_WEB_HOST || '127.0.0.1';
const port = Number(process.env.CODEX_REMOTE_WEB_PORT || '9312');

const mimeTypes = new Map([
  ['.html', 'text/html; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'],
  ['.js', 'application/javascript; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'],
  ['.png', 'image/png'],
  ['.svg', 'image/svg+xml'],
]);

function safePath(urlPath) {
  const clean = urlPath === '/' ? '/index.html' : urlPath;
  const resolved = path.normalize(clean).replace(/^\.\.(?:\/|\\|$)+/, '');
  return new URL(`.${resolved}`, root);
}

const server = http.createServer(async (req, res) => {
  try {
    const requestUrl = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    if (
      req.method === 'GET' &&
      (requestUrl.pathname === '/health' || requestUrl.pathname === '/healthz')
    ) {
      res.writeHead(200, { 'content-type': 'application/json; charset=utf-8' });
      res.end(
        JSON.stringify(
          {
            status: 'ok',
            webClient: { host, port },
          },
          null,
          2
        )
      );
      return;
    }

    const fileUrl = safePath(requestUrl.pathname);
    const filePath = fileUrl.pathname;
    const contents = await fs.readFile(fileUrl);
    const contentType = mimeTypes.get(path.extname(filePath)) || 'application/octet-stream';
    res.writeHead(200, { 'content-type': contentType });
    res.end(contents);
  } catch (error) {
    const statusCode = error?.code === 'ENOENT' ? 404 : 500;
    res.writeHead(statusCode, { 'content-type': 'text/plain; charset=utf-8' });
    res.end(statusCode === 404 ? 'not found' : 'internal error');
  }
});

server.listen(port, host, () => {
  process.stderr.write(`web client listening on http://${host}:${port}\n`);
});
