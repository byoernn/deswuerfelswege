// Nimmt die Bildschirmfotos für den Katalog auf: docs/katalog/1.webp bis 4.webp, 720 × 1280.
// Aufruf: npm run katalog. Feste Startwerte: Ohne Änderung am Spiel zeigen die Bilder denselben Stand.
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { writeFile } from 'node:fs/promises';
import { LocalRoom } from '../node_modules/truegames-core/src/client/local-room.js';
import plugin from '../src/plugin/index.js';
import { RULES } from '../src/rules/rules.js';

const { chromium } = createRequire(import.meta.url)('playwright');
const PORT = 8103;
const base = `http://localhost:${PORT}/`;

/** Erster Stand eines Planer-Streifzugs, auf den `want` passt. */
function find(options, want) {
  for (let seed = 1; seed < 400; seed++) {
    const room = LocalRoom.create(plugin, { options: { rules: RULES, ...options }, seats: [{ kind: 'here', name: 'Pip' }], seed }, {});
    for (;;) {
      if (want(room.state)) return JSON.parse(JSON.stringify(room.snapshot()));
      if (room.result) break;
      room.move(0, plugin.ai.choose(room.state, 0, 2));
    }
  }
  throw new Error(`Kein Stand gefunden: ${JSON.stringify(options)}`);
}

const special = (s) => s.fight.dice.filter((d) => d.k !== 'num').length;
const fresh = (s) => s.phase === 'fight' && s.fight.dice.every((d) => d.at === null) && s.hp / s.maxHp > 0.4;
const shots = [
  // Endkampf mit Hieb: rote Bahnen und eine sichere Spalte
  { run: find({ chapter: 'kanalisation', role: 'nadelfechter' }, (s) => fresh(s) && s.fight.enemies[0].id === 'kroete' && s.fight.enemies[0].intent.k === 'swipe' && special(s) >= 2), hash: '#/zug/weg', wait: '.fight' },
  // Kampf gegen drei Gegner in einem anderen Kapitel
  { run: find({ chapter: 'kraemerladen', role: 'huscher' }, (s) => fresh(s) && new Set(s.fight.enemies.map((e) => e.id)).size === 3 && special(s) >= 2), hash: '#/zug/weg', wait: '.fight' },
  { run: null, hash: '#/karte', wait: '.page, .map' },
  // Ereignis mit drei Möglichkeiten
  { run: find({ chapter: 'kraemerladen', role: 'kraeuterkundler' }, (s) => s.phase === 'event' && s.event.id === 'honigtopf'), hash: '#/zug/weg', wait: '.event-screen' },
];

const server = spawn(process.execPath, ['tools/serve.mjs'], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
let browser;
try {
  await new Promise((r) => setTimeout(r, 500));
  browser = await chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, locale: 'de-DE', serviceWorkers: 'block', reducedMotion: 'reduce' });
  for (const [i, { run, hash, wait }] of shots.entries()) {
    const page = await ctx.newPage();
    await page.goto(`${base}icon.svg`);
    await page.evaluate((r) => {
      localStorage.clear();
      localStorage.setItem('dww.v1.tips', '{"on":false,"seen":[]}');
      if (r) localStorage.setItem('dww.v1.run', JSON.stringify(r));
    }, run);
    await page.goto(base + hash);
    await page.locator(wait).first().waitFor();
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(500);
    const png = (await page.screenshot()).toString('base64');
    // Chromium packt das Bild als WebP. Die CSP des Spiels gilt auf der leeren Seite nicht.
    await page.goto('about:blank');
    const webp = await page.evaluate(async (data) => {
      const img = new Image();
      img.src = `data:image/png;base64,${data}`;
      await img.decode();
      const c = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height });
      c.getContext('2d').drawImage(img, 0, 0);
      return c.toDataURL('image/webp', 0.88).split(',')[1];
    }, png);
    const bytes = Buffer.from(webp, 'base64');
    await writeFile(`docs/katalog/${i + 1}.webp`, bytes);
    console.log(`docs/katalog/${i + 1}.webp ${Math.round(bytes.length / 1024)} KB`);
    await page.close();
  }
} finally {
  await browser?.close();
  server.kill();
}
