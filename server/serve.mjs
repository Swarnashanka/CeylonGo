#!/usr/bin/env node
/**
 * CeylonGo demo / production web server.
 *
 * One origin, one port: it serves the built React app from frontend/dist and
 * proxies /api (and /actuator) to the Spring Boot API. Because everything is
 * same-origin there is no CORS to configure and the HttpOnly refresh cookie
 * works exactly as it will in deployment.
 *
 *   node server/serve.mjs                 # http://localhost:3000
 *   PORT=4000 node server/serve.mjs       # custom port
 *   API_TARGET=http://127.0.0.1:8080 ...  # point somewhere else
 *
 * Zero dependencies: only node:http, node:fs and the built-in fetch.
 */
import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const DIST = path.resolve(here, '..', 'frontend', 'dist');
const API_TARGET = (process.env.API_TARGET ?? 'http://localhost:8080').replace(/\/$/, '');
const HOST = process.env.HOST ?? '0.0.0.0';
const PORT = Number(process.env.PORT ?? 3000);
const PROXY_PREFIXES = ['/api', '/actuator'];

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.map': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
};

/** Hop-by-hop headers never forwarded to the API. */
const REQUEST_SKIP = new Set([
  'host',
  'connection',
  'keep-alive',
  'content-length',
  'transfer-encoding',
  'upgrade',
  'accept-encoding',
  'trailer',
  // The proxy forwards the body itself, so the client's 100-continue
  // negotiation must not be replayed upstream.
  'expect',
  'te',
]);

const RESPONSE_SKIP = new Set([
  'connection',
  'keep-alive',
  'transfer-encoding',
  'upgrade',
  'content-encoding',
  'trailer',
]);

// ------------------------------------------------------------------ helpers

function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > 2 * 1024 * 1024) {
        reject(Object.assign(new Error('Payload too large'), { status: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

/** First value of a header that Node may give us as a string or a list. */
function firstHeader(value) {
  if (value === undefined || value === null || value === '') return null;
  return Array.isArray(value) ? (value[0] ?? null) : value;
}

function sendJson(res, status, payload) {
  const body = Buffer.from(JSON.stringify(payload));
  res.writeHead(status, {
    'content-type': 'application/json; charset=utf-8',
    'content-length': body.length,
    'cache-control': 'no-store',
  });
  res.end(body);
}

// ------------------------------------------------------------------- proxy

async function proxy(req, res, url) {
  const headers = {};
  for (const [name, value] of Object.entries(req.headers)) {
    if (REQUEST_SKIP.has(name) || value === undefined) continue;
    headers[name] = Array.isArray(value) ? value.join(', ') : value;
  }
  // Identity encoding keeps the passthrough byte-exact and header-safe.
  headers['accept-encoding'] = 'identity';
  headers['host'] = new URL(API_TARGET).host;

  // The browser sends `Origin: http://localhost:3000` while we connect to the
  // API on :8080, so Spring reads every POST as a cross-origin request, fails
  // to find the origin in CORS_ALLOWED_ORIGINS and answers 403
  // "Invalid CORS request" - which is why sign-in never worked behind this
  // server. Declaring the visitor's real origin lets Spring see the request as
  // same-origin, and makes absolute URLs (payment links, QR payloads) resolve
  // to the host the visitor actually opened instead of localhost:8080.
  const visitorHost = firstHeader(req.headers['x-forwarded-host']) ?? firstHeader(req.headers.host);
  const visitorProto =
    firstHeader(req.headers['x-forwarded-proto']) ?? (req.socket.encrypted ? 'https' : 'http');
  if (visitorHost) {
    headers['x-forwarded-host'] = visitorHost;
    headers['x-forwarded-proto'] = visitorProto;
  }

  let body;
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    body = await readBody(req);
  }

  let upstream;
  try {
    upstream = await fetch(new URL(url.pathname + url.search, API_TARGET), {
      method: req.method,
      headers,
      body,
      redirect: 'manual',
    });
  } catch (error) {
    console.error(
      `[ceylongo] proxy ${req.method} ${url.pathname} -> ${API_TARGET} failed:`,
      error?.cause?.code ?? error?.code ?? error?.message,
      error?.cause?.message ?? '',
    );
    return sendJson(res, 502, {
      status: 502,
      error: 'Bad Gateway',
      message: 'The CeylonGo API is not reachable. Start it with: cd backend && mvn spring-boot:run',
      path: url.pathname,
    });
  }

  const buffer = Buffer.from(await upstream.arrayBuffer());
  const outHeaders = { 'content-length': String(buffer.length) };
  upstream.headers.forEach((value, name) => {
    if (!RESPONSE_SKIP.has(name)) outHeaders[name] = value;
  });

  res.writeHead(upstream.status, outHeaders);
  res.end(req.method === 'HEAD' ? undefined : buffer);
}

// ------------------------------------------------------------------ static

async function serveStatic(req, res, url) {
  const requested = path.normalize(path.join(DIST, decodeURIComponent(url.pathname)));
  if (requested !== DIST && !requested.startsWith(DIST + path.sep)) {
    return sendJson(res, 403, { status: 403, error: 'Forbidden' });
  }

  let file = requested;
  let info = await statOrNull(file);
  if (info?.isDirectory()) {
    file = path.join(file, 'index.html');
    info = await statOrNull(file);
  }

  // Unknown route -> single page app fallback (any non-file GET/HEAD path).
  if (!info?.isFile()) {
    const isAssetRequest = path.extname(url.pathname) !== '';
    if (isAssetRequest) {
      return sendJson(res, 404, { status: 404, error: 'Not Found', path: url.pathname });
    }
    file = path.join(DIST, 'index.html');
    info = await statOrNull(file);
    if (!info?.isFile()) {
      return sendJson(res, 503, {
        status: 503,
        error: 'Frontend not built',
        message: 'Run: cd frontend && npm run build',
      });
    }
  }

  const ext = path.extname(file).toLowerCase();
  const immutable = file.includes(`${path.sep}assets${path.sep}`);
  const headers = {
    'content-type': MIME[ext] ?? 'application/octet-stream',
    'content-length': String(info.size),
    // Hashed bundle files are safe to cache forever; HTML always revalidates.
    'cache-control': immutable
      ? 'public, max-age=31536000, immutable'
      : 'no-cache',
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'strict-origin-when-cross-origin',
  };

  res.writeHead(200, headers);
  if (req.method === 'HEAD') return res.end();

  const stream = createReadStream(file);
  stream.on('error', () => {
    if (!res.headersSent) res.writeHead(500);
    res.end();
  });
  stream.pipe(res);
}

function statOrNull(target) {
  return stat(target).catch(() => null);
}

// ----------------------------------------------------------------- routing

async function handler(req, res) {
  const url = new URL(req.url ?? '/', 'http://localhost');

  try {
    if (PROXY_PREFIXES.some((p) => url.pathname === p || url.pathname.startsWith(`${p}/`))) {
      return await proxy(req, res, url);
    }

    if (url.pathname === '/healthz') {
      let api = 'down';
      try {
        const probe = await fetch(`${API_TARGET}/actuator/health`, {
          signal: AbortSignal.timeout(3000),
        });
        api = probe.ok ? 'up' : `status ${probe.status}`;
      } catch {
        api = 'down';
      }
      return sendJson(res, api === 'up' ? 200 : 503, {
        status: api === 'up' ? 'UP' : 'DEGRADED',
        api,
        uptimeSeconds: Math.round(process.uptime()),
        serving: path.relative(process.cwd(), DIST) || DIST,
      });
    }

    if (req.method !== 'GET' && req.method !== 'HEAD') {
      return sendJson(res, 405, { status: 405, error: 'Method Not Allowed' });
    }

    return await serveStatic(req, res, url);
  } catch (error) {
    const status = Number(error?.status) || 500;
    if (status >= 500) console.error(`[ceylongo] ${req.method} ${url.pathname}`, error);
    return sendJson(res, status, {
      status,
      error: status >= 500 ? 'Internal Server Error' : 'Bad Request',
      message: status >= 500 ? 'Unexpected server error' : error.message,
    });
  }
}

// ----------------------------------------------------------------- startup

const server = createServer((req, res) => {
  void handler(req, res);
});

server.listen(PORT, HOST, () => {
  const addresses = Object.values(os.networkInterfaces())
    .flat()
    .filter((entry) => entry && entry.family === 'IPv4' && !entry.internal)
    .map((entry) => entry.address);

  console.log('');
  console.log('  CeylonGo demo server');
  console.log('  -------------------');
  console.log(`  Local    http://localhost:${PORT}`);
  for (const address of addresses) {
    console.log(`  Network  http://${address}:${PORT}`);
  }
  console.log(`  API      ${API_TARGET}`);
  console.log(`  Health   http://localhost:${PORT}/healthz`);
  console.log('');
  console.log(`  Serving ${DIST}`);
  console.log('  Ctrl+C to stop');
  console.log('');
});

for (const signal of ['SIGINT', 'SIGTERM']) {
  process.on(signal, () => {
    server.close(() => process.exit(0));
    setTimeout(() => process.exit(0), 2000).unref();
  });
}
