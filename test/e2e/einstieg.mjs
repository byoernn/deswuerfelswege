// Einstieg und Ende mit echtem Touch: ein Tipp bis zum ersten Kampf, Geschichte danach, Endbild beginnt oben.
// Aufruf: npm run e2e
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
import { LocalRoom } from '../../node_modules/truegames-core/src/client/local-room.js';
import plugin from '../../src/plugin/index.js';
import { RULES } from '../../src/rules/rules.js';

const { chromium } = createRequire(import.meta.url)('playwright');
const PORT = 8099;
const base = `http://localhost:${PORT}/`;

/** Stand vor dem letzten Zug. rules leer: Streifzug einer früheren Version. */
function before(phase, { rules, practice = false }) {
  for (let seed = 1; seed < 80; seed++) {
    const room = LocalRoom.create(plugin, { options: { chapter: 'schenke', rules, practice }, seats: [{ kind: 'here', name: 'Pip' }], seed }, {});
    let snap;
    let move;
    while (!room.result) {
      snap = JSON.parse(JSON.stringify(room.snapshot()));
      move = plugin.ai.choose(room.state, 0, phase === 'won' ? 2 : 1);
      room.move(0, move);
    }
    if (room.state.phase === phase && ['place', 'end', 'stick'].includes(move.k)) return { snap, move };
  }
  throw new Error(`kein Stand für ${phase}`);
}
const WON = before('won', { rules: RULES });
const PRACTICE = before('won', { rules: RULES, practice: true });
const OLD = before('won', {});
const LOST = before('lost', { rules: RULES });

const server = spawn(process.execPath, ['tools/serve.mjs'], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
try {
  await new Promise((r) => setTimeout(r, 500));
  const browser = await chromium.launch();
  const errors = [];
  async function open(opts = {}, data = {}) {
    const ctx = await browser.newContext({ viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true, locale: 'de-DE', serviceWorkers: 'block', ...opts });
    const page = await ctx.newPage();
    page.setDefaultTimeout(9000);
    page.on('pageerror', (e) => errors.push(String(e)));
    // Fester Startwert, damit der erste Kampf immer gleich läuft.
    await page.addInitScript(() => { crypto.getRandomValues = (a) => a.fill(7); Math.random = () => 0.4; });
    await page.goto(`${base}icon.svg`);
    await page.evaluate((d) => { for (const [k, v] of Object.entries(d)) localStorage.setItem(`dww.v1.${k}`, JSON.stringify(v)); }, data);
    await page.goto(base);
    await page.waitForSelector('.start');
    return page;
  }
  const FORMATS = [[390, 844], [360, 640], [844, 390]].map(([width, height]) => ({ viewport: { width, height } }));

  const cases = {
    'Neu: Der Hauptknopf ist ohne Scrollen da, ein Tipp führt in den Kampf': async () => {
      for (const f of FORMATS) {
        const page = await open(f);
        const b = await page.locator('.play').boundingBox();
        assert.ok(b.y >= 0 && b.y + b.height <= f.viewport.height, `Knopf im Bild: ${JSON.stringify([f, b])}`);
        await page.locator('.play').tap();
        await page.waitForSelector('.fight');
        assert.equal(await page.locator('.story').count(), 0);
        assert.ok(await page.locator('.field.f-atk').isEnabled(), 'Angriff ist frei');
        // Die Hinweise lassen Gegner, Schale und Angriff frei. „Verstanden“ ist nicht nötig.
        const free = async () => {
          const over = await page.evaluate(() => {
            const t = document.querySelector('.tip').getBoundingClientRect();
            return ['.foe', '.die', '.field.f-atk', '.field.f-def'].filter((s) => [...document.querySelectorAll(s)].some((e) => {
              const r = e.getBoundingClientRect();
              return r.left < t.right && t.left < r.right && r.top + 1 < t.bottom && t.top + 1 < r.bottom;
            }));
          });
          assert.deepEqual(over, [], `${await page.textContent('.tip b')} verdeckt ${over} bei ${f.viewport.width}×${f.viewport.height}`);
        };
        await page.waitForTimeout(300);
        await free();
        await page.locator('.die[data-die="0"]').tap();
        await page.locator('.field.f-atk').tap();
        await page.waitForFunction(() => document.querySelectorAll('.die.used').length === 1);
        assert.match(await page.textContent('.tip'), /Die Gegner/);
        assert.ok((await page.evaluate(() => JSON.parse(localStorage.getItem('dww.v1.tips')).seen)).includes('place'));
        await page.waitForTimeout(300);
        await free();
        await page.locator('.tip .btn.primary').tap();
        await page.waitForFunction(() => /Deckung/.test(document.querySelector('.tip b')?.textContent));
        await page.waitForTimeout(300);
        await free();
        await page.goBack();
        await page.waitForSelector('.start .btn.primary:has-text("Weiter")');
        await page.context().close();
      }
    },
    'Neu: Nach dem ersten Kampf kommt eine Geschichtskarte, danach der Weg': async () => {
      const page = await open({}, { tips: { on: false, seen: [] }, settings: { fast: true } });
      await page.locator('.play').tap();
      await page.waitForSelector('.fight');
      for (let i = 0; i < 80 && await page.locator('.fight').count(); i++) {
        const die = page.locator('.die:not(.used)').first();
        if (await die.count() && await page.locator('.field.f-atk').isEnabled()) {
          await die.tap().catch(() => {});
          await page.locator('.field.f-atk').tap().catch(() => {});
        } else await page.locator('.end').tap().catch(() => {});
        await page.waitForTimeout(120);
      }
      await page.waitForSelector('.reward-screen');
      await page.locator('button:has-text("Liegen")').tap();
      await page.waitForSelector('.story');
      assert.match(await page.textContent('.story'), /So fängt es an/);
      await page.locator('.story .btn.primary').tap();
      await page.waitForSelector('.node.can');
      assert.equal(await page.locator('.story').count(), 0);
    },
    'Bekannt: „Spielen“ nimmt die letzte Wahl und zeigt keine Karten mehr': async () => {
      const page = await open({}, {
        setout: { role: 'huscher', chapter: 'kanalisation', difficulty: 2, practice: true },
        profile: { runs: 1, best: { kanalisation: 900 }, seen: { enemies: { egel: 1 } } },
        tips: { on: false, seen: [] },
      });
      assert.match(await page.textContent('.play'), /Die Kanalisation · .*Huscher · Stufe 2/);
      await page.locator('.play').tap();
      await page.waitForSelector('.node.can');
      assert.equal(await page.locator('.story').count(), 0);
      const o = await page.evaluate(() => JSON.parse(localStorage.getItem('dww.v1.run')).options);
      assert.deepEqual([o.chapter, o.role, o.difficulty, o.practice, o.rules], ['kanalisation', 'huscher', 2, false, RULES]);
    },
    'Ende: Bild und Überschrift stehen oben, der Sieg zeigt das Andenken': async () => {
      await Promise.all([[WON, 'won'], [PRACTICE, 'won'], [OLD, 'won'], [LOST, 'lost']].flatMap(([o, phase]) => FORMATS.map(async (f) => {
        const page = await open(f, { run: o.snap, tips: { on: false, seen: [] }, settings: { fast: true } });
        const m = o.move;
        await page.locator('.start .btn.primary').tap();
        if (m.k === 'stick') {
          await page.locator('.setrow').nth(m.die).locator('.face').nth(m.face).tap();
          await page.locator('.row2 .btn.primary').tap();
        } else {
          await page.waitForSelector('.fight');
          if (m.k === 'place') {
            await page.locator(`.die[data-die="${m.d}"]`).tap();
            await page.locator(`.field.f-${m.f}`).first().tap();
          } else {
            const e = await page.locator('.end').boundingBox();
            const cdp = await page.context().newCDPSession(page);
            await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: e.x + 40, y: e.y + 20 }] });
            await page.waitForTimeout(600);
            await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
          }
        }
        await page.waitForSelector(`.over-screen.${phase}`);
        await page.waitForTimeout(300);
        const v = await page.evaluate(() => ({
          y: scrollY, wide: document.documentElement.scrollWidth - innerWidth, focus: document.activeElement.tagName,
          top: document.querySelector('h1').getBoundingClientRect().top, scene: !!document.querySelector('.scene-wrap svg'),
        }));
        assert.deepEqual([v.y, v.wide, v.focus, v.scene], [0, 0, 'H1', true], JSON.stringify(v));
        assert.ok(v.top < f.viewport.height - 40, `Überschrift im Bild: ${v.top}`);
        assert.equal(await page.locator('.trophy').count(), phase === 'won' && o !== PRACTICE ? 1 : 0);
        if (phase === 'won' && o !== PRACTICE) assert.match(await page.textContent('.trophy'), /Katzenhaar/);
        await page.context().close();
      })));
    },
  };
  for (const [name, run] of Object.entries(cases)) {
    try { await run(); } catch (e) { e.message = `${name}: ${e.message}`; throw e; }
  }
  assert.deepEqual(errors, []);
  await browser.close();
  console.log('e2e einstieg ok');
} finally {
  server.kill();
}
