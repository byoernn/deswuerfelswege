// Ablauf im Kampf: Der Zeitplan enthält jedes Ereignis, in der Reihenfolge der Regeln und in kurzer Zeit.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createMatch, apply } from 'truegames-core/shared';
import plugin from '../src/plugin/index.js';
import { STORIES } from '../src/content/index.js';
import { timeline, T } from '../src/ui/timeline.js';

const C = STORIES['kleiner-wurf'];
const isGuardian = (id) => !!C.enemies.find((e) => e.id === id)?.guardian;

test('Stich, Treffer, Flucht: Der Treffer kommt im Stich, die Flucht danach', () => {
  const { cues, end } = timeline([{ e: 'hit', uid: 1, id: 'a', n: 5, blocked: 0, hp: 0, via: 'atk' }, { e: 'flee', uid: 1, id: 'a' }]);
  assert.deepEqual(cues.map((c) => c.do), ['stab', 'hit', 'flee']);
  assert.ok(cues[1].at > 0 && cues[1].at < T.stab && cues[2].at > cues[1].at);
  assert.equal(end, cues[2].at + T.flee);
});

test('Gegnerzug: Gegner handeln nacheinander, Schaden fällt in den Sprung', () => {
  const { cues } = timeline([
    { e: 'act', uid: 1, k: 'strike', n: 4 }, { e: 'hurt', uid: 1, n: 4, blocked: 0 },
    { e: 'act', uid: 2, k: 'armor', n: 4 },
    { e: 'act', uid: 3, k: 'aim', n: 4 }, { e: 'miss', uid: 3 },
  ]);
  assert.deepEqual(cues.map((c) => c.do), ['lunge', 'hurt', 'gesture', 'lunge', 'note']);
  assert.equal(cues[1].at, T.lungeHit);
  assert.ok(cues[2].at >= T.lunge && cues[3].at >= cues[2].at + T.gesture && cues[4].at === cues[3].at + T.lungeHit);
});

test('Fegen: ein Stich, versetzte Treffer. Doppelt: zwei Stiche', () => {
  const hit = (uid, via) => ({ e: 'hit', uid, n: 2, blocked: 0, hp: 1, via });
  assert.deepEqual(timeline([hit(1, 'sweep'), hit(2, 'sweep'), hit(3, 'sweep')]).cues.map((c) => c.do), ['stab', 'hit', 'hit', 'hit']);
  assert.deepEqual(timeline([hit(1, 'atk'), hit(1, 'atk')]).cues.map((c) => c.do), ['stab', 'hit', 'stab', 'hit']);
});

test('Ganze Streifzüge: jedes Ereignis einmal, Zeiten steigen je Gegner, kein Ablauf über 4,5 s', () => {
  let longest = 0;
  let turns = 0;
  for (const [i, ch] of C.chapters.entries()) {
    let m = createMatch(plugin, { options: { chapter: ch.id, role: C.roles[i].id }, seats: [{ kind: 'here', name: 'Pip' }], seed: 40 + i });
    for (let n = 0; n < 3000 && !m.result; n++) {
      const inFight = m.state.phase === 'fight';
      const move = plugin.ai.choose(m.state, 0, 2);
      const out = apply(plugin, m, { type: 'move', seat: 0, move });
      assert.equal(out.error, undefined);
      m = out.match;
      if (!inFight) continue;
      const { cues, end } = timeline(out.events, { isGuardian });
      const shown = cues.filter((c) => c.do !== 'stab').map((c) => c.ev);
      assert.deepEqual(shown, out.events, 'nichts fehlt, nichts doppelt');
      for (const c of cues) assert.ok(Number.isFinite(c.at) && c.at >= 0 && c.at + c.dur <= end);
      const acts = cues.filter((c) => c.ev.e === 'act');
      for (let k = 1; k < acts.length; k++) assert.ok(acts[k].at > acts[k - 1].at);
      if (move.k === 'end') { longest = Math.max(longest, end); turns += 1; }
    }
    assert.ok(m.result);
  }
  assert.ok(turns > 50);
  assert.ok(longest <= 4500, `längster Ablauf ${longest} ms`);
  console.log(`längster Gegnerzug ${longest} ms`);
});
