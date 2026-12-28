// Fortschritt für die TrueGames-App (M6): Format v1 nach truegames-catalog/docs/progress.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildProgress, stampAchievements, reached, progressOf, ACHIEVEMENT_TYPES } from '../src/ui/progress.js';
import { cleanProfile } from '../src/ui/savegame.js';
import { STORIES } from '../src/content/index.js';

const C = STORIES['kleiner-wurf'];
const ISO = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/;
const okText = (x) => typeof x?.de === 'string' && x.de.length > 0 && x.de.length <= 60 && typeof x.en === 'string' && x.en.length > 0 && x.en.length <= 60;

function check(file) {
  assert.equal(file.v, 1);
  assert.match(file.updatedAt, ISO);
  assert.ok(Buffer.byteLength(JSON.stringify(file)) <= 64 * 1024);
  assert.ok(file.achievements.length <= 200);
  const ids = file.achievements.map((a) => a.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const a of file.achievements) {
    assert.match(a.id, /^[a-z0-9_]{1,40}$/);
    assert.ok(okText(a.title), a.id);
    assert.ok(a.unlockedAt === null || ISO.test(a.unlockedAt), a.id);
  }
  const keys = Object.keys(file.stats);
  assert.ok(keys.length <= 10);
  for (const k of keys) {
    assert.match(k, /^[A-Za-z0-9_]{1,40}$/);
    assert.ok(okText(file.stats[k].label), k);
    assert.ok(Number.isInteger(file.stats[k].value), k);
  }
}

test('Erfolge sind gültige Inhalte', () => {
  for (const a of C.achievements) assert.ok(ACHIEVEMENT_TYPES.includes(a.type), a.id);
  const keepsakes = new Set(C.enemies.map((e) => e.keepsake).filter(Boolean));
  assert.equal(C.achievements.find((a) => a.id === 'alle_andenken').n, keepsakes.size);
});

test('Leeres Profil: alle Erfolge gesperrt, Datei gültig', () => {
  const p = { best: {}, hardest: {}, runs: 0, won: 0, keepsakes: {}, seen: { enemies: {}, faces: {}, relics: {} } };
  assert.deepEqual(stampAchievements(p, C), []);
  const f = buildProgress(p, C);
  check(f);
  assert.ok(f.achievements.every((a) => a.unlockedAt === null));
  assert.equal(f.achievements.length, C.achievements.length);
});

test('Erfolge werden einmal gestempelt und bleiben', () => {
  const p = { best: { schenke: 4200 }, hardest: { schenke: 3 }, runs: 5, won: 1, roleWins: { huscher: 1 }, keepsakes: { mausezahn: 1 }, dailyWon: 1, seen: { enemies: {}, faces: {}, relics: {} } };
  const t1 = new Date('2026-12-22T10:00:00.123Z');
  assert.deepEqual(stampAchievements(p, C, t1), ['schenke', 'sieg_huscher', 'stufe_3', 'erstes_andenken', 'tagessieg']);
  for (const id of ['schenke', 'sieg_huscher', 'stufe_3', 'erstes_andenken', 'tagessieg']) assert.equal(p.achieved[id], '2026-12-22T10:00:00Z', id);
  assert.equal(p.achieved.stufe_6, undefined);
  assert.deepEqual(stampAchievements(p, C, new Date('2027-01-01T00:00:00Z')), []);
  const f = buildProgress(p, C, t1);
  check(f);
  assert.equal(f.stats.bestScore.value, 4200);
  assert.equal(f.stats.hardest.value, 3);
  assert.ok(reached({ type: 'allRolesWon' }, { roleWins: Object.fromEntries(C.roles.map((r) => [r.id, 1])) }, C));
});

test('Zwischenstand: voll genau dann, wenn der Erfolg erreicht ist', () => {
  const all = (list) => Object.fromEntries(list.map((x) => [x.id, 1]));
  const none = cleanProfile(null);
  const full = cleanProfile({ runs: 80, dailyWon: 9, roleWins: all(C.roles), seen: { enemies: all(C.enemies), relics: all(C.relics) }, keepsakes: Object.fromEntries(C.enemies.filter((e) => e.keepsake).map((e) => [e.keepsake, 1])) });
  let counted = 0;
  for (const a of C.achievements) {
    for (const p of [none, full]) {
      const step = progressOf(a, p, C);
      if (!step) continue;
      counted++;
      assert.ok(step.n >= 0 && step.n <= step.total, a.id);
      assert.equal(step.n === step.total, reached(a, p, C), a.id);
    }
  }
  assert.equal(counted, 12);
});

test('Profil ohne Liste neuer Erfolge (vor 0.13.0) lädt', () => {
  assert.deepEqual(cleanProfile({ runs: 3, achieved: { schenke: '2026-12-22T10:00:00Z' } }).fresh, []);
  assert.deepEqual(cleanProfile({ fresh: ['schenke'] }).fresh, ['schenke']);
});
