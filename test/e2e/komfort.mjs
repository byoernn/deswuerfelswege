// Komfort mit echtem Touch: langes Drücken erklärt Kniff, Feld und Gegner, Erfolge stehen im Logbuch und am Ende.
// Aufruf: npm run e2e
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { LocalRoom } from '../../node_modules/truegames-core/src/client/local-room.js';
import plugin from '../../src/plugin/index.js';
import { RULES } from '../../src/rules/rules.js';

const { chromium } = createRequire(import.meta.url)('playwright');
const PORT = 8101;
const base = `http://localhost:${PORT}/`;
const seat = [{ kind: 'here', name: 'Pip' }];
const copy = (x) => JSON.parse(JSON.stringify(x));

/** Kampf gegen Mauz und der letzte Zug vor einem Sieg. */
let BOSS;
let WON;
for (let seed = 1; seed < 80 && !(BOSS && WON); seed++) {
  const room = LocalRoom.create(plugin, { options: { chapter: 'schenke', rules: RULES }, seats: seat, seed }, {});
  let snap;
  let boss;
  while (!room.result) {
    snap = copy(room.snapshot());
    const f = room.state.fight;
    if (f?.enemies[0]?.id === 'mauz' && f.dice.every((d) => d.at === null) && f.pouch < 7) boss = snap;
    room.move(0, plugin.ai.choose(room.state, 0, 2));
  }
  BOSS ||= boss;
  if (room.state.phase === 'won') WON ||= snap;
}

const server = spawn(process.execPath, ['tools/serve.mjs'], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
try {
  await new Promise((r) => setTimeout(r, 500));
  const browser = await chromium.launch();
  const errors = [];
  async function open(data, hash, viewport = { width: 390, height: 844 }) {
    const ctx = await browser.newContext({ viewport, hasTouch: true, isMobile: true, locale: 'de-DE', serviceWorkers: 'block' });
    const page = await ctx.newPage();
    page.setDefaultTimeout(9000);
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto(`${base}icon.svg`);
    await page.evaluate((d) => { for (const [k, v] of Object.entries(d)) localStorage.setItem(`dww.v1.${k}`, JSON.stringify(v)); }, { tips: { on: false, seen: [] }, ...data });
    await page.goto(base + hash);
    page.cdp = await ctx.newCDPSession(page);
    return page;
  }
  const touch = (page, type, p) => page.cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [p] : [] });
  async function hold(page, sel, ms = 700, dx = 0) {
    const b = await page.locator(sel).first().boundingBox();
    const p = { x: b.x + b.width / 2, y: b.y + b.height / 2 };
    await touch(page, 'touchStart', p);
    if (dx) await touch(page, 'touchMove', { x: p.x + dx, y: p.y });
    await page.waitForTimeout(ms);
    await touch(page, 'touchEnd');
    await page.waitForTimeout(150);
  }
  const state = (page) => page.evaluate(() => localStorage['dww.v1.run']);

  const cases = {
    'Langes Drücken öffnet die Karte, das Loslassen löst nichts aus': async () => {
      for (const viewport of [{ width: 390, height: 844 }, { width: 360, height: 640 }, { width: 844, height: 390 }]) {
        const page = await open({ run: BOSS }, '#/zug/weg', viewport);
        await page.waitForSelector('.fight');
        const before = await state(page);
        const want = { '.trick': /Kostet \d+ Krümel/, '.f-atk': /1 Schaden/, '.f-def': /1 Deckung/, '.f-trick': /höchstens 20/, '.f-mov': /ab 5 Augen/, '.f-mov.here': /ab 5 Augen/, '.enemy': /Als Nächstes.*Muster.*→/s, '.intent': /Als Nächstes/ };
        for (const [sel, text] of Object.entries(want)) {
          await hold(page, sel);
          assert.match(await page.locator('.card.info').innerText(), text, sel);
          const box = await page.locator('.card.info').boundingBox();
          assert.ok(box.x >= 0 && box.y >= 0 && box.y + box.height <= viewport.height + 1, `${sel} im Bild: ${JSON.stringify(box)}`);
          await page.locator('.card.info .btn').tap();
          await page.waitForSelector('.card.info', { state: 'detached' });
        }
        assert.equal(await state(page), before);
        await page.context().close();
      }
    },
    'Kurzer Tipp und Wischen öffnen keine Karte, Zurück schließt sie': async () => {
      const page = await open({ run: BOSS }, '#/zug/weg');
      await page.waitForSelector('.fight');
      await page.locator('.trick').first().tap();
      assert.match(await page.locator('#msg').innerText(), /Lange drücken/);
      await hold(page, '.trick', 700, 30);
      assert.equal(await page.locator('.card.info').count(), 0);
      await hold(page, '.trick');
      await page.goBack();
      await page.waitForSelector('.card.info', { state: 'detached' });
      assert.equal(await page.locator('.fight').count(), 1);
      // Tastatur
      await page.locator('.trick').first().focus();
      await page.keyboard.press('i');
      await page.waitForSelector('.card.info');
      await page.keyboard.press('Escape');
      await page.waitForSelector('.card.info', { state: 'detached' });
      // Danach wirkt ein Tipp wieder normal.
      await page.locator('.die').first().tap();
      assert.equal(await page.locator('.die.sel').count(), 1);
    },
    'Erfolge: am Ende die neuen, im Logbuch alle mit Datum und Zwischenstand': async () => {
      // Profil einer früheren Version, ohne das Feld für neue Erfolge
      const page = await open({ run: WON, profile: { runs: 49, won: 3, dailyWon: 2, best: { schenke: 5 }, hardest: { schenke: 3 }, roleWins: { huscher: 1 }, keepsakes: {}, seen: { enemies: {}, faces: {}, relics: {} }, achieved: { schenke: '2026-12-20T10:00:00Z' } } }, '#/zug/weg');
      await page.waitForSelector('.fight');
      const s = JSON.parse(await state(page)).state;
      const left = s.fight.dice.findIndex((d) => d.at === null);
      assert.ok(left >= 0);
      const next = plugin.ai.choose(s, 0, 2);
      if (next.k === 'place') {
        await page.locator('.die').nth(next.d).tap();
        await page.locator(next.f === 'mov' ? `.f-mov[data-to="${next.to}"]` : `.f-${next.f}`).tap();
      } else if (next.k === 'end') await hold(page, '.end');
      else {
        await page.locator('.trick').nth(['nadelstich', 'brotkrume', 'ausfall'].indexOf(next.t)).tap();
        if (next.col != null) await page.locator('.enemy').first().tap();
      }
      await page.waitForSelector('.over-screen');
      const fresh = await page.locator('.fresh').innerText();
      assert.match(fresh, /Sieg als Nadelfechter/);
      assert.match(fresh, /50 Streifzüge/);
      assert.ok(!/Huscher|Stufe 3|Schenke geschafft/.test(fresh), `nur neue: ${fresh}`);
      await page.goto(`${base}#/logbuch`);
      const items = page.locator('.achievements li');
      await items.first().waitFor();
      assert.equal(await items.count(), 18);
      const all = await page.locator('.achievements').innerText();
      assert.match(all, /Erreicht am 20\.12\.2026/);
      assert.match(all, /2 von 7/);
      assert.match(all, /2 von 4/);
      assert.equal(await page.locator('.achievements .record').count(), await page.evaluate(() => JSON.parse(localStorage['dww.v1.profile']).fresh.length));
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    },
  };
  let bad = 0;
  await Promise.all(Object.entries(cases).map(async ([name, fn]) => {
    try { await fn(); } catch (e) { bad++; console.error(`FEHLER ${name}\n${e.stack}`); }
  }));
  await browser.close();
  assert.deepEqual(errors, []);
  if (bad) process.exitCode = 1;
  else console.log('e2e komfort ok');
} finally {
  server.kill();
}
