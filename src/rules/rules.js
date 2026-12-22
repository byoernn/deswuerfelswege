// Regelmodul: Stand eines Streifzugs und alle Züge. Rein und ohne Oberfläche.
// Bot, Simulation, Plugin und Oberfläche nutzen dieselben Funktionen.
// Werte kommen aus den Inhalten (src/content), nie aus dem Code.
import { STORIES } from '../content/index.js';
import { stream, pick } from './random.js';
import {
  RuleError, fail, roleOf, face, startFight, place, trick, reroll, endTurn, heal,
  placeError, trickError, reachable, enemyAt, threat, threatAt, FIELDS, INTENTS, ATTACKS, EFFECTS,
} from './fight.js';
import { makeMap, nextChoices, NODE_TYPES } from './map.js';

export { RuleError, placeError, trickError, reachable, enemyAt, threat, threatAt, nextChoices, FIELDS, INTENTS, ATTACKS, EFFECTS, NODE_TYPES };
export const PHASES = ['map', 'fight', 'reward', 'bench', 'won', 'lost', 'abandoned'];
export const BENCH_OPS = ['up', 'sand', 'swap', 'leave'];

export function contentOf(state) {
  return STORIES[state.story];
}

export function chapterOf(state) {
  const c = contentOf(state);
  return c.chapters.find((x) => x.id === state.chapter) || fail('bad_chapter');
}

export function roleTricks(state) {
  return roleOf(contentOf(state), state.role).tricks;
}

/** Neuer Streifzug. options: { story, chapter, role, difficulty, practice, daily }, master: 32-Bit-Startwert. */
export function newRun(options, master) {
  const c = STORIES[options.story] || fail('bad_story');
  const role = roleOf(c, options.role);
  const s = {
    v: 2,
    story: options.story,
    chapter: options.chapter,
    role: role.id,
    difficulty: options.difficulty,
    practice: options.practice,
    daily: options.daily,
    master: master >>> 0,
    hp: role.hp,
    maxHp: role.hp,
    set: role.dice.map((d) => d.map(face)),
    section: 0,
    map: null,
    pos: null,
    trail: [],
    node: null,
    phase: 'map',
    reward: null,
    fight: null,
    fightNo: 0,
    nodes: 0,
    guardians: 0,
    score: 0,
    turns: 0,
  };
  chapterOf(s);
  s.map = makeMap(c, s.master, 0);
  return s;
}

function weightedPick(r, list) {
  let x = r() * list.reduce((sum, o) => sum + o.w, 0);
  for (let i = 0; i < list.length; i++) {
    x -= list[i].w;
    if (x < 0) return i;
  }
  return list.length - 1;
}

/** 3 oder 4 verschiedene Seiten zur Wahl, aus dem Beute-Strom des Kampfes. */
function makeOffers(c, s, type) {
  const r = stream(s.master, 'loot', s.fightNo);
  const pool = [...c.faces.offers];
  const out = [];
  const count = c.story.offers[type] ?? 3;
  while (out.length < count && pool.length) {
    const i = weightedPick(r, pool);
    out.push({ k: pool[i].k, p: pool[i].p });
    pool.splice(i, 1);
  }
  return out;
}

function enterNode(c, s, n, events) {
  const rowNo = s.pos ? s.pos.row + 1 : 0;
  const row = s.map.rows[rowNo];
  if (!row || !nextChoices(s.map, s.pos).includes(n)) fail('bad_node');
  const node = row[n];
  s.pos = { row: rowNo, i: n };
  s.trail.push(n);
  s.node = { type: node.type, row: rowNo, i: n };
  s.nodes += 1;
  s.score += c.story.score.node;
  events.push({ e: 'node', type: node.type, row: rowNo, i: n });
  const sec = chapterOf(s).sections[s.section];
  if (node.type === 'fight' || node.type === 'elite') {
    const list = node.type === 'elite' ? sec.elites : sec.fights;
    const group = list[pick(stream(s.master, 'enc', s.section, rowNo, node.lane), list.length)];
    startFight(c, s, group, sec.scale);
    s.phase = 'fight';
  } else if (node.type === 'guardian') {
    startFight(c, s, sec.guardian, 1);
    s.phase = 'fight';
  } else if (node.type === 'supply') {
    heal(s, Math.ceil(s.maxHp * c.story.healSupply), events);
  } else if (node.type === 'bench') {
    s.phase = 'bench';
  }
}

function winRun(c, s, events) {
  const sc = c.story.score;
  s.score += sc.chapter + s.hp * sc.life + Math.max(0, sc.turnsPar - s.turns) * sc.turnBonus;
  s.phase = 'won';
  events.push({ e: 'won', score: s.score });
}

/** Nach jedem Zug im Kampf: gewonnen oder verloren? */
function checkFight(c, s, events) {
  if (s.hp === 0) {
    s.phase = 'lost';
    s.fight = null;
    events.push({ e: 'lost', score: s.score });
    return;
  }
  if (s.fight.enemies.length > 0) return;
  const type = s.node.type;
  if (type === 'guardian') {
    s.guardians += 1;
    s.score += c.story.score.guardian;
    heal(s, Math.ceil(s.maxHp * c.story.healAfterGuardian), events);
  }
  s.reward = { from: type, offers: makeOffers(c, s, type), chosen: null };
  s.fightNo += 1;
  s.fight = null;
  s.phase = 'reward';
  events.push({ e: 'cleared', type, hp: s.hp });
}

/** Belohnung erledigt: weiter auf dem Weg, nächster Abschnitt oder Streifzug gewonnen. */
function finishNode(c, s, events) {
  s.reward = null;
  s.phase = 'map';
  if (s.node?.type !== 'guardian') return;
  const sections = chapterOf(s).sections;
  if (s.section + 1 >= sections.length) return winRun(c, s, events);
  s.section += 1;
  s.map = makeMap(c, s.master, s.section);
  s.pos = null;
  s.trail = [];
  s.node = null;
  events.push({ e: 'section', section: s.section });
}

function faceAt(s, die, f) {
  return Number.isInteger(die) && Number.isInteger(f) ? s.set[die]?.[f] ?? null : null;
}

function bench(c, s, m, events) {
  if (!BENCH_OPS.includes(m.op)) fail('bad_bench');
  if (m.op === 'up') {
    const fc = faceAt(s, m.die, m.face) || fail('bad_face');
    if (fc.p >= 6) fail('face_max');
    s.set[m.die][m.face] = fc.k === 'empty' ? { k: 'num', p: 1 } : { k: fc.k, p: fc.p + 1 };
  } else if (m.op === 'sand') {
    faceAt(s, m.die, m.face) || fail('bad_face');
    s.set[m.die][m.face] = { k: 'num', p: c.story.sandTo };
  } else if (m.op === 'swap') {
    const [ad, af] = Array.isArray(m.a) ? m.a : [];
    const [bd, bf] = Array.isArray(m.b) ? m.b : [];
    const a = faceAt(s, ad, af);
    const b = faceAt(s, bd, bf);
    if (!a || !b || ad === bd) fail('bad_face');
    s.set[ad][af] = b;
    s.set[bd][bf] = a;
  }
  events.push({ e: 'bench', op: m.op });
  s.phase = 'map';
}

function reward(c, s, m, events) {
  const r = s.reward;
  if (m.k === 'pick') {
    if (!Number.isInteger(m.i) || !r.offers[m.i]) fail('bad_offer');
    r.chosen = m.i;
    return;
  }
  if (m.k === 'skip') {
    heal(s, c.story.healSkip, events);
    return finishNode(c, s, events);
  }
  if (m.k === 'stick') {
    if (r.chosen === null) fail('no_offer');
    faceAt(s, m.die, m.face) || fail('bad_face');
    s.set[m.die][m.face] = { ...r.offers[r.chosen] };
    events.push({ e: 'stick', die: m.die, face: m.face, k: r.offers[r.chosen].k, p: r.offers[r.chosen].p });
    return finishNode(c, s, events);
  }
  fail('bad_move');
}

/**
 * Einen Zug ausführen. Ändert den Eingabestand nicht.
 * Liefert { state, events } oder wirft RuleError.
 */
export function applyMove(state, m) {
  if (!m || typeof m !== 'object') fail('bad_move');
  const c = contentOf(state);
  const s = structuredClone(state);
  const events = [];
  switch (s.phase) {
    case 'map':
      if (m.k !== 'path') fail('bad_phase');
      enterNode(c, s, m.n, events);
      break;
    case 'fight':
      if (m.k === 'place') place(c, s, m, events);
      else if (m.k === 'trick') trick(c, s, m, events);
      else if (m.k === 'reroll') reroll(c, s, events);
      else if (m.k === 'end') endTurn(c, s, events);
      else fail(m.k === 'path' ? 'bad_phase' : 'bad_move');
      checkFight(c, s, events);
      break;
    case 'reward':
      reward(c, s, m, events);
      break;
    case 'bench':
      if (m.k !== 'bench') fail('bad_phase');
      bench(c, s, m, events);
      break;
    default:
      fail('game_over');
  }
  return { state: s, events };
}

/** Alle gültigen Züge im aktuellen Stand (für Bot, Tests und Vorschau). */
export function legalMoves(state) {
  const c = contentOf(state);
  const out = [];
  if (state.phase === 'map') return nextChoices(state.map, state.pos).map((n) => ({ k: 'path', n }));
  if (state.phase === 'reward') {
    state.reward.offers.forEach((_, i) => out.push({ k: 'pick', i }));
    out.push({ k: 'skip' });
    if (state.reward.chosen !== null) state.set.forEach((d, die) => d.forEach((_, f) => out.push({ k: 'stick', die, face: f })));
    return out;
  }
  if (state.phase === 'bench') {
    state.set.forEach((d, die) => d.forEach((fc, f) => {
      if (fc.p < 6) out.push({ k: 'bench', op: 'up', die, face: f });
      out.push({ k: 'bench', op: 'sand', die, face: f });
    }));
    out.push({ k: 'bench', op: 'leave' });
    return out;
  }
  if (state.phase !== 'fight') return [];
  const f = state.fight;
  f.dice.forEach((d, i) => {
    if (d.at !== null) return;
    for (const field of FIELDS) {
      if (field === 'mov') {
        for (const to of reachable(c, f.col, d.p, d.k)) out.push({ k: 'place', d: i, f: field, to });
      } else if (!placeError(c, state, { d: i, f: field })) out.push({ k: 'place', d: i, f: field });
    }
  });
  for (const t of roleOf(c, state.role).tricks) {
    if (t.effect.target === 'column') {
      for (let col = 0; col < c.story.columns; col++) if (!trickError(c, state, { t: t.id, col })) out.push({ k: 'trick', t: t.id, col });
    } else if (!trickError(c, state, { t: t.id })) out.push({ k: 'trick', t: t.id });
  }
  if (f.rerolls > 0 && f.dice.some((d) => d.at === null)) out.push({ k: 'reroll' });
  out.push({ k: 'end' });
  return out;
}
