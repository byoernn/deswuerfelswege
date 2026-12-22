// Einstieg der Web-App (Prototyp M2): Lager, Anleitung, Streifzug durch Kapitel 1.
// Ein Streifzug ist eine lokale Partie über den TrueGames-Kern (LocalRoom, 1 Sitz „Hier“).
// Der Bildschirm im Streifzug folgt der Phase des Stands: Weg, Kampf, Beute, Werkbank, Ende.
import { t, setCatalog, pickLang, currentLang } from '../i18n/i18n.js';
import { createCore } from '../../vendor/truegames-core/client/index.js';
import plugin from '../plugin/index.js';
import { contentOf, chapterOf, placeError, trickError, enemyAt, threatAt, roleTricks, nextChoices } from '../rules/rules.js';
import { pip, enemy as enemyArt, die as dieArt, icon, storeroom } from './art.js';
import { store } from './store.js';

const app = document.getElementById('app');
const live = document.getElementById('live');
const core = createCore({ plugin });
const HOLD_MS = 400;
const NODE_ICON = { fight: 'fight', elite: 'elite', bench: 'hammer', supply: 'bread', guardian: 'crown' };
const ROUTE = { map: '#/zug/weg', fight: '#/zug/kampf', reward: '#/zug/knoten', bench: '#/zug/knoten', won: '#/zug/ende', lost: '#/zug/ende', abandoned: '#/zug/ende' };

let settings = store.get('settings', { vibrate: true });
let room = null;
// Zustand der Oberfläche, nicht des Spiels.
const ui = { sel: null, targeting: null, msg: '', prev: null, menu: false, showSet: false, pickFace: null, benchOp: 'up', benchSel: [] };

// ---------- Hilfen ----------

function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === false || v == null) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (k === 'style') el.style.cssText = v; // CSSOM, erlaubt unter CSP style-src 'self'
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat()) if (c != null && c !== false) el.append(c.nodeType ? c : String(c));
  return el;
}

/** SVG-Text aus art.js als Element. Die Texte sind fest im Code, nie aus Eingaben. */
function raw(svgText) {
  const span = document.createElement('span');
  span.className = 'art';
  span.innerHTML = svgText;
  return span;
}

function bar(value, max, cls) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (100 * value) / max)) : 0;
  return h('div', { class: `bar ${cls}` }, h('div', { class: 'fill', style: `width:${pct}%` }));
}

function announce(text) {
  live.textContent = '';
  setTimeout(() => { live.textContent = text; }, 20);
}

function vibrate() {
  if (settings.vibrate && navigator.vibrate) navigator.vibrate(10);
}

const enemyName = (id) => t(`enemy.${id}`);
const faceName = (f) => t('face.label', { name: t(`face.${f.k}`), p: f.p });
const errText = (code) => {
  const key = `err.${code}`;
  const text = t(key);
  return text === key ? t('err.other') : text;
};

function setMsg(text) {
  ui.msg = text;
  const el = document.getElementById('msg');
  if (el) el.textContent = text;
}

/** Eine Würfelseite als Knopf oder Bild. */
function faceTile(f, attrs = {}) {
  return h(attrs.onclick ? 'button' : 'span', { class: 'face', 'aria-label': `${faceName(f)}. ${t(`face.${f.k}.desc`)}`, title: t(`face.${f.k}.desc`), ...attrs }, raw(dieArt(f.p, { kind: f.k })));
}

// ---------- Sprache und Routen ----------

async function loadLang(code) {
  const res = await fetch(new URL(`../i18n/${code}.json`, import.meta.url));
  setCatalog(code, await res.json());
  document.documentElement.lang = code;
  document.title = t('app.title');
}

function go(hash) {
  if (location.hash === hash) render();
  else location.hash = hash;
}

function render() {
  const route = location.hash || '#/';
  document.body.classList.toggle('in-fight', route === '#/zug/kampf');
  if (route === '#/anleitung') return renderRules();
  if (route.startsWith('#/zug')) {
    if (!room && !restore()) return go('#/');
    return renderRun();
  }
  return renderStart();
}

/** Bildschirm passend zur Phase; die Route folgt ohne neuen Eintrag im Verlauf. */
function renderRun() {
  const s = room.state;
  const want = ROUTE[s.phase] || '#/zug/weg';
  if (location.hash !== want) history.replaceState(null, '', want);
  document.body.classList.toggle('in-fight', want === '#/zug/kampf');
  if (s.phase === 'fight') return renderFight();
  if (s.phase === 'map') return renderMap();
  if (s.phase === 'reward') return renderReward();
  if (s.phase === 'bench') return renderBench();
  return renderEnd();
}

// ---------- Streifzug ----------

function save() {
  if (!room) return;
  if (room.result) store.remove('run');
  else store.set('run', room.snapshot());
}

function recordResult() {
  const s = room.state;
  const p = store.get('profile', { best: {}, runs: 0, won: 0 });
  p.runs += 1;
  if (s.phase === 'won') p.won += 1;
  p.best[s.chapter] = Math.max(p.best[s.chapter] || 0, s.score);
  store.set('profile', p);
}

function attach(r) {
  room?.close();
  room = r;
  Object.assign(ui, { sel: null, targeting: null, msg: '', menu: false, showSet: false, pickFace: null, benchSel: [] });
  room.on('moved', onMoved);
  room.on('undone', () => {
    ui.sel = null;
    save();
    renderRun();
  });
  room.on('resigned', () => {
    recordResult();
    save();
    renderRun();
  });
}

async function startRun() {
  store.remove('run');
  attach(await core.createRoom({ options: { chapter: 'schenke', role: 'nadelfechter' }, seats: [{ kind: 'here', name: 'Pip' }] }));
  save();
  go('#/zug/weg');
}

function restore() {
  const snap = store.get('run', null);
  if (!snap) return false;
  try {
    attach(core.restoreRoom(snap));
    return true;
  } catch {
    store.remove('run');
    return false;
  }
}

function act(move) {
  if (!room || room.result) return;
  ui.prev = room.state;
  const err = room.move(0, move);
  if (err) setMsg(errText(err));
}

function onMoved({ move, events }) {
  ui.sel = null;
  ui.targeting = null;
  if (move.k !== 'pick') ui.pickFace = null;
  if (move.k === 'bench') ui.benchSel = [];
  if (events.some((e) => e.e === 'won' || e.e === 'lost')) recordResult();
  save();
  if (move.k === 'place') vibrate();
  const lines = events.map(logLine).filter(Boolean);
  ui.msg = lines.slice(-4).join(' · ');
  renderRun();
  if (room.state.phase === 'fight' && ui.prev?.phase === 'fight') showFloats(events, move.k === 'end');
  if (lines.length) announce(lines.join('. '));
  if (events.some((e) => e.e === 'turn') || (room.state.phase === 'fight' && ui.prev?.phase !== 'fight')) setTimeout(announceTurn, 600);
}

function announceTurn() {
  const f = room?.state.fight;
  if (!f || room.state.phase !== 'fight') return;
  announce(t('log.turn', { n: f.turn, dice: f.dice.map((d) => d.p).join(', ') }));
}

function logLine(e) {
  const name = e.id ? enemyName(e.id) : '';
  switch (e.e) {
    case 'hit': return e.blocked && e.n === e.blocked ? t('log.blocked', { name, n: e.blocked }) : t('log.hit', { name, n: e.n - e.blocked });
    case 'flee': return t('log.flee', { name });
    case 'hurt': return e.n - e.blocked > 0 ? t('log.hurt', { n: e.n - e.blocked }) : t('log.saved', { n: e.blocked });
    case 'miss': return t('log.miss', { name });
    case 'heal': return e.n > 0 ? t('log.heal', { n: e.n }) : null;
    case 'block': return t('log.block', { n: e.n });
    case 'pouch': return t('log.pouch', { n: e.n });
    case 'poison': return t('log.poison', { name, n: e.n });
    case 'act': return e.k === 'armor' ? t('log.armor', { name }) : e.k === 'lurk' ? t('log.lurk', { name }) : e.k === 'web' ? t('log.web', { name }) : null;
    case 'trick': return t(`trick.${e.t}`);
    case 'section': return t('log.section', { section: t(`section.${chapterOf(room.state).sections[e.section].id}`) });
    default: return null;
  }
}

/** Schwebende Zahlen über den Spalten. Beim Gegnerzug nacheinander. */
function showFloats(events, staggered) {
  const pipCol = room.state.fight?.col ?? 1;
  let i = 0;
  for (const e of events) {
    let col = null;
    let text = null;
    let cls = '';
    if (e.e === 'hit') { col = e.col; text = `−${e.n - e.blocked}`; cls = 'dmg'; }
    else if (e.e === 'flee') { col = e.col; text = t('log.flee', { name: enemyName(e.id) }); cls = 'flee'; }
    else if (e.e === 'hurt') { col = pipCol; text = e.n - e.blocked > 0 ? `−${e.n - e.blocked}` : `⛉ ${e.blocked}`; cls = 'hurt'; }
    else if (e.e === 'miss') { col = e.col; text = '∅'; cls = 'miss'; }
    else if (e.e === 'heal' && e.n > 0) { col = pipCol; text = `+${e.n}`; cls = 'heal'; }
    else if (e.e === 'block') { col = pipCol; text = `+${e.n}`; cls = 'guard'; }
    else if (e.e === 'poison') { col = e.col; text = `+${e.n}`; cls = 'poison'; }
    if (col == null) continue;
    const delay = staggered ? i++ * 280 : 0;
    setTimeout(() => {
      const host = document.querySelector(`.col[data-col="${col}"]`);
      if (!host) return;
      const fl = h('div', { class: `float ${cls}` }, text);
      host.append(fl);
      if (cls === 'hurt') document.querySelector(`.pipslot[data-col="${col}"]`)?.classList.add('shake');
      setTimeout(() => fl.remove(), 1300);
    }, delay);
  }
}

// ---------- Lager (Start) und Anleitung ----------

function renderStart() {
  const saved = store.get('run', null);
  const profile = store.get('profile', null);
  app.replaceChildren(h('div', { class: 'start' },
    h('div', { class: 'scene-wrap' }, raw(storeroom())),
    h('h1', {}, t('app.title')),
    h('p', { class: 'story' }, t('app.story')),
    h('p', { class: 'tag' }, t('app.tagline')),
    h('p', { class: 'intro' }, t('start.intro')),
    profile?.runs ? h('p', { class: 'best' }, t('start.best', { n: profile.best.schenke || 0 }), h('br', {}), t('start.runs', { n: profile.runs, won: profile.won })) : null,
    h('div', { class: 'menu' },
      saved && h('button', { class: 'btn primary', onclick: () => go('#/zug/weg') }, t('start.continue')),
      h('button', { class: `btn${saved ? '' : ' primary'}`, onclick: startRun }, t('start.new')),
      h('a', { class: 'btn', href: '#/anleitung' }, t('start.rules')),
      h('div', { class: 'row' },
        h('button', { class: 'btn small', onclick: toggleLang }, t('start.lang')),
        h('button', { class: 'btn small', onclick: toggleVibrate }, t(settings.vibrate ? 'start.vibrate.on' : 'start.vibrate.off')))),
    h('p', { class: 'proto' }, t('app.proto'))));
}

async function toggleLang() {
  const next = currentLang() === 'de' ? 'en' : 'de';
  store.set('lang', next);
  await loadLang(next);
  render();
}

function toggleVibrate() {
  settings = { ...settings, vibrate: !settings.vibrate };
  store.set('settings', settings);
  render();
}

function renderRules() {
  app.replaceChildren(h('div', { class: 'page' },
    h('h1', {}, t('rules.title')),
    h('ol', {}, [1, 2, 3, 4, 5, 6, 7, 8].map((n) => h('li', {}, t(`rules.${n}`)))),
    h('p', { class: 'keys' }, t('rules.keys')),
    h('h2', {}, t('map.title')),
    h('ul', { class: 'intents' }, ['fight', 'elite', 'bench', 'supply', 'guardian'].map((k) => h('li', {}, raw(icon(NODE_ICON[k])), h('b', {}, t(`node.${k}`)), ' ', t(`node.desc.${k}`)))),
    h('h2', {}, t('intent.strike'), ' · ', t('intent.aim'), ' · …'),
    h('ul', { class: 'intents' }, ['strike', 'aim', 'sweep', 'side', 'armor', 'lurk', 'web'].map((k) => h('li', {}, raw(icon(k)), h('b', {}, t(`intent.${k}`)), ' ', t(`intent.desc.${k}`)))),
    h('h2', {}, t('set.title')),
    h('ul', { class: 'faces-legend' }, ['poison', 'spark', 'anchor', 'jump', 'patch', 'double', 'sweep'].map((k) => h('li', {}, faceTile({ k, p: 3 }), h('span', {}, h('b', {}, t(`face.${k}`)), ' ', t(`face.${k}.desc`))))),
    h('a', { class: 'btn primary', href: '#/' }, t('rules.back'))));
}

// ---------- Kopfzeile, Menü, Würfelsatz ----------

function topbar(s, extra = null) {
  const sec = chapterOf(s).sections[s.section];
  const life = h('div', { class: 'stat life', role: 'img', 'aria-label': t('fight.life', { hp: s.hp, max: s.maxHp }) }, raw(icon('heart')), h('b', {}, `${s.hp}/${s.maxHp}`), bar(s.hp, s.maxHp, 'hp'));
  const where = h('div', { class: 'stat where' }, t('run.where', { section: t(`section.${sec.id}`), n: s.section + 1, total: chapterOf(s).sections.length }), extra ? h('br', {}) : null, extra);
  const home = h('button', { class: 'iconbtn', 'aria-label': t('fight.home'), onclick: () => { ui.menu = true; renderRun(); } }, raw(icon('home')));
  return { life, where, home };
}

function menuOverlay() {
  if (!ui.menu || room.result) return null;
  return h('div', { class: 'overlay' }, h('div', { class: 'card', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('menu.title') },
    h('h2', {}, t('menu.title')),
    h('button', { class: 'btn primary', autofocus: true, onclick: () => { ui.menu = false; renderRun(); } }, t('menu.resume')),
    h('button', { class: 'btn', onclick: () => { ui.menu = false; go('#/'); } }, t('menu.home')),
    h('button', { class: 'btn danger', onclick: () => { ui.menu = false; room.resign(0); } }, t('menu.abandon'))));
}

/** Würfelsatz als Raster: 5 Würfel, je 6 Seiten. onFace: (Würfel, Seite) → Klick; mark: (Würfel, Seite) → Klasse. */
function setGrid(set, { onFace, mark } = {}) {
  return h('div', { class: 'setgrid', role: onFace ? 'group' : null }, set.map((d, i) => h('div', { class: 'setrow' },
    h('span', { class: 'setlabel' }, String(i + 1)),
    d.map((f, j) => faceTile(f, {
      class: `face${mark ? ` ${mark(i, j)}` : ''}`,
      onclick: onFace ? () => onFace(i, j) : null,
      'aria-label': `${t('set.die', { n: i + 1 })}: ${faceName(f)}. ${t(`face.${f.k}.desc`)}`,
    })))));
}

function setOverlay(s) {
  if (!ui.showSet) return null;
  return h('div', { class: 'overlay' }, h('div', { class: 'card wide', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('set.title') },
    h('h2', {}, t('set.title')),
    setGrid(s.set),
    h('button', { class: 'btn primary', autofocus: true, onclick: () => { ui.showSet = false; renderRun(); } }, t('map.close'))));
}

// ---------- Weg ----------

function renderMap() {
  const s = room.state;
  const c = contentOf(s);
  const { life, where, home } = topbar(s);
  const rows = s.map.rows;
  const lanes = c.story.map.lanes;
  const choices = new Set(nextChoices(s.map, s.pos));
  const nextRow = s.pos ? s.pos.row + 1 : 0;
  const pos = (row, lane) => ({ x: ((lane + 0.5) / lanes) * 100, y: 100 - ((row + 0.5) / rows.length) * 100 });
  const onTrail = (row, i) => s.trail[row] === i;
  // Linien als SVG; Knoten als Knöpfe darüber.
  let lines = '';
  rows.forEach((nodes, row) => nodes.forEach((n, i) => {
    for (const j of n.next) {
      const a = pos(row, n.lane);
      const b = pos(row + 1, rows[row + 1][j].lane);
      const walked = onTrail(row, i) && onTrail(row + 1, j);
      const open = onTrail(row, i) && row + 1 === nextRow;
      lines += `<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" class="${walked ? 'walked' : open ? 'open' : ''}"/>`;
    }
  }));
  const nodes = [];
  rows.forEach((row, r) => row.forEach((n, i) => {
    const p = pos(r, n.lane);
    const can = r === nextRow && choices.has(i);
    const state = onTrail(r, i) ? 'done' : can ? 'can' : r < nextRow ? 'past' : 'later';
    nodes.push(h('button', {
      class: `node t-${n.type} ${state}`,
      'data-row': r,
      'data-n': i,
      style: `left:${p.x}%;top:${p.y}%`,
      disabled: !can,
      'aria-label': `${t(`node.${n.type}`)}. ${t(`node.desc.${n.type}`)}`,
      title: t(`node.desc.${n.type}`),
      onclick: can ? () => act({ k: 'path', n: i }) : null,
    }, raw(icon(NODE_ICON[n.type]))));
  }));
  const legend = h('ul', { class: 'legend' }, ['fight', 'elite', 'bench', 'supply', 'guardian'].map((k) => h('li', {}, h('span', { class: `dot t-${k}` }, raw(icon(NODE_ICON[k]))), t(`node.${k}`))));
  app.replaceChildren(h('div', { class: 'run map-screen' },
    h('header', { class: 'top' }, life, where, home),
    h('h2', { class: 'title' }, t('map.title')),
    h('div', { class: 'msg', id: 'msg', 'aria-hidden': 'true' }, ui.msg || t('map.pick')),
    h('div', { class: 'mapbox' }, raw(`<svg class="maplines" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${lines}</svg>`), nodes),
    legend,
    h('button', { class: 'btn small', onclick: () => { ui.showSet = true; renderRun(); } }, raw(icon('dice')), ' ', t('map.set')),
    setOverlay(s),
    menuOverlay()));
  ui.msg = '';
  app.querySelector('[autofocus]')?.focus();
}

// ---------- Beute ----------

function renderReward() {
  const s = room.state;
  const c = contentOf(s);
  const r = s.reward;
  const { life, where, home } = topbar(s);
  let body;
  if (r.chosen === null || ui.pickFace === 'offers') {
    body = [
      h('h2', { class: 'title' }, t('reward.title')),
      h('p', { class: 'lead' }, t('reward.text')),
      h('div', { class: 'offers' }, r.offers.map((o, i) => h('button', { class: `offer${r.chosen === i ? ' sel' : ''}`, onclick: () => { ui.pickFace = null; act({ k: 'pick', i }); } },
        raw(dieArt(o.p, { kind: o.k })),
        h('b', {}, faceName(o)),
        h('small', {}, t(`face.${o.k}.desc`))))),
      h('button', { class: 'btn', onclick: () => act({ k: 'skip' }) }, t('reward.skip', { n: c.story.healSkip })),
    ];
  } else {
    const o = r.offers[r.chosen];
    const target = Array.isArray(ui.pickFace) ? ui.pickFace : null;
    const from = target ? s.set[target[0]][target[1]] : null;
    body = [
      h('h2', { class: 'title' }, t('reward.where')),
      h('div', { class: 'chosen' }, faceTile(o), h('span', {}, h('b', {}, faceName(o)), h('br', {}), t(`face.${o.k}.desc`))),
      h('p', { class: 'lead', id: 'msg' }, target ? t('reward.preview', { from: faceName(from), to: faceName(o) }) : t('reward.where.text')),
      setGrid(s.set, {
        onFace: (die, f) => { ui.pickFace = [die, f]; renderRun(); },
        mark: (die, f) => (target && target[0] === die && target[1] === f ? 'sel' : ''),
      }),
      h('div', { class: 'row2' },
        h('button', { class: 'btn', onclick: () => { ui.pickFace = 'offers'; renderRun(); } }, t('reward.back')),
        h('button', { class: 'btn primary', disabled: !target, onclick: () => act({ k: 'stick', die: target[0], face: target[1] }) }, t('reward.stick'))),
    ];
  }
  app.replaceChildren(h('div', { class: 'run reward-screen' }, h('header', { class: 'top' }, life, where, home), body, menuOverlay()));
}

// ---------- Werkbank ----------

function renderBench() {
  const s = room.state;
  const c = contentOf(s);
  const { life, where, home } = topbar(s);
  const op = ui.benchOp;
  const sel = ui.benchSel;
  const need = op === 'swap' ? 2 : 1;
  const ready = sel.length === need;
  const pickFace = (die, f) => {
    const i = sel.findIndex(([d, x]) => d === die && x === f);
    if (i >= 0) sel.splice(i, 1);
    else if (op === 'swap') {
      if (sel.length === 2) sel.shift();
      sel.push([die, f]);
    } else sel.splice(0, sel.length, [die, f]);
    renderRun();
  };
  const run = () => {
    if (op === 'swap') act({ k: 'bench', op, a: sel[0], b: sel[1] });
    else act({ k: 'bench', op, die: sel[0][0], face: sel[0][1] });
  };
  let preview = '';
  if (ready && op !== 'swap') {
    const f = s.set[sel[0][0]][sel[0][1]];
    const to = op === 'up' ? { k: f.k === 'empty' ? 'num' : f.k, p: Math.min(6, f.p + 1) } : { k: 'num', p: c.story.sandTo };
    preview = t('reward.preview', { from: faceName(f), to: faceName(to) });
  }
  app.replaceChildren(h('div', { class: 'run bench-screen' },
    h('header', { class: 'top' }, life, where, home),
    h('h2', { class: 'title' }, raw(icon('hammer')), ' ', t('bench.title')),
    h('p', { class: 'lead' }, t('bench.text')),
    h('div', { class: 'tabs', role: 'tablist' }, ['up', 'sand', 'swap'].map((k) => h('button', {
      class: `tab${op === k ? ' sel' : ''}`, role: 'tab', 'aria-selected': op === k ? 'true' : 'false',
      onclick: () => { ui.benchOp = k; ui.benchSel = []; renderRun(); },
    }, t(`bench.${k}`)))),
    h('p', { class: 'lead small', id: 'msg' }, ui.msg || preview || t(`bench.${op}.desc`, { n: c.story.sandTo })),
    setGrid(s.set, { onFace: pickFace, mark: (die, f) => (sel.some(([d, x]) => d === die && x === f) ? 'sel' : '') }),
    h('button', { class: 'btn primary', disabled: !ready, onclick: run }, t('bench.do')),
    h('button', { class: 'btn', onclick: () => act({ k: 'bench', op: 'leave' }) }, t('bench.leave')),
    menuOverlay()));
  ui.msg = '';
}

// ---------- Ende ----------

function renderEnd() {
  const s = room.state;
  const key = { won: 'over.won', lost: 'over.lost', abandoned: 'over.abandoned' }[s.phase];
  app.replaceChildren(h('div', { class: 'start over-screen' },
    h('div', { class: 'hero small' }, raw(pip())),
    h('h1', {}, t(key)),
    s.phase !== 'abandoned' ? h('p', { class: 'intro' }, t(`${key}.text`)) : null,
    h('p', { class: 'score' }, t('over.score', { n: s.score })),
    h('p', { class: 'tag' }, t('over.stats', { nodes: s.nodes, guardians: s.guardians, turns: s.turns })),
    setGrid(s.set),
    h('div', { class: 'menu' },
      h('button', { class: 'btn primary', autofocus: true, onclick: startRun }, t('over.again')),
      h('button', { class: 'btn', onclick: () => { room.close(); room = null; go('#/'); } }, t('over.home')))));
  app.querySelector('[autofocus]')?.focus();
}

// ---------- Kampf ----------

function intentChip(e) {
  const { k, n } = e.intent;
  const value = n != null ? n * (e.lurk && ['strike', 'aim', 'sweep', 'side'].includes(k) ? 2 : 1) : null;
  const label = `${t(`intent.${k}`)}${value != null ? ` ${value}` : ''}. ${t(`intent.desc.${k}`)}`;
  return h('div', { class: `intent k-${k}${e.lurk ? ' lurking' : ''}`, role: 'img', 'aria-label': label, title: label },
    raw(icon(k)), value != null ? h('b', {}, String(value)) : null, e.lurk ? h('small', {}, '×2') : null);
}

function enemyInfo(e) {
  const def = contentOf(room.state).enemies.find((x) => x.id === e.id);
  const pattern = def.pattern.map((p) => `${t(`intent.${p.k}`)}${p.n != null ? ` ${Math.round(p.n * e.scale)}` : ''}`).join(' → ');
  setMsg(t('enemy.info', { name: enemyName(e.id), hp: e.hp, max: e.max, pattern }));
}

function renderArena(s, c, f) {
  const cells = [];
  for (let col = 0; col < c.story.columns; col++) {
    const e = enemyAt(f, col);
    const targetable = ui.targeting && e;
    cells.push(h('div', {
      class: `col${f.col === col ? ' here' : ''}${targetable ? ' target' : ''}`,
      'data-col': col,
      style: `grid-column:${col + 1};grid-row:1 / 4`,
      onclick: targetable ? () => act({ k: 'trick', t: ui.targeting, col }) : null,
      role: targetable ? 'button' : null,
      tabindex: targetable ? '0' : null,
      'aria-label': targetable ? `${t(`col.${col}`)}: ${enemyName(e.id)}` : null,
    }));
    const danger = threatAt(f, col);
    cells.push(h('div', { class: `danger${danger > 0 ? ' on' : ''}`, style: `grid-column:${col + 1};grid-row:2`, 'aria-label': `${t(`col.${col}`)}: −${danger}` }, danger > 0 ? `−${danger}` : '·'));
    cells.push(h('div', { class: 'pipslot', 'data-col': col, style: `grid-column:${col + 1};grid-row:3` }, f.col === col ? raw(pip()) : null));
  }
  for (const e of f.enemies) {
    cells.push(h('div', { class: `foe w${e.w}`, style: `grid-column:${e.col + 1} / span ${e.w};grid-row:1` },
      intentChip(e),
      h('button', {
        class: 'enemy',
        onclick: (ev) => {
          ev.stopPropagation();
          if (ui.targeting) act({ k: 'trick', t: ui.targeting, col: e.col });
          else enemyInfo(e);
        },
      },
      raw(enemyArt(e.id, e.w)),
      h('span', { class: 'ename' }, enemyName(e.id)),
      bar(e.hp, e.max, 'ehp'),
      h('span', { class: 'enum' }, `${e.hp}/${e.max}`,
        e.block > 0 ? h('span', { class: 'eblock' }, raw(icon('shield')), String(e.block)) : null,
        e.poison > 0 ? h('span', { class: 'epoison' }, '☠', String(e.poison)) : null))));
  }
  return h('section', { class: 'arena', 'aria-label': t(`node.${s.node.type}`) }, cells);
}

function renderTray(f) {
  const dice = f.dice.map((d, i) => {
    const used = d.at !== null;
    const label = used ? t('die.used', { i: i + 1, field: t(`field.${d.at}`) }) : `${t(d.trapped ? 'die.trapped' : 'die.label', { i: i + 1, p: d.p })}${d.k !== 'num' ? `, ${t(`face.${d.k}`)}` : ''}`;
    return h('button', {
      class: `die${used ? ' used' : ''}${ui.sel === i ? ' sel' : ''}${d.trapped ? ' trapped' : ''}`,
      'data-die': i,
      'aria-label': label,
      'aria-pressed': ui.sel === i ? 'true' : 'false',
      disabled: used,
      onpointerdown: used ? null : (ev) => onDiePointer(ev, i),
      onkeydown: (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); select(ui.sel === i ? null : i); } },
    }, raw(dieArt(d.p, { trapped: d.trapped, kind: d.k })));
  });
  const trayLeft = f.dice.some((d) => d.at === null);
  return h('section', { class: 'tray', 'aria-label': t('tray.label') },
    h('div', { class: 'dice' }, dice),
    h('div', { class: 'tools' },
      h('button', { class: 'tool', disabled: !(f.rerolls > 0 && trayLeft), onclick: () => act({ k: 'reroll' }), 'aria-label': t('tray.reroll', { n: f.rerolls }) }, raw(icon('reroll')), h('span', {}, t('tray.reroll', { n: f.rerolls }))),
      h('button', { class: 'tool', disabled: !room.canUndo(), onclick: () => room.undo(), 'aria-label': t('tray.undo') }, raw(icon('undo')), h('span', {}, t('tray.undo')))));
}

function fieldButton(name, iconName, extra = null) {
  return h('button', { class: `field f-${name}`, 'data-f': name, onclick: (ev) => onFieldTap(ev.currentTarget) },
    raw(icon(iconName)), h('span', { class: 'fname' }, t(`field.${name}`)), extra);
}

function renderFields(s, c, f) {
  const movs = [];
  for (let col = 0; col < c.story.columns; col++) {
    movs.push(h('button', {
      class: `field f-mov${col === f.col ? ' here' : ''}`, 'data-f': 'mov', 'data-to': col,
      'aria-label': `${t('field.mov')}: ${t(`col.${col}`)}`,
      disabled: col === f.col,
      onclick: (ev) => onFieldTap(ev.currentTarget),
    }, col < f.col ? raw(icon('left')) : col > f.col ? raw(icon('right')) : raw(icon('paws')), h('span', { class: 'fname' }, col === f.col ? t('mov.here') : t(`col.${col}`))));
  }
  return h('section', { class: 'fields' },
    fieldButton('atk', 'needle', f.mult > 1 ? h('small', { class: 'mult' }, `×${f.mult}`) : null),
    fieldButton('def', 'shield', f.anchor > 0 ? h('small', { class: 'mult' }, `⚓ ${f.anchor}`) : null),
    fieldButton('trick', 'pouch', h('span', { class: 'pouch' }, bar(f.pouch, c.story.pouchMax, 'pbar'), h('small', {}, t('field.pouch', { n: f.pouch, max: c.story.pouchMax })))),
    h('div', { class: 'movrow', role: 'group', 'aria-label': t('field.mov') }, movs));
}

function renderTricks(s, f) {
  return h('section', { class: 'tricks' }, roleTricks(s).map((tr) => {
    const err = trickError(contentOf(s), s, { t: tr.id, col: tr.effect.target === 'column' ? -1 : undefined });
    const ok = !err || (err === 'no_target' && f.pouch >= tr.cost && f.enemies.length > 0);
    return h('button', {
      class: `trick${ok ? ' ready' : ''}${ui.targeting === tr.id ? ' active' : ''}`,
      'aria-label': `${t(`trick.${tr.id}`)}, ${tr.cost}: ${t(`trick.${tr.id}.desc`)}`,
      title: t(`trick.${tr.id}.desc`),
      onclick: () => onTrick(tr, err),
    }, h('b', {}, t(`trick.${tr.id}`)), h('span', { class: 'cost' }, raw(icon('pouch')), String(tr.cost)));
  }));
}

function renderEndButton() {
  const btn = h('button', { class: 'end' }, h('span', { class: 'holdfill' }), h('span', { class: 'label' }, t('end')));
  let timer = null;
  const trayLeft = () => room.state.fight?.dice.some((d) => d.at === null);
  btn.addEventListener('pointerdown', () => {
    if (!trayLeft()) return;
    btn.classList.add('holding');
    timer = setTimeout(() => { timer = null; act({ k: 'end' }); }, HOLD_MS);
  });
  const cancel = () => {
    if (!timer) return;
    clearTimeout(timer);
    timer = null;
    btn.classList.remove('holding');
    setMsg(t('end.hold'));
  };
  for (const type of ['pointerup', 'pointerleave', 'pointercancel']) btn.addEventListener(type, cancel);
  btn.addEventListener('click', (ev) => { if (ev.detail === 0 || !trayLeft()) act({ k: 'end' }); });
  return btn;
}

function renderFight() {
  const s = room.state;
  const c = contentOf(s);
  const f = s.fight;
  const guard = h('div', { class: `stat guard${f.block ? ' on' : ''}`, role: 'img', 'aria-label': t('fight.block', { n: f.block }) }, raw(icon('shield')), h('b', {}, String(f.block)));
  const { life, where, home } = topbar(s, t('fight.turn', { n: f.turn }));
  const msg = ui.targeting
    ? t('trick.pick', { name: t(`trick.${ui.targeting}`) })
    : ui.msg || (f.mult > 1 ? t('trick.active', { n: f.mult }) : '');
  app.replaceChildren(h('div', { class: 'fight' },
    h('header', { class: 'top' }, life, guard, where, home),
    renderArena(s, c, f),
    h('div', { class: 'msg', id: 'msg', 'aria-hidden': 'true' }, msg),
    renderTray(f),
    renderFields(s, c, f),
    renderTricks(s, f),
    renderEndButton(),
    menuOverlay()));
  ui.msg = '';
  if (ui.sel !== null) markFields(ui.sel);
  app.querySelector('[autofocus]')?.focus();
}

// ---------- Würfel wählen, ziehen, ablegen ----------

function moveFor(i, el) {
  const m = { k: 'place', d: i, f: el.dataset.f };
  if (m.f === 'mov') m.to = Number(el.dataset.to);
  return m;
}

/** Felder einfärben: nimmt das Feld den Würfel an? Ohne neu zu zeichnen (Ziehen läuft weiter). */
function markFields(i) {
  const s = room.state;
  const c = contentOf(s);
  for (const el of app.querySelectorAll('.field')) {
    el.classList.remove('ok', 'no');
    if (i === null || el.disabled) continue;
    el.classList.add(placeError(c, s, moveFor(i, el)) ? 'no' : 'ok');
  }
  for (const el of app.querySelectorAll('.die')) el.classList.toggle('sel', Number(el.dataset.die) === i);
}

function select(i) {
  ui.sel = i;
  ui.targeting = null;
  markFields(i);
  const d = i === null ? null : room.state.fight.dice[i];
  setMsg(d && d.k !== 'num' ? `${faceName(d)}: ${t(`face.${d.k}.desc`)}` : '');
}

function previewText(i, el) {
  const s = room.state;
  const c = contentOf(s);
  const f = s.fight;
  const m = moveFor(i, el);
  const err = placeError(c, s, m);
  if (err) return errText(err);
  const d = f.dice[i];
  const times = d.k === 'double' ? 2 : 1;
  if (m.f === 'atk') {
    if (d.k === 'sweep') return f.enemies.map((e) => t('preview.atk', { name: enemyName(e.id), from: e.hp, to: Math.max(0, e.hp - Math.max(0, Math.ceil((d.p * f.mult) / 2) * times - e.block)) })).join(' · ');
    const e = enemyAt(f, f.col);
    const dmg = Math.max(0, d.p * f.mult + d.p * (times - 1) - e.block);
    return t('preview.atk', { name: enemyName(e.id), from: e.hp, to: Math.max(0, e.hp - dmg) });
  }
  if (m.f === 'def') {
    if (d.k === 'patch') return t('log.heal', { n: Math.min(d.p * times, s.maxHp - s.hp) });
    return t('preview.def', { from: f.block, to: f.block + d.p * times });
  }
  if (m.f === 'mov') return t('preview.mov', { col: t(`col.${m.to}`), n: threatAt(f, m.to) });
  return t('preview.trick', { from: f.pouch, to: Math.min(c.story.pouchMax, f.pouch + d.p * times * (d.k === 'spark' ? 2 : 1)) });
}

function onFieldTap(el) {
  if (ui.sel === null) return;
  act(moveFor(ui.sel, el));
}

function fieldAt(x, y) {
  const el = document.elementFromPoint(x, y)?.closest('.field');
  return el && !el.disabled ? el : null;
}

function onDiePointer(ev, i) {
  if (ev.button > 0) return;
  const dieEl = ev.currentTarget;
  dieEl.setPointerCapture(ev.pointerId);
  const start = { x: ev.clientX, y: ev.clientY };
  let ghost = null;
  let over = null;
  const onMove = (e) => {
    if (!ghost && Math.hypot(e.clientX - start.x, e.clientY - start.y) > 8) {
      select(i);
      const d = room.state.fight.dice[i];
      ghost = h('div', { class: 'ghost' }, raw(dieArt(d.p, { trapped: d.trapped, kind: d.k })));
      document.body.append(ghost);
      dieEl.classList.add('lifted');
    }
    if (!ghost) return;
    ghost.style.transform = `translate(${e.clientX - 30}px, ${e.clientY - 30 - 40}px)`;
    const tgt = fieldAt(e.clientX, e.clientY);
    if (tgt !== over) {
      over?.classList.remove('over');
      over = tgt;
      over?.classList.add('over');
      setMsg(over ? previewText(i, over) : '');
    }
  };
  const onUp = (e) => {
    dieEl.removeEventListener('pointermove', onMove);
    dieEl.removeEventListener('pointerup', onUp);
    dieEl.removeEventListener('pointercancel', onUp);
    if (!ghost) {
      select(ui.sel === i ? null : i);
      return;
    }
    ghost.remove();
    dieEl.classList.remove('lifted');
    over?.classList.remove('over');
    const tgt = e.type === 'pointerup' ? fieldAt(e.clientX, e.clientY) : null;
    if (tgt) act(moveFor(i, tgt));
    else select(null);
  };
  dieEl.addEventListener('pointermove', onMove);
  dieEl.addEventListener('pointerup', onUp);
  dieEl.addEventListener('pointercancel', onUp);
}

function onTrick(tr, err) {
  if (ui.targeting === tr.id) {
    ui.targeting = null;
    renderFight();
    return;
  }
  if (tr.effect.target === 'column') {
    if (room.state.fight.pouch < tr.cost) return setMsg(errText('pouch_low'));
    ui.sel = null;
    ui.targeting = tr.id;
    renderFight();
    return;
  }
  if (err) return setMsg(errText(err));
  act({ k: 'trick', t: tr.id });
}

// ---------- Tastatur ----------

document.addEventListener('keydown', (ev) => {
  if (!(location.hash || '').startsWith('#/zug/kampf') || !room || room.result || ev.ctrlKey || ev.metaKey || ev.altKey) return;
  const f = room.state.fight;
  if (!f || room.state.phase !== 'fight' || ui.menu) return;
  const key = ev.key.toLowerCase();
  if (/^[1-5]$/.test(key)) {
    const i = Number(key) - 1;
    if (f.dice[i]?.at === null) select(ui.sel === i ? null : i);
    return;
  }
  const field = { a: 'atk', d: 'def', k: 'trick' }[key];
  if (field && ui.sel !== null) return act({ k: 'place', d: ui.sel, f: field });
  if ((key === 'arrowleft' || key === 'arrowright') && ui.sel !== null) {
    ev.preventDefault();
    return act({ k: 'place', d: ui.sel, f: 'mov', to: f.col + (key === 'arrowleft' ? -1 : 1) });
  }
  if (key === 'r') return act({ k: 'reroll' });
  if (key === 'z') return room.undo();
  if (key === 'e') return act({ k: 'end' });
  if (key === 'escape') { ui.sel = null; ui.targeting = null; renderFight(); }
});

// ---------- Start ----------

window.addEventListener('hashchange', render);
await loadLang(pickLang(store.get('lang', null), navigator.languages || []));
render();
