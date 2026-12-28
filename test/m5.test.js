// Regeln aus M5: täglicher Streifzug.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createMatch, apply } from 'truegames-core/shared';
import plugin from '../src/plugin/index.js';
import { sha256, dailySeed, dailyPlan, todayUTC } from '../src/rules/daily.js';
import { RELIC_TYPES } from '../src/rules/mods.js';
import { STORIES } from '../src/content/index.js';

const C = STORIES['kleiner-wurf'];
const seats = [{ kind: 'here', name: 'Pip' }];
const hex = (words) => words.map((w) => w.toString(16).padStart(8, '0')).join('');

test('SHA-256 stimmt mit node:crypto überein', () => {
  for (const s of ['', 'abc', 'daily:2026-12-22', 'ä'.repeat(70)]) {
    assert.equal(hex(sha256(s)), createHash('sha256').update(s).digest('hex'));
  }
});

test('Startwert und Plan hängen nur vom Datum ab', () => {
  const seed = dailySeed('2026-12-22');
  assert.equal(seed, parseInt(createHash('sha256').update('daily:2026-12-22').digest('hex').slice(0, 8), 16));
  assert.deepEqual(dailyPlan(C, seed), dailyPlan(C, dailySeed('2026-12-22')));
  assert.notEqual(dailySeed('2026-12-23'), seed);
  assert.equal(todayUTC(new Date('2026-12-22T23:59:59Z')), '2026-12-22');
  assert.equal(todayUTC(new Date('2026-12-23T00:00:00Z')), '2026-12-23');
  // Über ein Jahr kommen alle Kapitel, Rollen und Regeln vor.
  const seen = { chapter: new Set(), role: new Set(), rule: new Set() };
  for (let d = 0; d < 365; d++) {
    const p = dailyPlan(C, dailySeed(todayUTC(new Date(Date.UTC(2027, 0, 1 + d)))));
    for (const k of Object.keys(seen)) seen[k].add(p[k]);
  }
  assert.equal(seen.chapter.size, C.chapters.length);
  assert.equal(seen.role.size, C.roles.length);
  assert.equal(seen.rule.size, C.dailies.rules.length);
});

test('Inhalte des Tages sind gültig', () => {
  const ids = C.dailies.rules.map((r) => r.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const r of C.dailies.rules) assert.ok(RELIC_TYPES.includes(r.type), r.id);
  for (const id of C.dailies.noStartRelic) assert.ok(C.relics.some((x) => x.id === id), id);
});

test('Optionen: Plan des Tages, ungültige Angaben fallen auf normalen Streifzug zurück', () => {
  const seed = dailySeed('2026-12-22');
  const o = plugin.options({ daily: { date: '2026-12-22', seed }, role: 'huscher', difficulty: 9, chapter: 'x' });
  const p = dailyPlan(C, seed);
  assert.deepEqual(o, { story: 'kleiner-wurf', chapter: p.chapter, role: p.role, difficulty: C.dailies.difficulty, practice: false, daily: { date: '2026-12-22', seed, rule: p.rule, relic: p.relic, life: C.dailies.life } });
  assert.equal(plugin.options({ daily: { date: '2026-13-01', seed } }).daily, null);
  assert.equal(plugin.options({ daily: { date: '2026-12-22', seed: -1 } }).daily, null);
  assert.equal(plugin.options({ daily: 'x' }).daily, null);
});

test('Gleicher Tag, gleicher Streifzug auf allen Geräten; kein Rückgängig', () => {
  const options = { daily: { date: '2026-12-22', seed: dailySeed('2026-12-22') } };
  const a = createMatch(plugin, { options, seats, seed: 1 });
  const b = createMatch(plugin, { options, seats, seed: 777 });
  assert.deepEqual(a.state, b.state);
  assert.equal(a.state.relics.length, 1);
  let m = a;
  m = apply(plugin, m, { type: 'move', seat: 0, move: plugin.ai.choose(m.state, 0, 2) }).match;
  while (m.state.phase === 'fight' && m.state.fight.dice.every((d) => d.used)) m = apply(plugin, m, { type: 'move', seat: 0, move: plugin.ai.choose(m.state, 0, 2) }).match;
  for (let i = 0; i < 6 && m.state.phase !== 'fight'; i++) m = apply(plugin, m, { type: 'move', seat: 0, move: plugin.ai.choose(m.state, 0, 2) }).match;
  if (m.state.phase === 'fight') {
    const mv = plugin.ai.choose(m.state, 0, 2);
    const n = apply(plugin, m, { type: 'move', seat: 0, move: mv }).match;
    if (mv.k === 'place') assert.equal(apply(plugin, n, { type: 'undo', own: [0] }).error, 'undo_not_allowed');
  }
});

test('Regel des Tages wirkt wie ein Fundstück, Route zählt jeden Knoten', () => {
  const seed = [...Array(400).keys()].map((i) => dailySeed(`2030-01-${String((i % 28) + 1).padStart(2, '0')}`) + i).find((s) => dailyPlan(C, s >>> 0).rule === 'dickesfell') >>> 0;
  const o = plugin.options({ daily: { date: '2030-01-01', seed } });
  const m = createMatch(plugin, { options: o, seats, seed: 1 });
  const role = C.roles.find((r) => r.id === o.role);
  const relicHp = C.relics.find((x) => x.id === o.daily.relic).type === 'maxHp' ? C.relics.find((x) => x.id === o.daily.relic).n : 0;
  assert.equal(m.state.maxHp, role.hp + 5 + relicHp + C.dailies.life);
  assert.equal(m.state.hp, m.state.maxHp);
  const n = apply(plugin, m, { type: 'move', seat: 0, move: { k: 'path', n: 0 } }).match;
  assert.equal(n.state.route.length, 1);
});
