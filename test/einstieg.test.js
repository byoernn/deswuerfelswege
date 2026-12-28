// Regeln 4: erster Kampf mit Gegner vor Pip, keine Beute nach dem Endwächter. Alte Streifzüge behalten die Regeln 3.
import test from 'node:test';
import assert from 'node:assert/strict';
import plugin from '../src/plugin/index.js';
import { LocalRoom } from '../node_modules/truegames-core/src/client/local-room.js';
import { enemyAt, RULES } from '../src/rules/rules.js';
import { STORIES, DEFAULT_STORY } from '../src/content/index.js';

const C = STORIES[DEFAULT_STORY];
const create = (options, seed) => LocalRoom.create(plugin, { options, seats: [{ kind: 'here', name: 'Pip' }], seed }, {});

test('Erster Kampf: In jedem Kapitel steht ein Gegner vor Pip', () => {
  let old = 0;
  for (const ch of C.chapters) {
    for (let seed = 1; seed <= 60; seed++) {
      for (let n = 0; n < 3; n++) {
        const room = create({ chapter: ch.id, rules: RULES }, seed);
        room.move(0, { k: 'path', n });
        assert.ok(enemyAt(room.state.fight, room.state.fight.col), `${ch.id}/${seed}/${n}`);
      }
      const before = create({ chapter: ch.id }, seed);
      before.move(0, { k: 'path', n: 1 });
      if (!enemyAt(before.state.fight, before.state.fight.col)) old++;
    }
  }
  assert.ok(old > 0, 'nach alten Regeln gibt es leere Mitten');
});

/** Der Planer spielt bis zum Ende. Liefert Raum und die Phase direkt nach dem Endwächter. */
function won(rules) {
  for (let seed = 1; seed < 60; seed++) {
    const room = create({ chapter: 'schenke', ...(rules ? { rules } : {}) }, seed);
    let after = null;
    const events = [];
    room.on('moved', (e) => events.push(...e.events));
    while (!room.result) {
      const s = room.state;
      room.move(0, plugin.ai.choose(s, 0, 2));
      if (s.phase === 'fight' && s.section === 2 && s.node.type === 'guardian' && room.state.phase !== 'fight') after = room.state;
    }
    if (room.state.phase === 'won') return { room, after, events };
  }
  throw new Error('kein Sieg');
}

test('Nach dem Endwächter ist der Streifzug gewonnen, das Fundstück zählt noch', () => {
  const { room, after, events } = won(RULES);
  assert.equal(after.phase, 'won');
  assert.equal(after.reward, null);
  assert.equal(room.state.guardians, 3);
  assert.deepEqual(events.slice(-3).map((e) => e.e), ['relic', 'cleared', 'won']);
});

test('Streifzüge ohne Regelnummer laufen wie bisher und lassen sich fortsetzen', () => {
  const { after } = won(null);
  assert.equal(after.v, 3);
  assert.equal(after.phase, 'reward');
  assert.equal(plugin.options({}).rules, undefined);
  for (const rules of [3, RULES + 1, '4', null]) assert.equal(plugin.options({ rules }).rules, undefined);
  for (const rules of [undefined, RULES]) {
    const room = create({ chapter: 'schenke', rules }, 7);
    for (let i = 0; i < 80 && !room.result; i++) {
      room.move(0, plugin.ai.choose(room.state, 0, 2));
      if (i % 10 === 0) assert.deepEqual(LocalRoom.restore(plugin, JSON.parse(JSON.stringify(room.snapshot())), {}).state, room.state);
    }
  }
});
