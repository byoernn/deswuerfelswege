// Baut dist/ für das Hosting: dieselbe Ordnung wie der Entwicklungs-Server.
// public/ wird zur Wurzel, src/ liegt unter /src, der Kern unter /vendor/truegames-core.
// Kein Bündeln, kein Umschreiben: die Dateien bleiben, wie sie sind.
import { cp, rm, mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { listAssets, assetsInSw } from './assets.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const dist = join(root, 'dist');

const want = JSON.stringify(await listAssets());
if (JSON.stringify(await assetsInSw()) !== want) {
  console.error('Liste im Service Worker ist veraltet: zuerst npm run assets');
  process.exit(1);
}

await rm(dist, { recursive: true, force: true });
await mkdir(dist);
await cp(join(root, 'public'), dist, { recursive: true });
await cp(join(root, 'src'), join(dist, 'src'), { recursive: true });
for (const part of ['client', 'shared']) {
  await cp(join(root, 'node_modules/truegames-core/src', part), join(dist, 'vendor/truegames-core', part), { recursive: true });
}

// Kopfzeilen für Cloudflare (Datei _headers). Die CSP steht zusätzlich im HTML.
const csp = "default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; connect-src 'self'; worker-src 'self'; manifest-src 'self'; font-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'";
await writeFile(join(dist, '_headers'), `/*
  Content-Security-Policy: ${csp}
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  Permissions-Policy: camera=(), microphone=(), geolocation=(), interest-cohort=()
/sw.js
  Cache-Control: no-cache
/index.html
  Cache-Control: no-cache
`);
console.log('dist/ fertig');

// Worker mit eingebetteten Dateien (dist-worker/). Grund: Der Upload von „Assets“ braucht ein
// eigenes Upload-Token; der Proxy der Cloud-Umgebung ersetzt es. Ein Worker mit Daten-Modulen
// lädt nur mit dem API-Schlüssel hoch. Die Dateien sind zusammen unter 1 MB.
const { readdir, readFile } = await import('node:fs/promises');
const { relative, sep, extname } = await import('node:path');
const wdir = join(root, 'dist-worker');
await rm(wdir, { recursive: true, force: true });
await mkdir(join(wdir, 'files'), { recursive: true });
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain; charset=utf-8', '.png': 'image/png', '.webp': 'image/webp' };
async function walk(dir) {
  const out = [];
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) out.push(...(await walk(p)));
    else out.push(p);
  }
  return out;
}
const files = (await walk(dist)).filter((f) => !f.endsWith('_headers')).sort();
const imports = [];
const table = [];
for (const [i, f] of files.entries()) {
  await writeFile(join(wdir, 'files', `${i}.bin`), await readFile(f));
  imports.push(`import f${i} from './files/${i}.bin';`);
  table.push(`  ${JSON.stringify('/' + relative(dist, f).split(sep).join('/'))}: [f${i}, ${JSON.stringify(TYPES[extname(f)] || 'application/octet-stream')}],`);
}
const version = JSON.parse(await readFile(join(root, 'package.json'), 'utf8')).version;
await writeFile(join(wdir, 'worker.js'), `// Erzeugt von tools/build.mjs. Nicht von Hand ändern.
${imports.join('\n')}

const FILES = {
${table.join('\n')}
};
const CSP = ${JSON.stringify(csp)};
const ETAG = '"${version}"';
const FRESH = new Set(['/index.html', '/sw.js']);

const DIAG_LIMIT = 64 * 1024;
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });

// Hash der IP-Adresse für die Ratenbegrenzung im Collector, Salz geheim (TG_SALT) und täglich neu.
async function ipKey(req, env) {
  const ip = req.headers.get('CF-Connecting-IP') || 'local';
  const day = new Date().toISOString().slice(0, 10);
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(\`\${env.TG_SALT || 'truegames'}:\${day}:\${ip}\`));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('').slice(0, 32);
}

// POST /api/v1/diag (truegames-core/docs/diagnose.md 6.1): service.name ist immer die Spiel-ID,
// Weitergabe per Service Binding DIAG an truegames-diag. Ohne Binding: 404 diag_disabled.
async function diagRoute(req, env) {
  if (!env.DIAG) return json({ error: 'diag_disabled' }, 404);
  if (req.method !== 'POST') return json({ error: 'method' }, 405);
  const type = (req.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
  if (type !== 'application/json') return json({ error: 'unsupported' }, 415);
  if (Number(req.headers.get('content-length') || 0) > DIAG_LIMIT) return json({ error: 'too_large' }, 413);
  const text = await req.text();
  if (text.length > DIAG_LIMIT) return json({ error: 'too_large' }, 413);
  let payload;
  try { payload = JSON.parse(text); } catch { return json({ error: 'invalid' }, 400); }
  try {
    const r = await env.DIAG.ingest(payload, { service: 'deswuerfelswege', ipKey: await ipKey(req, env) });
    return json(r.body, r.status);
  } catch {
    return json({ error: 'server_error' }, 500);
  }
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname === '/api/v1/diag') return diagRoute(req, env);
    if (url.pathname.startsWith('/api/')) return json({ error: 'not_found' }, 404);
    if (req.method !== 'GET' && req.method !== 'HEAD') return new Response(null, { status: 405 });
    const path = url.pathname.endsWith('/') ? url.pathname + 'index.html' : url.pathname;
    const hit = FILES[path];
    if (!hit) return new Response('not found', { status: 404, headers: { 'content-type': 'text/plain' } });
    const headers = {
      'content-type': hit[1],
      etag: ETAG,
      'cache-control': FRESH.has(path) ? 'no-cache' : 'public, max-age=3600',
      'content-security-policy': CSP,
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'no-referrer',
      'permissions-policy': 'camera=(), microphone=(), geolocation=()',
    };
    if (req.headers.get('if-none-match') === ETAG) return new Response(null, { status: 304, headers });
    return new Response(req.method === 'HEAD' ? null : hit[0], { headers });
  },
};
`);
console.log(`dist-worker/ fertig: ${files.length} Dateien`);
