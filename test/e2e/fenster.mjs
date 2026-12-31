// Zwei Fenster, ein Spielstand: Ein altes Fenster überschreibt den neueren Streifzug nicht, sondern übernimmt ihn.
// Aufruf: npm run e2e
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { LocalRoom } from '../../node_modules/truegames-core/src/client/local-room.js';
import plugin from '../../src/plugin/index.js';
import { RULES } from '../../src/rules/rules.js';
const { chromium } = createRequire(import.meta.url)('playwright');

const PORT = 8103;
const base = `http://localhost:${PORT}/`;
/** Stand nach mindestens n Zügen in der gewünschten Phase, dazu der letzte Stand vor dem Ende. */
function after(n, phase, seed = 3) {
  const room = LocalRoom.create(plugin, { options: { chapter: 'schenke', rules: RULES }, seats: [{ kind: 'here', name: 'Pip' }], seed }, {});
  for (let i = 0; !room.result; i++) { if (i >= n && room.state.phase === phase) return JSON.stringify(room.snapshot()); room.move(0, plugin.ai.choose(room.state, 0, 2)); }
  throw new Error('kein Stand');
}
const early = after(0, 'map'), fight = after(1, 'fight'), far = after(12, 'map');

const server = spawn(process.execPath, ['tools/serve.mjs'], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
let failed = false;
try {
  await new Promise((r) => setTimeout(r, 500));
  const browser = await chromium.launch(), errors = [];
  // Playwright hält jedes Fenster für vorn. Darum stellen wir Vorder- und Hintergrund selbst.
  const front = async (p, on) => { await p.evaluate((v) => { Object.defineProperty(document, 'hidden', { value: !v, configurable: true }); document.hasFocus = () => v; document.dispatchEvent(new Event('visibilitychange')); if (v) dispatchEvent(new Event('focus')); }, on); await p.waitForTimeout(150); };
  const NOTE = /anderes Fenster hat weitergespielt|Another window has played on/;
  const PROFILE = JSON.stringify({ best: { schenke: 700 }, hardest: { schenke: 1 }, runs: 7, won: 2, keepsakes: {}, seen: { enemies: { kakerlake: 1 }, faces: {}, relics: {} } });
  async function pair(start, { width = 360, height = 640, locale = 'de-DE' } = {}) {
    const ctx = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true, locale, serviceWorkers: 'block' });
    const a = await ctx.newPage(), b = await ctx.newPage();
    for (const p of [a, b]) { p.setDefaultTimeout(8000); p.on('pageerror', (e) => errors.push(String(e))); await p.goto(`${base}icon.svg`); }
    await b.evaluate((p) => { localStorage.setItem('dww.v1.profile', p); localStorage.setItem('dww.v1.tips', '{"on":false,"seen":[]}'); }, PROFILE);
    const raw = () => b.evaluate(() => localStorage.getItem('dww.v1.run')), put = (s) => b.evaluate((x) => (x === null ? localStorage.removeItem('dww.v1.run') : localStorage.setItem('dww.v1.run', x)), s);
    await put(start); await a.goto(`${base}#/zug/weg`); await a.waitForSelector('.start, #msg'); await a.waitForTimeout(200);
    return { ctx, a, b, raw, put, count: async () => JSON.parse(await raw())?.history?.length, note: () => a.locator('#msg').innerText().catch(() => '') };
  }
  const blind = (p) => p.evaluate(() => { document.hasFocus = () => false; });
  const step = async (p) => { await p.locator('.map button:not([disabled]), button.node:not([disabled])').first().click(); await p.waitForTimeout(300); };
  const base0 = JSON.parse(far).history.length;
  const cases = {
    'Zurückkehren übernimmt den neueren Stand und sagt es': async () => {
      const w = await pair(early); await front(w.a, false); await w.put(far); await front(w.a, true);
      assert.match(await w.note(), NOTE); assert.equal(await w.raw(), far); await step(w.a); assert.equal(await w.count(), base0 + 1); await w.ctx.close();
    },
    'Aus dem Kampf heraus auch': async () => {
      const w = await pair(fight); await front(w.a, false); await w.put(far); await front(w.a, true); assert.match(await w.note(), NOTE); assert.equal(await w.a.evaluate(() => location.hash), '#/zug/weg'); await w.ctx.close();
      const v = await pair(early); await front(v.a, false); await v.put(fight); await front(v.a, true); assert.match(await v.note(), NOTE); assert.equal(await v.a.evaluate(() => location.hash), '#/zug/kampf'); await v.ctx.close();
    },
    'Zug auf dem alten Stand gilt nicht': async () => {
      const w = await pair(early); await blind(w.a); await w.put(far); await w.a.waitForTimeout(150); await step(w.a); assert.equal(await w.raw(), far); assert.match(await w.note(), NOTE); await w.ctx.close();
    },
    'Lager führt zum neueren Stand': async () => {
      const w = await pair(early); await w.a.evaluate(() => { location.hash = '#/'; }); await w.a.waitForSelector('.start'); await blind(w.a); await w.put(far); await w.a.waitForTimeout(150); await w.a.click('.menu.first .btn.primary'); await w.a.waitForTimeout(200); await step(w.a); assert.equal(await w.count(), base0 + 1); await w.ctx.close();
    },
    'Losziehen ersetzt keinen Streifzug des anderen Fensters': async () => {
      for (const [hash, button] of [['#/', '.play'], ['#/aufbruch', '.setout > .btn.primary'], ['#/tag', '.btn.primary']]) {
        const w = await pair(null); await w.a.evaluate((x) => { location.hash = x; }, hash); await w.a.waitForSelector(button); await w.a.waitForTimeout(150); await blind(w.a); await w.put(far); await w.a.waitForTimeout(150); await w.a.locator(button).first().click(); await w.a.waitForTimeout(300);
        assert.equal(await w.raw(), far, hash); assert.match(await w.note(), NOTE, hash); await w.ctx.close();
      }
    },
    'Gelöscht: Der laufende Streifzug geht weiter': async () => {
      const w = await pair(early); await w.put(null); await w.a.waitForTimeout(150); await step(w.a); assert.equal(await w.count(), JSON.parse(early).history.length + 1); await w.ctx.close();
    },
    'Meldung passt in kleine Fenster': async () => {
      for (const [width, height, locale] of [[320, 568, 'de-DE'], [640, 360, 'en-GB'], [390, 844, 'en-GB']]) for (const s of [far, fight]) { const w = await pair(early, { width, height, locale }); await front(w.a, false); await w.put(s); await front(w.a, true); assert.match(await w.note(), NOTE); if (process.env.SHOTS) await w.a.screenshot({ path: `${process.env.SHOTS}/dww-fenster-${width}-${s === far ? 'weg' : 'kampf'}.png` }); const r = await w.a.locator('#msg').evaluate((e) => [e.scrollHeight - e.clientHeight, e.scrollWidth - e.clientWidth]); assert.ok(r[0] <= 4 && r[1] <= 1, JSON.stringify([width, r])); await w.ctx.close(); }
    },
  };
  for (const [name, run] of Object.entries(cases)) { try { await run(); console.log('ok', name); } catch (e) { failed = true; console.log('FEHLER', name, e.message.split('\n').slice(0, 3).join(' ')); } }
  if (errors.length) { failed = true; console.log('FEHLER Skriptfehler', errors); }
  await browser.close();
} finally {
  server.kill();
}
process.exit(failed ? 1 : 0);
