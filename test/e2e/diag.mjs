// E2E: Diagnose (truegames-core/docs/diagnose.md). Info-Seite und ?diag=1, Band, Versand an /api/v1/diag,
// Schwärzung, Datei speichern, Übergabe an die TrueGames-App, Beenden. Aufruf: npm run e2e
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';

const { chromium } = createRequire(import.meta.url)('playwright');
const PORT = 8094;
const server = spawn(process.execPath, ['tools/serve.mjs'], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
const base = `http://localhost:${PORT}/`;
const attr = (rec, key) => rec.attributes.find((a) => a.key === key)?.value;

try {
  await new Promise((r) => setTimeout(r, 500));
  const browser = await chromium.launch();

  // 1) Browser: Schalter auf der Info-Seite, Band, Versand, Datei, Beenden
  const ctx = await browser.newContext({ viewport: { width: 360, height: 640 }, locale: 'de-DE', acceptDownloads: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  const posts = [];
  await page.route('**/api/v1/diag', async (route) => {
    posts.push(JSON.parse(route.request().postData()));
    await route.fulfill({ status: 200, contentType: 'application/json', body: '{"accepted":1,"rejected":0}' });
  });
  await page.goto(`${base}#/info`);
  await page.waitForSelector('#diag-toggle');
  assert.equal(await page.locator('#diag-band').count(), 0, 'Band vor dem Einschalten');
  assert.equal(await page.evaluate(() => localStorage.getItem('truegames.diag.v1')), null, 'kein Puffer vor dem Einschalten');
  await page.click('#diag-toggle');
  await page.waitForSelector('#diag-band');
  const run = (await page.textContent('#diag-band')).match(/· ([2-9A-HJKMNP-Z]{10})/)?.[1];
  assert.ok(run, 'Lauf-ID im Band');
  assert.equal(await page.getAttribute('#diag-toggle', 'aria-pressed'), 'true');
  await page.evaluate(() => { setTimeout(() => { throw new Error('Testfehler https://x.example/a?token=geheim'); }, 0); });
  await page.waitForTimeout(150);
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('truegames.diag.v1')));
  assert.equal(stored.run, run);
  const err = stored.records.find((r) => r.severityText === 'ERROR');
  assert.ok(err && !err.body.stringValue.includes('geheim'), `Fehler geschwärzt: ${JSON.stringify(err?.body)}`);
  // Versand an die eigene Origin, service.name = Spiel-ID
  await page.waitForFunction(() => true);
  assert.ok(posts.length > 0, 'Versand beim Einschalten');
  const res = Object.fromEntries(posts[0].resourceLogs[0].resource.attributes.map((a) => [a.key, a.value.stringValue]));
  assert.equal(res['service.name'], 'deswuerfelswege');
  assert.equal(res['truegames.run'], run);
  assert.ok(posts[0].resourceLogs[0].scopeLogs[0].logRecords.some((r) => attr(r, 'event.name')?.stringValue === 'diag.start'));
  // Streifzug mit Band, Neuladen, Datei speichern, Beenden
  await page.goto(`${base}#/`);
  await page.click('a:has-text("Täglicher Streifzug")'); await page.click('button:has-text("Los geht")');
  await page.waitForSelector('.map-screen');
  await page.reload(); await page.waitForSelector('#diag-band');
  assert.ok((await page.textContent('#diag-band')).includes(run), 'Lauf nach Neuladen');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.click('#diag-band button >> nth=0')]);
  assert.equal(dl.suggestedFilename(), `truegames-diag-deswuerfelswege-${run}.json`);
  await page.click('#diag-band button >> nth=1');
  await page.waitForTimeout(100);
  assert.equal(await page.locator('#diag-band').count(), 0, 'Band nach Beenden');
  assert.equal(await page.evaluate(() => localStorage.getItem('truegames.diag.v1')), null, 'Puffer nach Beenden gelöscht');
  assert.deepEqual(errors.filter((e) => !e.includes('Testfehler')), []);
  await ctx.close();

  // 2) TrueGames-App: ?diag=1 fragt nach, Einträge gehen an window.TrueGames
  const ctx2 = await browser.newContext({ locale: 'de-DE' });
  await ctx2.addInitScript(() => { window.__msgs = []; window.TrueGames = { apiVersion: 1, postMessage: (m) => window.__msgs.push(JSON.parse(m)) }; });
  const p2 = await ctx2.newPage();
  p2.on('dialog', (d) => d.accept());
  await p2.goto(`${base}?diag=1#/`);
  await p2.waitForSelector('#diag-band');
  assert.ok(!(await p2.evaluate(() => location.search)).includes('diag'), '?diag=1 entfernt');
  await p2.click('#diag-band button >> nth=0');
  const msgs = await p2.evaluate(() => window.__msgs);
  assert.ok(msgs.length > 0 && msgs.every((m) => m.type === 'diag'), 'Nachrichten an die App');
  assert.ok(msgs.flatMap((m) => m.records).some((r) => attr(r, 'event.name')?.stringValue === 'diag.start'));
  await ctx2.close();
  await browser.close();
  console.log('e2e diag ok');
} finally {
  server.kill();
}
