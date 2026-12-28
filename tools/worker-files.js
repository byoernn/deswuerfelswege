// Antwort des Workers auf eine Datei. tools/build.mjs bindet dieses Modul in dist-worker/worker.js ein.
// `no-cache`: Der Browser darf eine Datei behalten, fragt aber bei jedem Laden nach, ob sie noch aktuell ist.
// Kurz nach einem Deploy kann Cloudflare alte und neue Dateien mischen. Mit einer Haltezeit bliebe die Mischung im Browser.

/** Trifft If-None-Match den Fingerabdruck? Cloudflare macht beim Packen aus "x" ein schwaches W/"x". */
export const matches = (header, etag) => (header || '').split(',').some((x) => x.trim().replace(/^W\//, '') === etag);

/** files: { Pfad: [Inhalt, Typ, Fingerabdruck] } */
export function serveFile(req, files, csp) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return new Response(null, { status: 405 });
  const { pathname } = new URL(req.url);
  const path = pathname.endsWith('/') ? `${pathname}index.html` : pathname;
  if (!Object.hasOwn(files, path)) return new Response('not found', { status: 404, headers: { 'content-type': 'text/plain' } });
  const [body, type, hash] = files[path];
  const etag = `"${hash}"`;
  const headers = {
    'content-type': type,
    etag,
    'cache-control': 'no-cache',
    'content-security-policy': csp,
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'no-referrer',
    'permissions-policy': 'camera=(), microphone=(), geolocation=()',
  };
  if (matches(req.headers.get('if-none-match'), etag)) return new Response(null, { status: 304, headers });
  return new Response(req.method === 'HEAD' ? null : body, { headers });
}
