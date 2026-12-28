// Regelmodul: Stand eines Streifzugs und alle Züge. Rein und ohne Oberfläche.
// Bot, Simulation, Plugin und Oberfläche nutzen dieselben Funktionen.
// Werte kommen aus den Inhalten (src/content), nie aus dem Code.
import { STORIES } from '../content/index.js';
import { stream, pick } from './random.js';
import {
  RuleError, fail, roleOf, enemyDef, face, startFight, place, trick, reroll, endTurn, heal, pips, fieldBonus, trickCost, whirlTargets, whirlHits,
  placeError, trickError, reachable, enemyAt, threat, threatAt, FIELDS, INTENTS, ATTACKS, EFFECTS, TRAITS,
} from './fight.js';
import { makeMap, nextChoices, NODE_TYPES } from './map.js';
import { relic, hard, trait, RELIC_TYPES, HARD_TYPES } from './mods.js';

export {
  RuleError, placeError, trickError, reachable, enemyAt, enemyDef, threat, threatAt, nextChoices, pips, fieldBonus, trickCost, whirlTargets, whirlHits,
  relic, hard, trait, RELIC_TYPES, HARD_TYPES, FIELDS, INTENTS, ATTACKS, EFFECTS, TRAITS, NODE_TYPES,
};
/**
 * Nummer der Regeln für neue Streifzüge. Sie steht in den Optionen und im Stand (`v`).
 * Der Kern baut einen Streifzug aus seiner Zugliste neu auf. Alte Streifzüge ohne Nummer behalten deshalb die Regeln 3.
 * Ab 4: Im ersten Kampf steht ein Gegner vor Pip, und nach dem Endwächter gibt es keine Seite mehr zur Wahl.
 */
export const RULES = 4;

export const PHASES = ['map', 'fight', 'reward', 'bench', 'event', 'won', 'lost', 'abandoned'];
export const BENCH_OPS = ['up', 'sand', 'swap', 'leave'];
export const EVENT_EFFECTS = ['hp', 'healPct', 'maxHp', 'relic', 'loseRelic', 'face', 'upgrade', 'convert', 'fight'];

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

/** Neuer Streifzug. options: { story, chapter, role, difficulty, practice, daily, rules? }, master: 32-Bit-Startwert. */
export function newRun(options, master) {
  const c = STORIES[options.story] || fail('bad_story');
  const role = roleOf(c, options.role);
  const s = {
    v: options.rules ?? 3,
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
    relics: [],
    section: 0,
    map: null,
    pos: null,
    trail: [],
    node: null,
    phase: 'map',
    reward: null,
    event: null,
    benchLeft: 0,
    fight: null,
    fightNo: 0,
    nodes: 0,
    guardians: 0,
    score: 0,
    turns: 0,
    route: [],
  };
  chapterOf(s);
  // Schwierigkeit: weniger Leben, leere Seiten zum Start.
  s.maxHp = Math.max(1, s.maxHp + hard(c, s, 'maxHp'));
  s.hp = s.maxHp;
  // Täglicher Streifzug: Start-Fundstück, Regel „mehr Leben“ und Proviant wirken sofort.
  if (s.daily) {
    s.relics.push(s.daily.relic);
    s.maxHp += relic(c, s, 'maxHp') + (s.daily.life ?? 0);
    s.hp = s.maxHp;
  }
  const r = stream(s.master, 'start');
  for (let i = 0; i < hard(c, s, 'emptyFace'); i++) s.set[pick(r, s.set.length)][pick(r, c.story.faces)] = { k: 'empty', p: 0 };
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

/**
 * 3 oder 4 Seiten zur Wahl, aus dem Beute-Strom des Kampfes. Keine Art kommt doppelt vor.
 * Arten aus dem letzten Angebot sind seltener, passende zum Würfelsatz häufiger (Werte in story.json und faces.json).
 */
function makeOffers(c, s, type, r = stream(s.master, 'loot', s.fightNo)) {
  const have = new Set(s.set.flat().map((f) => f.k));
  const { repeat, match } = c.story.offerWeights;
  let pool = c.faces.offers.map((o) => ({
    ...o,
    w: o.w * (s.lootLast?.includes(o.k) ? repeat : 1) * ((c.faces.match[o.k] || []).some((k) => have.has(k)) ? match : 1),
  }));
  const out = [];
  const count = Math.max(1, (c.story.offers[type] ?? 3) + relic(c, s, 'offers') + hard(c, s, 'offers'));
  while (out.length < count && pool.length) {
    const i = weightedPick(r, pool);
    out.push({ k: pool[i].k, p: pool[i].p });
    const { k } = pool[i];
    pool = pool.filter((o) => o.k !== k);
  }
  s.lootLast = out.map((o) => o.k);
  return out;
}

function enterNode(c, s, n, events) {
  const rowNo = s.pos ? s.pos.row + 1 : 0;
  const row = s.map.rows[rowNo];
  if (!row || !nextChoices(s.map, s.pos).includes(n)) fail('bad_node');
  const node = row[n];
  s.pos = { row: rowNo, i: n };
  s.trail.push(n);
  (s.route ||= []).push(node.type);
  s.node = { type: node.type, row: rowNo, i: n };
  s.nodes += 1;
  s.score += c.story.score.node;
  events.push({ e: 'node', type: node.type, row: rowNo, i: n });
  const sec = chapterOf(s).sections[s.section];
  if (node.type === 'fight' || node.type === 'elite') {
    const list = node.type === 'elite' ? sec.elites : sec.fights;
    const r = stream(s.master, 'enc', s.section, rowNo, node.lane);
    let group = list[pick(r, list.length)];
    const near = (g) => g.some((e) => e.col <= c.story.startColumn && c.story.startColumn < e.col + enemyDef(c, e.id).width);
    if (s.v >= 4 && s.fightNo === 0 && !near(group)) {
      const open = list.filter(near);
      if (open.length) group = open[pick(r, open.length)];
    }
    startFight(c, s, group, sec.scale);
    s.phase = 'fight';
  } else if (node.type === 'guardian') {
    startFight(c, s, sec.guardian, 1);
    s.phase = 'fight';
  } else if (node.type === 'supply') {
    heal(s, Math.ceil(s.maxHp * Math.max(0, c.story.healSupply + relic(c, s, 'supplyHeal') + hard(c, s, 'supplyHeal'))), events);
  } else if (node.type === 'bench') {
    s.phase = 'bench';
    s.benchLeft = 1 + relic(c, s, 'benchExtra');
  } else if (node.type === 'event') {
    const list = chapterOf(s).events;
    s.event = { id: list[pick(stream(s.master, 'event', s.section, rowNo, node.lane), list.length)] };
    s.phase = 'event';
  }
}

/**
 * Ein zufälliges Fundstück, das die Figur noch nicht hat. Liefert die id oder null.
 * Fundstücke für eine Seitenart kommen nur, wenn die Art im Würfelsatz ist.
 */
function gainRelic(c, s, r, events) {
  const free = c.relics.filter((x) => !s.relics.includes(x.id));
  const useful = free.filter((x) => !x.kind || s.set.some((d) => d.some((f) => f.k === x.kind)));
  const pool = useful.length ? useful : free;
  if (!pool.length) return null;
  const x = pool[pick(r, pool.length)];
  s.relics.push(x.id);
  if (x.type === 'maxHp') {
    s.maxHp += x.n;
    s.hp += x.n;
  }
  events.push({ e: 'relic', id: x.id });
  return x.id;
}

function winRun(c, s, events) {
  const sc = c.story.score;
  s.score += sc.chapter + s.hp * sc.life + Math.max(0, sc.turnsPar - s.turns) * sc.turnBonus + s.difficulty * sc.difficulty;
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
    heal(s, Math.ceil(s.maxHp * Math.max(0, c.story.healAfterGuardian + hard(c, s, 'guardianHeal'))), events);
  }
  const after = relic(c, s, 'healAfterFight');
  if (after) heal(s, after, events);
  const gained = c.story.relicAfter.includes(type) ? gainRelic(c, s, stream(s.master, 'relic', s.fightNo), events) : null;
  const last = s.v >= 4 && type === 'guardian' && s.section + 1 >= chapterOf(s).sections.length;
  if (!last) s.reward = { from: type, offers: makeOffers(c, s, type), chosen: null, relic: gained };
  s.fightNo += 1;
  s.pouchLeft = s.fight.pouch;
  s.fight = null;
  s.phase = 'reward';
  events.push({ e: 'cleared', type, hp: s.hp });
  if (last) finishNode(c, s, events); // Eine neue Seite käme hier nie mehr zum Einsatz.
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
    if (c.faces.fixed.includes(fc.k) && fc.k !== 'empty') fail('no_upgrade');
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
  s.benchLeft -= 1;
  if (m.op === 'leave' || s.benchLeft < 1) {
    s.benchLeft = 0;
    s.phase = 'map';
  }
}

/** Kann die Wahl `i` im Ereignis getroffen werden? */
export function eventOptionError(c, s, i) {
  const ev = c.events.find((x) => x.id === s.event?.id) || fail('bad_event');
  const o = ev.options[i];
  if (!Number.isInteger(i) || !o) return 'bad_option';
  if (o.req?.relics && s.relics.length < o.req.relics) return 'need_relic';
  return null;
}

/** Zufällige Seiten des Würfelsatzes, verschieden: [[Würfel, Seite]]. */
function randomFaces(s, r, n, ok) {
  const all = [];
  s.set.forEach((d, i) => d.forEach((f, j) => { if (ok(f)) all.push([i, j]); }));
  const out = [];
  while (out.length < n && all.length) out.push(all.splice(pick(r, all.length), 1)[0]);
  return out;
}

function event(c, s, m, events) {
  if (m.k !== 'event') fail('bad_phase');
  const err = eventOptionError(c, s, m.i);
  if (err) fail(err);
  const ev = c.events.find((x) => x.id === s.event.id);
  const r = stream(s.master, 'eventfx', s.section, s.node.row, m.i);
  events.push({ e: 'event', id: ev.id, option: ev.options[m.i].id });
  s.event = null;
  s.phase = 'map';
  for (const fx of ev.options[m.i].effects) {
    switch (fx.type) {
      case 'hp':
        if (fx.n >= 0) heal(s, fx.n, events);
        else {
          const lost = Math.min(-fx.n, s.hp - 1); // Ein Ereignis verjagt die Figur nie.
          s.hp -= lost;
          events.push({ e: 'hurt', n: lost, blocked: 0, hp: s.hp });
        }
        break;
      case 'healPct': heal(s, Math.ceil(s.maxHp * fx.n), events); break;
      case 'maxHp':
        s.maxHp = Math.max(1, s.maxHp + fx.n);
        s.hp = Math.min(s.hp + Math.max(0, fx.n), s.maxHp);
        events.push({ e: 'maxHp', n: fx.n, maxHp: s.maxHp });
        break;
      case 'relic': for (let i = 0; i < fx.n; i++) gainRelic(c, s, r, events); break;
      case 'loseRelic':
        for (let i = 0; i < fx.n && s.relics.length; i++) {
          const id = s.relics.splice(pick(r, s.relics.length), 1)[0];
          const x = c.relics.find((y) => y.id === id);
          if (x.type === 'maxHp') {
            s.maxHp -= x.n;
            s.hp = Math.min(s.hp, s.maxHp);
          }
          events.push({ e: 'loseRelic', id });
        }
        break;
      case 'upgrade':
        for (const [i, j] of randomFaces(s, r, fx.n, (f) => f.p < 6 && !c.faces.fixed.includes(f.k))) {
          s.set[i][j] = { k: s.set[i][j].k, p: s.set[i][j].p + 1 };
          events.push({ e: 'upgrade', die: i, face: j, p: s.set[i][j].p });
        }
        break;
      case 'convert':
        for (const [i, j] of randomFaces(s, r, fx.n, (f) => f.k === 'num' && f.p >= 2)) {
          s.set[i][j] = { k: fx.k, p: s.set[i][j].p };
          events.push({ e: 'convert', die: i, face: j, k: fx.k });
        }
        break;
      case 'face':
        s.reward = { from: 'event', offers: makeOffers(c, s, 'event', r).slice(0, fx.n), chosen: null, relic: null };
        s.phase = 'reward';
        break;
      case 'fight': {
        const list = chapterOf(s).sections[s.section].fights;
        s.node = { ...s.node, type: 'fight' };
        startFight(c, s, list[pick(r, list.length)], chapterOf(s).sections[s.section].scale);
        s.phase = 'fight';
        break;
      }
      default: fail('bad_effect');
    }
  }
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
    case 'event':
      event(c, s, m, events);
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
  if (state.phase === 'event') {
    return c.events.find((x) => x.id === state.event.id).options
      .map((_, i) => ({ k: 'event', i })).filter((m) => !eventOptionError(c, state, m.i));
  }
  if (state.phase === 'bench') {
    state.set.forEach((d, die) => d.forEach((fc, f) => {
      if (fc.p < 6 && !(c.faces.fixed.includes(fc.k) && fc.k !== 'empty')) out.push({ k: 'bench', op: 'up', die, face: f });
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
      const joker = d.k === 'joker' ? { joker: 6 } : {};
      if (field === 'mov') {
        for (const to of reachable(c, f.col, pips(c, state, d, joker), d.k)) out.push({ k: 'place', d: i, f: field, to, ...joker });
      } else if (!placeError(c, state, { d: i, f: field, ...joker })) out.push({ k: 'place', d: i, f: field, ...joker });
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
