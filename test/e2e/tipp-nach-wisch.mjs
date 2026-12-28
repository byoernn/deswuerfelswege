// Nach einem schnellen Wisch deutet der Browser die Bewegung als eigene Geste und verschluckt den nächsten Klick.
// Der Test zieht darum einen Würfel ohne Pausen auf ein Feld und tippt sofort auf „Zurück“.
// Startet den Entwicklungs-Server selbst. Aufruf: npm run e2e
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const PORT = 8096;
const server = spawn(process.execPath, ['tools/serve.mjs'], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });

try {
  await new Promise((r) => setTimeout(r, 500));
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 360, height: 640 }, hasTouch: true, isMobile: true, locale: 'de-DE' });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(`http://localhost:${PORT}/`);
  await page.click('a:has-text("Streifzug")');
  await page.click('.place:has-text("Die Schenke")');
  await page.click('.rolecard:has-text("Kräuterkundler")');
  await page.click('button:has-text("Los geht")');
  for (let i = 0; i < 2; i++) await page.click('.story button:has-text("Weiter")');
  await page.click('.tip button:has-text("Keine Hinweise mehr")');
  await page.click('.node.can[data-n="1"]');
  await page.waitForSelector('.fight');

  const cdp = await ctx.newCDPSession(page);
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y, id: 7 }] });
  const mid = async (sel) => { const b = await page.locator(sel).first().boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
  const used = () => page.locator('.die.used').count();
  const back = await mid('.tool:has-text("Zurück")');
  let placed = 0, undone = 0;
  const N = 8;
  for (let i = 0; i < N; i++) {
    const [x, y] = await mid('.die[data-die="1"]');
    const [tx, ty] = await mid('.field.f-def');
    await touch('touchStart', x, y);
    for (let j = 1; j <= 5; j++) await touch('touchMove', x + (tx - x) * j / 5, y + (ty - y) * j / 5);
    await touch('touchEnd');
    if (await used() === 1) placed++;
    await page.touchscreen.tap(...back);
    await page.waitForTimeout(250);
    if (await used() === 0) undone++;
    else await page.locator('.tool:has-text("Zurück")').evaluate((b) => b.click());
    await page.waitForTimeout(700);
  }
  assert.equal(placed, N, `Ziehen legt den Würfel nur ${placed} von ${N} Mal`);
  assert.equal(undone, N, `„Zurück“ direkt nach dem Ziehen nur ${undone} von ${N} Mal`);

  // Antippen wählt den Würfel weiter aus und wieder ab.
  const die = '.die[data-die="1"]';
  await page.touchscreen.tap(...await mid(die));
  await page.waitForSelector(`${die}.sel`, { timeout: 2000 });
  await page.touchscreen.tap(...await mid(die));
  await page.waitForSelector(`${die}:not(.sel)`, { timeout: 2000 });

  // Langes Halten öffnet weiter die Erklärung.
  assert.equal(await page.locator('.overlay .card').count(), 0);
  await touch('touchStart', ...await mid(die));
  await page.waitForTimeout(700);
  await touch('touchEnd');
  assert.equal(await page.locator('.overlay .card').count(), 1, 'Halten zeigt die Erklärung');
  assert.deepEqual(errors, []);
  await browser.close();
  console.log(`Tipp nach Wisch: ${undone} von ${N} angekommen`);
} finally {
  server.kill();
}
