// End-to-End-Test für den Spielstand mit echtem Touch: Sicherung laden (kaputt, neuer, gültig, abgebrochen),
// Rückfallkopie, Speichern in der TrueGames-App, nicht fortsetzbarer Streifzug, Start mit „null“ im Speicher.
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';

const { chromium } = createRequire(import.meta.url)('playwright');
const PORT = 8096;
const server = spawn(process.execPath, ['tools/serve.mjs'], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
const base = `http://localhost:${PORT}/`;
const PROFILE = { best: { schenke: 700 }, hardest: { schenke: 1 }, runs: 7, won: 2, keepsakes: {}, seen: { enemies: { kakerlake: 1 }, faces: {}, relics: {} } };
const KIND = 'deswuerfelswege-backup';

try {
  await new Promise((r) => setTimeout(r, 500));
  const browser = await chromium.launch();

  /** Neue Seite mit eigenem Speicher. values: Schlüssel ohne Präfix, Werte als Rohtext. */
  async function open(values = {}, hash = '', init = null) {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true, locale: 'de-DE', serviceWorkers: 'block' });
    const page = await ctx.newPage();
    page.setDefaultTimeout(8000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    if (init) await page.addInitScript(init);
    await page.goto(`${base}icon.svg`);
    await page.evaluate((v) => { for (const [k, x] of Object.entries(v)) localStorage.setItem(`dww.v1.${k}`, x); }, values);
    await page.goto(base + hash);
    return { page, errors, ctx };
  }
  const get = (page, key) => page.evaluate((k) => JSON.parse(localStorage.getItem(`dww.v1.${k}`)), key);
  async function tap(page, selector) {
    const el = page.locator(selector).first();
    await el.scrollIntoViewIfNeeded();
    const b = await el.boundingBox();
    await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
  }
  async function load(page, content) {
    const chooser = page.waitForEvent('filechooser');
    await tap(page, '.info :text-is("Datei laden")');
    await (await chooser).setFiles({ name: 'stand.json', mimeType: 'application/json', buffer: Buffer.from(typeof content === 'string' ? content : JSON.stringify(content)) });
  }
  const cases = {
    async 'Start übersteht null und falsche Typen'() {
      for (const bad of ['null', '[]', '"x"', '{"best":null,"seen":{"enemies":null},"hardest":3}', '{kaputt']) {
        const { page, errors, ctx } = await open({ profile: bad, settings: bad, setout: bad, tips: bad, daily: bad, run: bad, lang: bad });
        await page.waitForSelector('.start h1');
        for (const r of ['karte', 'aufbruch', 'logbuch', 'tag', 'info']) {
          await page.goto(`${base}#/${r}`);
          await page.waitForFunction(() => document.querySelector('#app h1')?.textContent);
        }
        assert.deepEqual(errors, [], bad);
        await ctx.close();
      }
    },
    async 'Kaputte Sicherung ändert nichts'() {
      const { page } = await open({ profile: JSON.stringify(PROFILE) }, '#/info');
      await page.waitForSelector('.info');
      const before = await get(page, 'profile');
      const files = ['{kaputt', 'null', { kind: 'anderes', v: 1, data: {} }, { kind: KIND, v: 1, data: null }, { kind: KIND, v: 1, data: {} },
        { kind: KIND, v: 1, data: { profile: null } }, { kind: KIND, v: 1, data: { profile: { runs: 'viele' } } }];
      for (const f of files) {
        await load(page, f);
        await page.waitForFunction(() => /kein.* Spielstand/.test(document.getElementById('infomsg')?.textContent));
        assert.deepEqual(await get(page, 'profile'), before, JSON.stringify(f));
        await page.evaluate(() => { document.getElementById('infomsg').textContent = ''; });
      }
      await load(page, { kind: KIND, v: 2, data: {} });
      await page.waitForFunction(() => /neueren Version/.test(document.getElementById('infomsg')?.textContent));
      assert.deepEqual(await get(page, 'profile'), before);
    },
    async 'Gültige Sicherung fragt nach und legt eine Rückfallkopie an'() {
      const { page, errors } = await open({ profile: JSON.stringify(PROFILE), lang: '"de"' }, '#/info');
      await page.waitForSelector('.info');
      const file = { kind: KIND, v: 1, data: { profile: { ...PROFILE, runs: 3, won: 1 }, tips: { on: false, seen: [] } } };
      await load(page, file);
      await page.waitForSelector('.importask');
      assert.match(await page.textContent('.importask'), /Streifzüge: 7.*Streifzüge: 3/s);
      assert.equal((await get(page, 'profile')).runs, 7, 'vor der Antwort bleibt alles');
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 360);
      await tap(page, '.importask button:has-text("Abbrechen")');
      assert.equal(await page.locator('.importask').count(), 0);
      assert.equal((await get(page, 'profile')).runs, 7);
      await load(page, file);
      await page.waitForSelector('.importask');
      await tap(page, '.importask button:has-text("Ja, ersetzen")');
      await page.waitForSelector('.start');
      assert.match(await page.textContent('.start .best'), /Streifzüge: 3/);
      // Zurück zum alten Stand.
      await page.goto(`${base}#/info`);
      await tap(page, '.info button:has-text("Vorherigen Stand")');
      await page.waitForSelector('.importask');
      await tap(page, '.importask button:has-text("Ja, ersetzen")');
      await page.waitForSelector('.start');
      assert.match(await page.textContent('.start .best'), /Streifzüge: 7/);
      assert.deepEqual(errors, []);
    },
    async 'Sichern übergibt die Datei an die TrueGames-App'() {
      const { page } = await open({ profile: JSON.stringify(PROFILE) }, '#/info', () => {
        const on = [];
        window.TrueGames = {
          apiVersion: 2,
          addEventListener: (type, fn) => on.push(fn),
          postMessage: (m) => { window.sent = JSON.parse(m); on.forEach((fn) => fn({ data: JSON.stringify({ type: 'saveFileResult', id: window.sent.id, ok: true }) })); },
        };
      });
      await tap(page, '.info button:has-text("Als Datei sichern")');
      await page.waitForFunction(() => /gesichert/.test(document.getElementById('infomsg')?.textContent));
      const sent = await page.evaluate(() => window.sent);
      assert.equal(sent.type, 'saveFile');
      assert.equal(JSON.parse(sent.data).data.profile.runs, 7);
    },
    async 'Sichern lädt die Datei im Browser herunter'() {
      const { page } = await open({ profile: JSON.stringify(PROFILE) }, '#/info');
      const dl = page.waitForEvent('download');
      await tap(page, '.info button:has-text("Als Datei sichern")');
      assert.match((await dl).suggestedFilename(), /^deswuerfelswege-\d{4}-\d{2}-\d{2}\.json$/);
    },
    async 'Nicht fortsetzbarer Streifzug wird erklärt'() {
      const run = { v: 1, core: 1, plugin: { id: 'deswuerfelswege', version: '0.1.0' }, options: { story: 'kleiner-wurf' }, seats: [{ kind: 'here', name: 'Pip' }], seed: 1, history: [{ seat: 0, move: { k: 'gibtsnicht' } }], seq: 1 };
      const { page, errors } = await open({ profile: JSON.stringify(PROFILE), run: JSON.stringify(run) }, '#/zug/weg');
      await page.waitForSelector('.lostrun');
      assert.match(await page.textContent('.lostrun'), /nicht fortsetzen/);
      assert.equal(await page.locator('.menu button:has-text("Weiter")').count(), 0);
      assert.deepEqual(await get(page, 'run'), run, 'erst nach der Bestätigung gelöscht');
      await tap(page, '.lostrun button');
      assert.equal(await page.locator('.lostrun').count(), 0);
      assert.equal(await get(page, 'run'), null);
      assert.equal((await get(page, 'profile')).runs, 7);
      assert.deepEqual(errors, []);
    },
  };
  const results = await Promise.allSettled(Object.values(cases).map((fn) => fn()));
  let failed = 0;
  results.forEach((r, i) => {
    if (r.status === 'rejected') { failed += 1; console.error(`Fehler: ${Object.keys(cases)[i]}\n${String(r.reason?.stack || r.reason).slice(0, 900)}`); }
  });
  await browser.close();
  if (failed) process.exitCode = 1;
  else console.log('e2e backup ok');
} finally {
  server.kill();
}
