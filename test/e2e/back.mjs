// Zurück-Taste (truegames-core, docs/architektur.md, 8.12): Im Menü ist der Verlauf leer,
// sonst führt „Zurück“ eine Ebene höher. Startet den Entwicklungs-Server selbst.
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)('playwright');

const PORT = 8132;
const server = spawn(process.execPath, ['tools/serve.mjs'], { env: { ...process.env, PORT: String(PORT), OFFLINE: '1' }, stdio: 'ignore' });
const base = `http://localhost:${PORT}/`;
await new Promise((r) => setTimeout(r, 500));
const browser = await chromium.launch();
const link = (h) => (page) => page.locator(`a[href="${h}"]:visible`).first().click();
const back = (page) => page.goBack();
const reload = (page) => page.reload();
const place = (page) => page.click('.place:has-text("Die Schenke")');
const play = (page) => page.click('button:has-text("Los geht")');
const RUN = '#/zug/weg';
const story = async (page) => { while (await page.locator('.overlay.story').count()) { await page.click('.overlay.story .btn.primary'); await page.waitForTimeout(200); } };
const shut1 = async (page) => { const n = await page.textContent('.overlay.story'); await page.goBack(); await page.waitForFunction((x) => document.querySelector('.overlay.story')?.textContent !== x, n); }; // „Zurück“ blättert die Geschichte weiter
const menu = (page) => page.evaluate(() => document.querySelector('button.iconbtn[aria-label="Lager"]').click()); // ein Hinweis kann den Knopf verdecken
const shut = async (page) => { await page.goBack(); await page.waitForSelector('.overlay', { state: 'detached' }); };
const FLOWS = [
  ['Info → Menü → Streifzug → Menü', '', [[link('#/info'), '#/info', 1], [link('#/'), '#/', 0], [link('#/karte'), '#/karte', 1], [place, '#/aufbruch', 2], [play, RUN, 2], [shut1, RUN, null], [story, RUN, 1], [back, '#/', 0]]],
  ['Aufbruch, zweimal zurück', '', [[link('#/karte'), '#/karte', 1], [place, '#/aufbruch', 2], [back, '#/karte', 1], [back, '#/', 0]]],
  ['Aufbruch → Knopf „Zurück“', '', [[link('#/karte'), '#/karte', 1], [place, '#/aufbruch', 2], [link('#/'), '#/', 0]]],
  ['Neuladen im Logbuch', '', [[link('#/logbuch'), '#/logbuch', 1], [reload, '#/logbuch', 1], [link('#/'), '#/', 0]]],
  ['Direktlink „Tag“', '#/tag', [[back, '#/', 0]]],
  ['Streifzug neu geladen', '', [[link('#/karte'), '#/karte', 1], [place, '#/aufbruch', 2], [play, RUN, 2], [shut1, RUN, null], [story, RUN, 1], [reload, RUN, 1], [back, '#/', 0]]],
  ['Fenster im Streifzug', '', [[link('#/karte'), '#/karte', 1], [place, '#/aufbruch', 2], [play, RUN, 2], [shut1, RUN, null], [story, RUN, 1], [menu, RUN, 2], [shut, RUN, 1], [menu, RUN, 2], [(page) => page.click('.overlay .btn.primary'), RUN, 1], [back, '#/', 0]]],
  ['Adresse gewechselt, Fenster offen', '', [[link('#/karte'), '#/karte', 1], [place, '#/aufbruch', 2], [play, RUN, 2], [async (page) => { await page.goto(base + '#/info'); await page.waitForSelector('.info'); }, '#/info', 1]]],
];
let failed = false;
try {
  for (const [name, start, steps] of FLOWS) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 780 }, hasTouch: true, isMobile: true, locale: 'de-DE' });
    const page = await ctx.newPage();
    page.setDefaultTimeout(5000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    try {
      await page.goto(base + start);
      const cdp = await ctx.newCDPSession(page);
      const depth = async () => (await cdp.send('Page.getNavigationHistory')).currentIndex;
      for (const [step, want, level] of [[async () => {}, start || '#/', start ? null : 0], ...steps]) {
        await step(page);
        await page.waitForFunction((h) => location.hash === h, want);
        await page.waitForTimeout(150);
        assert.equal(await page.evaluate(() => location.hash), want);
        if (level !== null) assert.equal(await page.evaluate(() => history.state.nav.length - 1), level, `Ebene in ${want}`);
        if (want === '#/') {
          // about:blank liegt als erster Eintrag darunter
          assert.equal(await depth(), 1, 'Verlauf im Menü ist nicht leer');
          assert.ok(await page.locator('a[href="#/karte"]').first().isVisible(), 'Menü ist nicht zu sehen');
        }
      }
      assert.deepEqual(errors, []);
      console.log('ok', name);
    } catch (e) { failed = true; console.log('FEHLER', name, e.message); }
    await ctx.close();
  }
} finally {
  await browser.close();
  server.kill();
}
process.exit(failed ? 1 : 0);
