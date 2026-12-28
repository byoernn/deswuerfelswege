// Darstellungstest über viele Spielstände: Der Bot spielt jedes Kapitel mit jeder Rolle (2 Spielstärken).
// Stichproben der Stände lädt ein Browser auf 360 × 640 (Deutsch, Englisch) und 740 × 360 (quer).
// Geprüft: keine Fehler, kein seitlicher Überlauf, Kampf passt auf den Bildschirm, keine rohen Text-Schlüssel.
// Aufruf: npm run fuzz [-- --quick]   (dauert einige Minuten; nicht Teil von npm run e2e)
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { LocalRoom } from '../node_modules/truegames-core/src/client/local-room.js';
import plugin from '../src/plugin/index.js';
import { RULES } from '../src/rules/rules.js';
import { STORIES, DEFAULT_STORY } from '../src/content/index.js';

const { chromium } = createRequire(import.meta.url)('playwright');
const quick = process.argv.includes('--quick');
const PORT = 8095;
const PARTS = 3;
const STORY = STORIES[DEFAULT_STORY];

function samples() {
  const out = [];
  let seed = 100;
  for (const ch of STORY.chapters) for (const role of STORY.roles) for (const level of quick ? [2] : [1, 2]) {
    const room = LocalRoom.create(plugin, { options: { chapter: ch.id, role: role.id, difficulty: 0, rules: RULES }, seats: [{ kind: 'here', name: 'Pip' }], seed: seed++ }, {});
    let i = 0;
    while (!room.result && i < 6000) {
      const s = room.state;
      if (i % (quick ? 97 : 37) === 0 || (!quick && s.fight && s.fight.enemies.length >= 3 && i % 5 === 0)) out.push({ tag: `${ch.id}/${role.id}/${s.phase}/${i}`, snap: room.snapshot() });
      room.move(0, plugin.ai.choose(s, 0, level));
      i++;
    }
    out.push({ tag: `${ch.id}/${role.id}/ende`, snap: room.snapshot() });
  }
  return out;
}

async function check(browser, all, { locale, viewport }) {
  const ctx = await browser.newContext({ viewport, hasTouch: true, isMobile: true, locale });
  await ctx.addInitScript(() => localStorage.setItem('dww.v1.tips', JSON.stringify({ on: false, seen: [] })));
  const page = await ctx.newPage();
  let errs = [];
  page.on('pageerror', (e) => errs.push(String(e).slice(0, 160)));
  page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 160)); });
  const bad = {};
  const base = `http://localhost:${PORT}/`;
  await page.goto(base);
  for (const { tag, snap } of all) {
    errs = [];
    await page.evaluate((s) => localStorage.setItem('dww.v1.run', JSON.stringify(s)), snap);
    await page.goto(`${base}#/`);
    await page.goto(`${base}#/zug/weg`);
    await page.reload();
    await page.waitForFunction(() => document.querySelector('#app h1')); // auch bei ausgelasteter CPU erst prüfen, wenn das Bild steht
    await page.waitForTimeout(200);
    for (let i = 0; i < 4; i++) {
      const w = page.locator('.story button.primary');
      if (!(await w.count())) break;
      await w.first().click();
      await page.waitForTimeout(100);
    }
    const r = await page.evaluate(() => {
      const de = document.documentElement;
      const W = de.clientWidth; // innerWidth wächst auf Mobilgeräten mit überstehendem Inhalt
      const els = [...document.querySelectorAll('#app *')].filter((e) => e instanceof HTMLElement && !e.closest('svg, .arena-bg, .sr-only'));
      return {
        hscroll: de.scrollWidth > W,
        fightTall: !!document.querySelector('.fight') && de.scrollHeight > innerHeight + 1,
        over: els.filter((e) => { const b = e.getBoundingClientRect(); return b.width > 0 && (b.right > W + 1 || b.left < -1); }).slice(0, 2).map((e) => e.className),
        txt: els.filter((e) => !e.children.length && /\{\w+\}|undefined|NaN|\b[a-z]+\.[a-z]+\.[a-z.]+\b/.test(e.textContent)).slice(0, 2).map((e) => e.textContent.slice(0, 60)),
      };
    });
    const probs = [];
    if (errs.length) probs.push(`Fehler: ${errs[0]}`);
    if (r.hscroll) probs.push('seitlicher Überlauf');
    if (r.fightTall) probs.push('Kampf höher als der Bildschirm');
    if (r.over.length) probs.push(`über den Rand: ${r.over.join(' | ')}`);
    if (r.txt.length) probs.push(`roher Text: ${r.txt.join(' | ')}`);
    for (const p of probs) (bad[p] ||= []).push(tag);
  }
  await ctx.close();
  return bad;
}

const server = spawn(process.execPath, ['tools/serve.mjs'], { env: { ...process.env, PORT: String(PORT) }, stdio: 'ignore' });
let failed = false;
try {
  await new Promise((r) => setTimeout(r, 500));
  const all = samples();
  const browser = await chromium.launch();
  const runs = [
    { name: 'de 360×640', locale: 'de-DE', viewport: { width: 360, height: 640 } },
    { name: 'en 360×640', locale: 'en-US', viewport: { width: 360, height: 640 } },
    { name: 'de 740×360', locale: 'de-DE', viewport: { width: 740, height: 360 } },
  ];
  // Ansichten und Teile sind unabhängig und laufen gleichzeitig, jeder Teil in eigenem Kontext.
  await Promise.all((quick ? runs.slice(0, 1) : runs).map(async (run) => {
    const parts = await Promise.all(Array.from({ length: PARTS }, (_, k) => check(browser, all.filter((_x, i) => i % PARTS === k), run)));
    const bad = {};
    for (const part of parts) for (const [k, v] of Object.entries(part)) (bad[k] ||= []).push(...v);
    const n = Object.keys(bad).length;
    console.log(`${run.name}: ${all.length} Stände, ${n ? `${n} Arten von Problemen` : 'ok'}`);
    for (const [k, v] of Object.entries(bad)) console.log(`  ${v.length}× ${k}  ← ${v.slice(0, 3).join(', ')}`);
    if (n) failed = true;
  }));
  await browser.close();
} finally {
  server.kill();
}
process.exit(failed ? 1 : 0);
