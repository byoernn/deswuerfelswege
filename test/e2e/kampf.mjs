// End-to-End-Test für den Ablauf im Kampf, mit echtem Touch: Bildschirm bleibt stehen, Bewegung läuft,
// Überspringen, Verlassen und Neuladen mitten im Ablauf, Ende gegen den Endwächter, reduzierte Bewegung.
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { LocalRoom } from '../../node_modules/truegames-core/src/client/local-room.js';
import plugin from '../../src/plugin/index.js';

const { chromium } = createRequire(import.meta.url)('playwright');
const PORT = 8099;
const base = `http://localhost:${PORT}/`;

/** Spielstand kurz vor einem gesuchten Zug des Bots. want(Stand, Zug, Ereignisse, Stand danach) */
function find(want, options = { chapter: 'schenke' }) {
  for (let seed = 1; seed < 80; seed++) {
    const room = LocalRoom.create(plugin, { options, seats: [{ kind: 'here', name: 'Pip' }], seed }, {});
    let events = [];
    room.on('moved', (e) => { events = e.events; });
    for (let i = 0; i < 900 && !room.result; i++) {
      const snap = JSON.parse(JSON.stringify(room.snapshot()));
      const state = room.state;
      const move = plugin.ai.choose(state, 0, 2);
      room.move(0, move);
      if (want(state, move, events, room.state)) return { snap, move, events, after: room.state };
    }
  }
  throw new Error('kein passender Stand');
}
const has = (events, e) => events.some((x) => x.e === e);
const TURN = find((s, m, ev, n) => m.k === 'end' && s.fight.enemies.length >= 2 && n.phase === 'fight' && ev.some((e) => e.e === 'hurt' && e.uid != null && e.n > e.blocked) && s.fight.dice.every((d) => d.at !== null));
const FLEE = find((s, m, ev, n) => m.k === 'place' && m.f === 'atk' && has(ev, 'flee') && n.phase === 'fight');
const BOSS = find((s, m, ev) => m.k === 'place' && ev.some((e) => e.e === 'flee' && e.id === 'mauz'));

const server = spawn(process.execPath, ['tools/serve.mjs'], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
try {
  await new Promise((r) => setTimeout(r, 500));
  const browser = await chromium.launch();
  async function open({ snap }, { settings = {}, ...ctxOpts } = {}) {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true, locale: 'de-DE', serviceWorkers: 'block', ...ctxOpts });
    const page = await ctx.newPage();
    page.setDefaultTimeout(8000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.addInitScript(() => { window.buzz = []; navigator.vibrate = (p) => window.buzz.push(p); });
    await page.goto(`${base}icon.svg`);
    await page.evaluate(([s, set]) => {
      localStorage.setItem('dww.v1.run', JSON.stringify(s));
      localStorage.setItem('dww.v1.tips', '{"on":false,"seen":[]}');
      localStorage.setItem('dww.v1.settings', JSON.stringify(set));
    }, [snap, settings]);
    await page.goto(base);
    await tap(page, 'button:has-text("Weiter")');
    await page.waitForSelector('.fight');
    return { page, errors };
  }
  async function tap(page, sel) {
    const b = await page.locator(sel).first().boundingBox();
    await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2);
  }
  const place = async (page, m) => { await tap(page, `.die[data-die="${m.d}"]`); await tap(page, `.field.f-${m.f}`); };
  const life = (page) => page.textContent('.stat.life b');
  const acting = (page) => page.waitForSelector('.fight.acting');
  const calm = (page) => page.waitForFunction(() => !document.querySelector('.fight.acting'));
  const turnText = new RegExp(`Zug ${TURN.after.fight.turn}`);

  const cases = {
    async 'Gegnerzug: Bildschirm bleibt, Figuren bewegen sich, Balken gleitet'() {
      const { page, errors } = await open(TURN);
      await page.evaluate(() => {
        window.keep = ['.fight', '.arena', '.foe .enemy-art', '.pip', '.stat.life .fill', '.end'].map((s) => [s, document.querySelector(s)]);
        window.moved = new Set();
        // Übergang selbst statt gezählter Bilder: unter Last zeichnet der Browser zu wenige
        // Leben genau beim Beginn des Ablaufs, in der Seite gemerkt: von aussen gelesen käme es unter Last zu spät
        new MutationObserver((_, o) => { if (document.querySelector('.fight.acting')) { window.atStart = document.querySelector('.stat.life').textContent; o.disconnect(); } }).observe(document.body, { subtree: true, childList: true, attributes: true });
        window.glides = 0;
        document.querySelector('.stat.life .fill').addEventListener('transitionrun', (e) => { if (e.propertyName === 'width') window.glides++; });
        const look = () => {
          for (const a of document.getAnimations()) {
            const el = a.effect?.target;
            if (a instanceof CSSAnimation || a instanceof CSSTransition || !el) continue;
            window.moved.add(el.closest('.enemy') ? 'gegner' : el.closest('.pipslot') ? 'pip' : el.closest('.die') ? 'wuerfel' : 'anderes');
          }
          requestAnimationFrame(look);
        };
        look();
      });
      const before = await life(page);
      await tap(page, '.end');
      await acting(page);
      assert.ok((await page.evaluate(() => window.atStart)).includes(before), 'Schaden erst mit dem Treffer');
      await calm(page);
      assert.match(await page.textContent('.stat.where'), turnText);
      assert.equal(await life(page), `${TURN.after.hp}/${TURN.after.maxHp}`);
      await page.waitForTimeout(400);
      const r = await page.evaluate(() => ({ moved: [...window.moved], glides: window.glides, lost: window.keep.filter(([s, el]) => document.querySelector(s) !== el).map(([s]) => s), buzz: window.buzz }));
      assert.deepEqual(r.lost, [], 'Elemente bleiben dieselben');
      for (const who of ['gegner', 'pip', 'wuerfel']) assert.ok(r.moved.includes(who), `${who} bewegt sich`);
      assert.ok(r.glides > 0, 'Balken gleitet');
      assert.ok(r.buzz.includes(40), 'Vibration beim Treffer');
      assert.equal(await page.locator('.fx > *').count(), await page.locator('.fx > .float').count(), 'nichts bleibt liegen');
      assert.deepEqual(errors, []);
    },
    async 'Tipp überspringt und löst sonst nichts aus'() {
      const { page } = await open(TURN);
      await tap(page, '.end');
      await acting(page);
      await tap(page, '.iconbtn');
      assert.equal(await page.locator('.fight.acting').count(), 0, 'sofort der neue Stand');
      assert.match(await page.textContent('.stat.where'), turnText);
      assert.equal(await page.locator('.overlay').count(), 0, 'kein Menü');
      await tap(page, '.iconbtn');
      await page.waitForSelector('.overlay');
    },
    async 'Verlassen und Neuladen mitten im Ablauf verlieren nichts'() {
      const { page, errors } = await open(TURN);
      await tap(page, '.end');
      await acting(page);
      await page.goBack();
      await page.waitForSelector('.start');
      await page.waitForTimeout(2500);
      assert.equal(await page.locator('.start').count(), 1, 'der Ablauf holt den Kampf nicht zurück');
      await tap(page, 'button:has-text("Weiter")');
      await page.waitForSelector('.fight');
      assert.match(await page.textContent('.stat.where'), turnText);
      const second = await open(TURN);
      await tap(second.page, '.end');
      await acting(second.page);
      await second.page.reload();
      await second.page.waitForSelector('.fight');
      assert.match(await second.page.textContent('.stat.where'), turnText);
      assert.deepEqual([...errors, ...second.errors], []);
    },
    async 'Besiegter Gegner flieht, Eingaben bleiben frei'() {
      const { page, errors } = await open(FLEE);
      const uid = FLEE.events.find((e) => e.e === 'flee').uid;
      const from = await page.locator(`.foe[data-uid="${uid}"]`).boundingBox();
      await place(page, FLEE.move);
      const ghost = page.locator(`.fx .foe[data-uid="${uid}"]`);
      assert.equal(await ghost.count(), 1);
      assert.equal(await page.locator('.fight.acting').count(), 0);
      const at = await page.evaluate((id) => { const g = document.querySelector(`.fx .foe[data-uid="${id}"]`); return g.offsetLeft + document.querySelector('.arena').getBoundingClientRect().left; }, uid);
      assert.ok(Math.abs(at - from.x) < 3, `Flucht beginnt am Platz des Gegners (${at} statt ${from.x})`);
      await page.waitForFunction((id) => { const g = document.querySelector(`.fx .foe[data-uid="${id}"]`); if (!g) return false; const b = g.getBoundingClientRect(); return b.right < 0 || b.left > innerWidth - 20; }, uid);
      await page.waitForFunction(() => !document.querySelector('.fx .foe'));
      assert.deepEqual(errors, []);
    },
    async 'Endwächter: erst der Abgang, dann der nächste Bildschirm'() {
      const { page, errors } = await open(BOSS);
      await place(page, BOSS.move);
      await acting(page);
      const start = Date.now();
      assert.match(await page.locator('.float.big').textContent(), /flieht/);
      await page.waitForFunction(() => !document.querySelector('.fight'));
      assert.ok(Date.now() - start > 700, 'der Abgang ist zu sehen');
      assert.deepEqual(errors, []);
    },
    async 'Reduzierte Bewegung: Zahlen ja, Bewegung nein'() {
      const { page, errors } = await open(TURN, { reducedMotion: 'reduce' });
      await tap(page, '.end');
      await acting(page);
      await page.waitForSelector('.float');
      assert.equal(await page.evaluate(() => document.getAnimations().length), 0);
      await calm(page);
      assert.match(await page.textContent('.stat.where'), turnText);
      assert.deepEqual(errors, []);
    },
    async 'Schnelle Kämpfe und Tastatur; Fokus bleibt'() {
      const { page, errors } = await open(TURN, { settings: { fast: true } });
      await page.focus('.end');
      await page.keyboard.press('Enter');
      await acting(page);
      await calm(page);
      assert.match(await page.textContent('.stat.where'), turnText);
      assert.ok(await page.evaluate(() => document.activeElement?.classList.contains('end')), 'Fokus bleibt auf dem Knopf');
      await page.keyboard.press('1');
      assert.equal(await page.locator('.die.sel').count(), 1);
      assert.deepEqual(errors, []);
    },
  };
  let failed = 0;
  // Höchstens 3 Fälle zugleich, damit die Zeiten stimmen.
  const todo = Object.entries(cases);
  await Promise.all([0, 1, 2].map(async () => {
    for (let c = todo.shift(); c; c = todo.shift()) {
      try { await c[1](); } catch (e) { failed += 1; console.error(`Fehler: ${c[0]}\n${String(e?.stack || e).slice(0, 900)}`); }
    }
  }));
  await browser.close();
  if (failed) process.exitCode = 1;
  else console.log('e2e kampf ok');
} finally {
  server.kill();
}
