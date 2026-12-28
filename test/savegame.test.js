// Spielstand: Prüfung beim Laden, Sicherung einspielen, Rückfallkopie (dww.v1.previous).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LocalRoom } from '../node_modules/truegames-core/src/client/local-room.js';
import plugin from '../src/plugin/index.js';
import { STORIES } from '../src/content/index.js';
import { parseBackup, cleanProfile, cleanSettings, cleanTips, cleanSetout, cleanDaily, looksLikeRun, soundState, BACKUP_KIND, BACKUP_LIMIT } from '../src/ui/savegame.js';
import { store } from '../src/ui/store.js';

const story = STORIES['kleiner-wurf'];
const canRestore = (snap) => {
  try { return looksLikeRun(snap) && soundState(LocalRoom.restore(plugin, snap, {}).state, story); } catch { return false; }
};
const parse = (data, extra = {}) => parseBackup(JSON.stringify({ kind: BACKUP_KIND, v: 1, data, ...extra }), { story, canRestore });
// So sah ein Profil in 0.7.12 und davor aus: ohne roleWins, dailyWon und achieved.
const OLD = { best: { schenke: 640 }, hardest: { schenke: 0 }, runs: 4, won: 1, keepsakes: { glocke: 1 }, seen: { enemies: { kakerlake: 1 }, faces: { poison: 1 }, relics: {} } };

/** localStorage-Ersatz; `limit`: höchste Zahl an Zeichen. */
function fakeStorage(limit = Infinity) {
  const m = new Map();
  const size = () => [...m].reduce((n, [k, v]) => n + k.length + v.length, 0);
  return {
    m,
    get length() { return m.size; },
    key: (i) => [...m.keys()][i] ?? null,
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    removeItem: (k) => { m.delete(k); },
    setItem(k, v) {
      const had = m.get(k);
      m.set(k, String(v));
      if (size() > limit) {
        if (had === undefined) m.delete(k); else m.set(k, had);
        throw new Error('QuotaExceededError');
      }
    },
  };
}

test('Laden: null und falsche Typen ergeben den Standard, alte Profile bleiben', () => {
  for (const bad of [null, undefined, [], 'x', 7, { best: null, seen: null, hardest: 3, runs: 'x' }]) {
    const p = cleanProfile(bad);
    assert.deepEqual([p.runs, p.won, p.best, p.hardest, p.seen], [0, 0, {}, {}, { enemies: {}, faces: {}, relics: {} }]);
    assert.equal(cleanSettings(bad).sound, true);
    assert.deepEqual(cleanTips(bad), { on: true, seen: [] });
    assert.equal(cleanSetout(bad, story).role, story.roles[0].id);
    assert.equal(cleanDaily(bad), null);
  }
  const p = cleanProfile(OLD);
  for (const k of Object.keys(OLD)) assert.deepEqual(p[k], OLD[k], k);
  assert.notEqual(cleanProfile(null).best, cleanProfile(null).best, 'kein geteiltes Objekt');
});

test('Sicherung: beschädigte Dateien werden abgelehnt', () => {
  const bad = { error: 'bad' };
  for (const text of ['', '{', 'null', '[]', '{"kind":"x","v":1,"data":{}}', ' '.repeat(BACKUP_LIMIT + 1)]) assert.deepEqual(parseBackup(text, { story, canRestore }), bad);
  for (const data of [null, [], {}, { profile: null }, { profile: [] }, { profile: { runs: -1 } }, { profile: { best: { schenke: 'x' } } }, { profile: { seen: { enemies: null } } },
    { profile: OLD, daily: { date: 'heute' } }, { profile: OLD, tips: [] }, { profile: OLD, settings: 1 }]) assert.deepEqual(parse(data), bad, JSON.stringify(data));
  assert.deepEqual(parse({ profile: OLD }, { v: 2 }), { error: 'newer' });
  assert.deepEqual(parse({ profile: OLD }, { v: '1' }), bad);
});

test('Sicherung: gültige Datei mit laufendem Streifzug kommt vollständig an', () => {
  const room = LocalRoom.create(plugin, { options: { chapter: 'schenke' }, seats: [{ kind: 'here', name: 'Pip' }], seed: 5 }, {});
  for (let i = 0; i < 12; i++) assert.equal(room.move(0, plugin.ai.choose(room.state, 0, 1)), null);
  const data = {
    profile: OLD, lang: 'en', run: JSON.parse(JSON.stringify(room.snapshot())),
    settings: { vibrate: false, sound: true, lefty: true, fast: false }, tips: { on: false, seen: ['map'] },
    setout: { role: story.roles[1].id, chapter: 'kanalisation', difficulty: 3, practice: true },
    daily: { date: '2026-12-22', tries: 1, result: { phase: 'lost', score: 10, nodes: 2, total: 15, route: ['fight', 'fight'] } },
  };
  const res = parse(data);
  assert.equal(res.runLost, false);
  assert.deepEqual({ ...res.data, profile: null }, { ...data, profile: null });
  assert.equal(res.data.profile.runs, 4);
  // Passt nur der Streifzug nicht, kommt der Rest trotzdem an.
  const old = { ...data.run, history: [{ seat: 0, move: { k: 'gibtsnicht' } }] };
  for (const state of [undefined, null, {}, { ...data.run.state, phase: 'fight', fight: { dice: [] } }, { ...data.run.state, role: 'fremd' }, { ...data.run.state, set: [] }]) {
    const broken = parse({ ...data, run: { ...old, state } });
    assert.equal(broken.runLost, true, JSON.stringify(state)?.slice(0, 80));
    assert.equal('run' in broken.data, false);
  }
  // Der Kern (ab 0.14) speichert den Zustand mit: Passt die Zugliste nicht mehr, geht es damit weiter.
  assert.equal(parse({ ...data, run: old }).runLost, false);
  assert.equal(parse({ profile: OLD, fremd: 1 }).data.fremd, undefined);
});

test('Zustand: Jeder Stand eines ganzen Streifzugs gilt als gültig', () => {
  const room = LocalRoom.create(plugin, { options: { chapter: 'kanalisation', role: story.roles[2].id }, seats: [{ kind: 'here', name: 'Pip' }], seed: 9 }, {});
  for (let i = 0; i < 3000 && !room.result; i++) {
    assert.ok(soundState(room.state, story), `Zug ${i}, ${room.state.phase}`);
    room.move(0, plugin.ai.choose(room.state, 0, 2));
  }
  assert.ok(room.result && soundState(room.state, story));
});

test('Ersetzen: Rückfallkopie, Tausch zurück, Löschen', (t) => {
  const l = fakeStorage();
  globalThis.window = { localStorage: l };
  t.after(() => { delete globalThis.window; });
  l.setItem('fremd', '1');
  store.set('profile', OLD);
  store.set('tips', { on: false, seen: [] });
  l.setItem('dww.v1.run', '{kaputt');
  assert.deepEqual(Object.keys(store.dump()).sort(), ['profile', 'tips'], 'ein unlesbarer Wert stört den Rest nicht');
  assert.equal(store.previous(), null);
  assert.equal(store.replace({ profile: { ...OLD, runs: 9 } }), true);
  assert.deepEqual(store.dump(), { profile: { ...OLD, runs: 9 } });
  assert.equal(store.previous().profile.runs, 4);
  assert.equal(store.replace(store.previous()), true);
  assert.deepEqual(store.dump(), { profile: OLD, tips: { on: false, seen: [] } });
  assert.equal(store.previous().profile.runs, 9);
  store.clear();
  assert.deepEqual([...l.m.keys()], ['fremd']);
});

test('Ersetzen: Bei vollem Speicher bleibt alles, wie es war', (t) => {
  t.after(() => { delete globalThis.window; });
  const big = { ...OLD, note: 'x'.repeat(2000) };
  // 300: schon die Rückfallkopie passt nicht. 1000: die Kopie passt, die neuen Werte nicht.
  for (const limit of [300, 1000]) {
    const l = fakeStorage(limit);
    globalThis.window = { localStorage: l };
    store.set('profile', OLD);
    const before = [...l.m];
    assert.equal(before.length, 1);
    assert.equal(store.replace({ profile: big }), false);
    assert.deepEqual([...l.m], before);
  }
  globalThis.window = {};
  assert.equal(store.replace({ profile: OLD }), false);
});
