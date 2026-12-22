import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkPlugin } from 'truegames-core/testkit';
import { createMatch, apply, replay } from 'truegames-core/shared';
import plugin from '../src/plugin/index.js';

const seats = [{ kind: 'here', name: 'Pip' }];

test('Konformitäts-Testkit des Kerns (beide Bots)', () => {
  const r = checkPlugin(plugin, { games: 10 });
  assert.deepEqual(r.failures, []);
  assert.ok(r.games >= 10);
});

test('Optionen: unbekannte Werte fallen auf Standard zurück', () => {
  assert.deepEqual(plugin.options({ role: 'gibtsnicht', difficulty: 99, story: 'x' }), { story: 'kleiner-wurf', chapter: 'schenke', role: 'nadelfechter', difficulty: 10, practice: false, daily: null });
});

test('Fortsetzen: Startwert und Zugliste ergeben denselben Stand', () => {
  let m = createMatch(plugin, { options: {}, seats, seed: 99 });
  for (let i = 0; i < 40 && !m.result; i++) m = apply(plugin, m, { type: 'move', seat: 0, move: plugin.ai.choose(m.state) }).match;
  const again = replay(plugin, JSON.parse(JSON.stringify(m)));
  assert.deepEqual(again.state, m.state);
});

test('Rückgängig: letzter Würfel im Zug, nicht nach Zugende', () => {
  let m = createMatch(plugin, { options: {}, seats, seed: 5 });
  m = apply(plugin, m, { type: 'move', seat: 0, move: { k: 'path', n: 0 } }).match;
  const before = m.state;
  m = apply(plugin, m, { type: 'move', seat: 0, move: { k: 'place', d: 0, f: 'trick' } }).match;
  const u = apply(plugin, m, { type: 'undo', own: [0] });
  assert.deepEqual(u.match.state, before);
  m = apply(plugin, m, { type: 'move', seat: 0, move: { k: 'end' } }).match;
  assert.equal(apply(plugin, m, { type: 'undo', own: [0] }).error, 'undo_not_allowed');
});

test('Ungültiger Zug liefert einen Fehlercode', () => {
  let m = createMatch(plugin, { options: {}, seats, seed: 5 });
  assert.equal(apply(plugin, m, { type: 'move', seat: 0, move: { k: 'place', d: 0, f: 'atk' } }).error, 'bad_phase');
  m = apply(plugin, m, { type: 'move', seat: 0, move: { k: 'path', n: 0 } }).match;
  assert.equal(apply(plugin, m, { type: 'move', seat: 0, move: { k: 'fliegen' } }).error, 'bad_move');
});

test('Aufgeben beendet den Streifzug', () => {
  const m = createMatch(plugin, { options: {}, seats, seed: 5 });
  const r = apply(plugin, m, { type: 'resign', seat: 0 }).match.result;
  assert.equal(r.reason, 'abandoned');
});
