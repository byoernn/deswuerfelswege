// Auslieferung: Der Browser fragt bei jedem Laden nach, der Fingerabdruck hängt am Inhalt der Datei.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { serveFile } from '../tools/worker-files.js';

const files = { '/index.html': ['<p>', 'text/html', 'aaa'], '/x.js': ['neu', 'text/javascript', 'bbb'] };
const get = (path, headers = {}, method = 'GET') => serveFile(new Request(`https://x.test${path}`, { headers, method }), files, "default-src 'self'");

test('Jede Datei: no-cache, Fingerabdruck und Sicherheits-Kopfzeilen', async () => {
  for (const [path, tag] of [['/', '"aaa"'], ['/index.html', '"aaa"'], ['/x.js?v=1', '"bbb"']]) {
    const res = get(path);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('cache-control'), 'no-cache');
    assert.equal(res.headers.get('etag'), tag);
    assert.equal(res.headers.get('content-security-policy'), "default-src 'self'");
  }
  assert.equal(await get('/x.js').text(), 'neu');
});

test('Unverändert 304, auch mit schwachem Kennzeichen; alte Fassung bekommt die neue', () => {
  for (const tag of ['"bbb"', 'W/"bbb"', '"alt", W/"bbb"']) assert.equal(get('/x.js', { 'if-none-match': tag }).status, 304, tag);
  for (const tag of ['"alt"', '"0.14.0"', '']) assert.equal(get('/x.js', { 'if-none-match': tag }).status, 200, tag);
});

test('Unbekannt 404, andere Methoden 405, HEAD ohne Inhalt', async () => {
  assert.equal(get('/fehlt').status, 404);
  assert.equal(get('/constructor').status, 404);
  assert.equal(get('/x.js', {}, 'POST').status, 405);
  assert.equal(await get('/x.js', {}, 'HEAD').text(), '');
});
