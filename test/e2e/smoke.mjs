// End-to-End-Test auf 360 × 640 mit Touch-Emulation: Lager, Aufbruch, Weg, Würfel tippen und ziehen,
// Zug beenden mit Halten, Fortsetzen nach Neuladen, keine Anfragen an fremde Hosts.
// Startet den Entwicklungs-Server selbst. Aufruf: npm run e2e
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const PORT = 8093;
const server = spawn(process.execPath, ['tools/serve.mjs'], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
const base = `http://localhost:${PORT}/`;

try {
  await new Promise((r) => setTimeout(r, 500));
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true, locale: 'de-DE' });
  const page = await ctx.newPage();
  const errors = [];
  const foreign = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('request', (r) => { if (!r.url().startsWith(base)) foreign.push(r.url()); });

  await page.goto(base);
  await page.click('a[href="#/karte"]');
  await page.waitForSelector('.city');
  assert.equal(await page.locator('.place').count(), 3);
  await page.click('.place:has-text("Die Schenke")');
  await page.waitForSelector('.setout');
  await page.click('.rolecard:has-text("Knopfträger")');
  await page.click('button:has-text("Schwerer")');
  assert.match(await page.textContent('.hardlist'), /10 % mehr Leben/);
  await page.click('button:has-text("Leichter")');
  await page.click('.rolecard:has-text("Kräuterkundler")');
  await page.click('button:has-text("Los geht")');
  await page.waitForSelector('.map-screen');
  // Die Wahl im Aufbruch kommt im Streifzug an (kein Klick-Ereignis als Option).
  const opts = await page.evaluate(() => JSON.parse(localStorage.getItem('dww.v1.run')).options);
  assert.deepEqual([opts.chapter, opts.role, opts.difficulty, opts.daily], ['schenke', 'kraeuterkundler', 0, null]);
  // Zwei Geschichtskarten: Kapitelbeginn und Lager.
  for (let i = 0; i < 2; i++) await page.click('.story button:has-text("Weiter")');
  assert.equal(await page.$('.story'), null);
  // Neue Spieler sehen Hinweise; „Verstanden“ zeigt den nächsten erst an passender Stelle.
  assert.match(await page.textContent('.tip'), /leuchtenden Knoten/);
  await page.click('.tip button:has-text("Keine Hinweise mehr")');
  assert.equal(await page.$('.tip'), null);
  assert.equal(await page.locator('.node.can').count(), 3, 'erste Reihe: 3 wählbare Kämpfe');
  const mapSize = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.scrollHeight]);
  assert.deepEqual(mapSize, [360, 640], `Weg: Seitengröße ${mapSize}`);
  await page.click('.node.can[data-n="1"]');
  await page.waitForSelector('.fight');
  assert.equal(new URL(page.url()).hash, '#/zug/kampf');

  // Kein waagrechtes oder senkrechtes Scrollen im Kampf.
  const size = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.scrollHeight]);
  assert.deepEqual(size, [360, 640], `Seitengröße ${size}`);

  // Tippen: Würfel 1, dann Kniff.
  await page.click('.die[data-die="0"]');
  await page.click('.field.f-trick');
  assert.equal(await page.locator('.die.used').count(), 1);

  // Zurück nimmt den Würfel zurück.
  await page.click('.tool:has-text("Zurück")');
  assert.equal(await page.locator('.die.used').count(), 0);

  // Ziehen: Würfel 2 auf Deckung.
  const from = await page.locator('.die[data-die="1"]').boundingBox();
  const to = await page.locator('.field.f-def').boundingBox();
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(from.x + 30, from.y - 30, { steps: 4 });
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 6 });
  assert.match(await page.textContent('#msg'), /Deckung 0 →/);
  await page.mouse.up();
  assert.equal(await page.locator('.die.used').count(), 1);
  assert.notEqual(await page.textContent('.stat.guard b'), '0');

  // Kurz tippen auf „Zug beenden“ reicht nicht, solange Würfel in der Schale liegen.
  await page.click('.end');
  assert.match(await page.textContent('#msg'), /gedrückt halten/);
  const end = await page.locator('.end').boundingBox();
  await page.mouse.move(end.x + 20, end.y + 20);
  await page.mouse.down();
  await page.waitForTimeout(550);
  await page.mouse.up();
  await page.waitForFunction(() => document.querySelector('.stat.where')?.textContent.includes('Zug 2'));

  // Neu laden: der Streifzug geht weiter.
  await page.reload();
  await page.waitForSelector('.fight');
  assert.match(await page.textContent('.stat.where'), /Zug 2/);
  await page.goto(base);
  await page.click('button:has-text("Weiter")');
  await page.waitForSelector('.fight');
  await page.goto(`${base}#/zug/weg`);
  await page.waitForSelector('.fight');
  assert.match(await page.textContent('.stat.where'), /Zug 2/);

  // Tastatur: Eine Ziffer wählt, K legt in den Beutel. Ein Würfel im Netz darf nicht in den Beutel, also den ersten freien nehmen.
  const free = await page.evaluate(() => JSON.parse(localStorage['dww.v1.run']).state.fight.dice.findIndex((d) => !d.trapped && d.k !== 'empty'));
  await page.keyboard.press(String(free + 1));
  await page.keyboard.press('k');
  assert.equal(await page.locator('.die.used').count(), 1);

  // Logbuch: Die Kakerlake oder ein anderer Gegner ist jetzt eingetragen.
  await page.goto(`${base}#/logbuch`);
  await page.waitForSelector('.logbook li');

  // Täglicher Streifzug: Plan mit 5 Zeilen, Start legt einen Streifzug ohne Rückgängig an.
  await page.goto(`${base}#/tag`);
  await page.waitForSelector('.daily');
  assert.equal(await page.locator('.plan li').count(), 6);
  await page.click('button:has-text("Los geht")');
  await page.waitForSelector('.map-screen');
  assert.ok(await page.evaluate(() => JSON.parse(localStorage.getItem('dww.v1.run')).options.daily.seed >= 0));

  // Info: Schalter für Ton und Linkshänder wirken sofort.
  await page.goto(`${base}#/info`);
  await page.waitForSelector('.info');
  await page.click('button:has-text("Ton: an")');
  await page.waitForSelector('button:has-text("Ton: aus")');
  await page.click('button:has-text("Linkshänder: aus")');
  assert.ok(await page.evaluate(() => document.body.classList.contains('lefty')));
  const infoSize = await page.evaluate(() => document.documentElement.scrollWidth);
  assert.equal(infoSize, 360);

  // Offline: Nach dem ersten Start lädt das Spiel ohne Netz (Service Worker).
  await page.goto(base);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.reload();
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  await page.context().setOffline(true);
  await page.goto(`${base}#/tag`);
  await page.waitForSelector('.daily');
  await page.goto(`${base}#/karte`);
  await page.waitForSelector('.city');
  await page.context().setOffline(false);
  assert.ok(await page.evaluate(() => JSON.parse(localStorage.getItem('truegames.progress')).v === 1));

  assert.deepEqual(errors, []);
  assert.deepEqual(foreign, []);
  await browser.close();
  console.log('e2e ok');
} finally {
  server.kill();
}
