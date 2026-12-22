// Einstieg der Web-App (Prototyp M1): Lager, Anleitung, Kampf.
// Ein Streifzug ist eine lokale Partie über den TrueGames-Kern (LocalRoom, 1 Sitz „Hier“).
import { t, setCatalog, pickLang, currentLang } from '../i18n/i18n.js';
import { createCore } from '../../vendor/truegames-core/client/index.js';
import plugin from '../plugin/index.js';
import { contentOf, placeError, trickError, enemyAt, threatAt, roleTricks } from '../rules/rules.js';
import { pip, enemy as enemyArt, die as dieArt, icon } from './art.js';
import { store } from './store.js';

const app = document.getElementById('app');
const live = document.getElementById('live');
const core = createCore({ plugin });
const HOLD_MS = 400;

let settings = store.get('settings', { vibrate: true });
let room = null;
// Zustand der Oberfläche, nicht des Spiels.
const ui = { sel: null, targeting: null, msg: '', prev: null, heal: 0, menu: false };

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
  if (route === '#/zug/kampf') {
    if (!room && !restore()) return go('#/');
    return renderFight();
  }
  return renderStart();
}

// ---------- Streifzug ----------

function save() {
  if (!room) return;
  if (room.result) store.remove('run');
  else store.set('run', room.snapshot());
}

function attach(r) {
  room?.close();
  room = r;
  Object.assign(ui, { sel: null, targeting: null, msg: '', menu: false });
  room.on('moved', onMoved);
  room.on('undone', () => {
    ui.sel = null;
    save();
    renderFight();
  });
  room.on('resigned', () => {
    save();
    renderFight();
  });
}

async function startRun() {
  store.remove('run');
  attach(await core.createRoom({ options: { role: 'nadelfechter' }, seats: [{ kind: 'here', name: 'Pip' }] }));
  save();
  go('#/zug/kampf');
  announceTurn();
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
  save();
  if (move.k === 'place') vibrate();
  const cleared = events.find((e) => e.e === 'cleared');
  if (cleared) ui.heal = cleared.heal;
  const lines = events.map(logLine).filter(Boolean);
  ui.msg = lines.slice(-4).join(' · ');
  renderFight();
  showFloats(events, move.k === 'end');
  if (lines.length) announce(lines.join('. '));
  if (events.some((e) => e.e === 'turn' || e.e === 'fight')) setTimeout(announceTurn, 600);
}

function announceTurn() {
  const f = room?.state.fight;
  if (!f || room.state.phase !== 'fight') return;
  announce(t('log.turn', { n: f.turn, dice: f.dice.map((d) => d.p).join(', ') }));
}

function logLine(e) {
  const name = e.id ? enemyName(e.id) : e.uid != null ? enemyName(idOf(e.uid)) : '';
  switch (e.e) {
    case 'hit': return e.blocked && e.n === e.blocked ? t('log.blocked', { name, n: e.blocked }) : t('log.hit', { name, n: e.n - e.blocked });
    case 'flee': return t('log.flee', { name });
    case 'hurt': return e.n - e.blocked > 0 ? t('log.hurt', { n: e.n - e.blocked }) : t('log.saved', { n: e.blocked });
    case 'miss': return t('log.miss', { name });
    case 'heal': return t('log.heal', { n: e.n });
    case 'block': return t('log.block', { n: e.n });
    case 'pouch': return t('log.pouch', { n: e.n });
    case 'act': return e.k === 'armor' ? t('log.armor', { name }) : e.k === 'lurk' ? t('log.lurk', { name }) : e.k === 'web' ? t('log.web', { name }) : null;
    case 'trick': return t(`trick.${e.t}`);
    default: return null;
  }
}

function idOf(uid) {
  const all = [...(ui.prev?.fight?.enemies || []), ...(room?.state.fight?.enemies || [])];
  return all.find((x) => x.uid === uid)?.id;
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
    else if (e.e === 'heal') { col = pipCol; text = `+${e.n}`; cls = 'heal'; }
    else if (e.e === 'block') { col = pipCol; text = `+${e.n}`; cls = 'guard'; }
    if (col == null) continue;
    const delay = staggered ? i++ * 280 : 0;
    setTimeout(() => {
      const host = document.querySelector(`.col[data-col="${col}"]`);
      if (!host) return;
      const fl = h('div', { class: `float ${cls}` }, text);
      host.append(fl);
      if (cls === 'hurt') host.querySelector('.pipslot')?.classList.add('shake');
      setTimeout(() => fl.remove(), 1300);
    }, delay);
  }
}

// ---------- Lager (Start) ----------

function renderStart() {
  const saved = store.get('run', null);
  app.replaceChildren(h('div', { class: 'start' },
    h('div', { class: 'hero' }, raw(pip())),
    h('h1', {}, t('app.title')),
    h('p', { class: 'story' }, t('app.story')),
    h('p', { class: 'tag' }, t('app.tagline')),
    h('p', { class: 'intro' }, t('start.intro')),
    h('div', { class: 'menu' },
      saved && h('button', { class: 'btn primary', onclick: () => go('#/zug/kampf') }, t('start.continue')),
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
    h('ol', {}, [1, 2, 3, 4, 5, 6, 7].map((n) => h('li', {}, t(`rules.${n}`)))),
    h('p', { class: 'keys' }, t('rules.keys')),
    h('h2', {}, t('field.atk'), ' · ', t('field.def'), ' · ', t('field.mov'), ' · ', t('field.trick')),
    h('ul', { class: 'intents' }, ['strike', 'aim', 'side', 'armor', 'lurk', 'web'].map((k) => h('li', {}, raw(icon(k)), h('b', {}, t(`intent.${k}`)), ' ', t(`intent.desc.${k}`)))),
    h('a', { class: 'btn primary', href: '#/' }, t('rules.back'))));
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
  const pattern = def.pattern.map((p) => `${t(`intent.${p.k}`)}${p.n != null ? ` ${p.n}` : ''}`).join(' → ');
  setMsg(t('enemy.info', { name: enemyName(e.id), hp: e.hp, max: e.max, pattern }));
}

function renderArena(s, c, f) {
  const cols = [];
  for (let col = 0; col < c.story.columns; col++) {
    const e = enemyAt(f, col);
    const danger = threatAt(f, col);
    const targetable = ui.targeting && e;
    cols.push(h('div', {
      class: `col${f.col === col ? ' here' : ''}${targetable ? ' target' : ''}`,
      'data-col': col,
      onclick: targetable ? () => act({ k: 'trick', t: ui.targeting, col }) : null,
      role: targetable ? 'button' : null,
      tabindex: targetable ? '0' : null,
      'aria-label': targetable ? `${t(`col.${col}`)}: ${enemyName(e.id)}` : null,
    },
    e ? intentChip(e) : h('div', { class: 'intent none' }),
    e ? h('button', { class: 'enemy', onclick: (ev) => { if (!ui.targeting) { ev.stopPropagation(); enemyInfo(e); } } },
      raw(enemyArt(e.id)),
      h('span', { class: 'ename' }, enemyName(e.id)),
      bar(e.hp, e.max, 'ehp'),
      h('span', { class: 'enum' }, `${e.hp}/${e.max}`),
      e.block > 0 ? h('span', { class: 'eblock' }, raw(icon('shield')), String(e.block)) : null)
      : h('div', { class: 'enemy empty' }),
    h('div', { class: `danger${danger > 0 ? ' on' : ''}`, 'aria-label': `${t(`col.${col}`)}: −${danger}` }, danger > 0 ? `−${danger}` : '·'),
    h('div', { class: 'pipslot' }, f.col === col ? raw(pip()) : null)));
  }
  return h('section', { class: 'arena', 'aria-label': t('fight.no', { n: s.fightNo + 1, total: s.fights.length }) }, cols);
}

function renderTray(f) {
  const dice = f.dice.map((d, i) => {
    const used = d.at !== null;
    const label = used ? t('die.used', { i: i + 1, field: t(`field.${d.at}`) }) : t(d.trapped ? 'die.trapped' : 'die.label', { i: i + 1, p: d.p });
    return h('button', {
      class: `die${used ? ' used' : ''}${ui.sel === i ? ' sel' : ''}${d.trapped ? ' trapped' : ''}`,
      'data-die': i,
      'aria-label': label,
      'aria-pressed': ui.sel === i ? 'true' : 'false',
      disabled: used,
      onpointerdown: used ? null : (ev) => onDiePointer(ev, i),
      onkeydown: (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); select(ui.sel === i ? null : i); } },
    }, raw(dieArt(d.p, { trapped: d.trapped })));
  });
  const trayLeft = f.dice.some((d) => d.at === null);
  return h('section', { class: 'tray', 'aria-label': t('tray.label') },
    h('div', { class: 'dice' }, dice),
    h('div', { class: 'tools' },
      h('button', { class: 'tool', disabled: !(f.rerolls > 0 && trayLeft), onclick: () => act({ k: 'reroll' }), 'aria-label': t('tray.reroll', { n: f.rerolls }) }, raw(icon('reroll')), h('span', {}, t('tray.reroll', { n: f.rerolls }))),
      h('button', { class: 'tool', disabled: !room.canUndo(), onclick: () => room.undo(), 'aria-label': t('tray.undo') }, raw(icon('undo')), h('span', {}, t('tray.undo')))));
}

function fieldButton(f, name, iconName, extra = null) {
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
    fieldButton(f, 'atk', 'needle', f.mult > 1 ? h('small', { class: 'mult' }, `×${f.mult}`) : null),
    fieldButton(f, 'def', 'shield'),
    fieldButton(f, 'trick', 'pouch', h('span', { class: 'pouch' }, bar(f.pouch, c.story.pouchMax, 'pbar'), h('small', {}, t('field.pouch', { n: f.pouch, max: c.story.pouchMax })))),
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

function renderEnd(f) {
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

function renderOverlay(s) {
  if (ui.menu && !room.result) {
    return h('div', { class: 'overlay' }, h('div', { class: 'card', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('menu.title') },
      h('h2', {}, t('menu.title')),
      h('button', { class: 'btn primary', onclick: () => { ui.menu = false; renderFight(); } }, t('menu.resume')),
      h('button', { class: 'btn', onclick: () => { ui.menu = false; go('#/'); } }, t('menu.home')),
      h('button', { class: 'btn danger', onclick: () => { ui.menu = false; room.resign(0); } }, t('menu.abandon'))));
  }
  if (s.phase === 'cleared') {
    return h('div', { class: 'overlay' }, h('div', { class: 'card', role: 'dialog', 'aria-modal': 'true', 'aria-label': t('over.cleared') },
      h('h2', {}, t('over.cleared')),
      h('p', {}, ui.heal > 0 ? t('over.cleared.text', { n: ui.heal }) : t('over.cleared.full')),
      h('button', { class: 'btn primary', autofocus: true, onclick: () => act({ k: 'next' }) }, t('over.next'))));
  }
  if (room.result) {
    const key = { won: 'over.won', lost: 'over.lost', abandoned: 'over.abandoned' }[s.phase];
    return h('div', { class: 'overlay' }, h('div', { class: `card ${s.phase}`, role: 'dialog', 'aria-modal': 'true', 'aria-label': t(key) },
      h('div', { class: 'hero small' }, raw(pip())),
      h('h2', {}, t(key)),
      h('p', { class: 'score' }, t('over.score', { n: s.score })),
      h('button', { class: 'btn primary', autofocus: true, onclick: startRun }, t('over.again')),
      h('button', { class: 'btn', onclick: () => { room.close(); room = null; go('#/'); } }, t('over.home'))));
  }
  return null;
}

function renderFight() {
  const s = room.state;
  const c = contentOf(s);
  const f = s.fight;
  const life = h('div', { class: 'stat life', role: 'img', 'aria-label': t('fight.life', { hp: s.hp, max: s.maxHp }) }, raw(icon('heart')), h('b', {}, `${s.hp}/${s.maxHp}`), bar(s.hp, s.maxHp, 'hp'));
  const guard = h('div', { class: `stat guard${f.block ? ' on' : ''}`, role: 'img', 'aria-label': t('fight.block', { n: f.block }) }, raw(icon('shield')), h('b', {}, String(f.block)));
  const where = h('div', { class: 'stat where' }, t('fight.no', { n: s.fightNo + 1, total: s.fights.length }), h('br', {}), t('fight.turn', { n: f.turn }));
  const home = h('button', { class: 'iconbtn', 'aria-label': t('fight.home'), onclick: () => { ui.menu = true; renderFight(); } }, raw(icon('home')));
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
    renderEnd(f),
    renderOverlay(s)));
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
  setMsg('');
}

function previewText(i, el) {
  const s = room.state;
  const c = contentOf(s);
  const f = s.fight;
  const m = moveFor(i, el);
  const err = placeError(c, s, m);
  if (err) return errText(err);
  const p = f.dice[i].p;
  if (m.f === 'atk') {
    const e = enemyAt(f, f.col);
    const dmg = Math.max(0, p * f.mult - e.block);
    return t('preview.atk', { name: enemyName(e.id), from: e.hp, to: Math.max(0, e.hp - dmg) });
  }
  if (m.f === 'def') return t('preview.def', { from: f.block, to: f.block + p });
  if (m.f === 'mov') return t('preview.mov', { col: t(`col.${m.to}`), n: threatAt(f, m.to) });
  return t('preview.trick', { from: f.pouch, to: Math.min(c.story.pouchMax, f.pouch + p) });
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
      ghost = h('div', { class: 'ghost' }, raw(dieArt(room.state.fight.dice[i].p, { trapped: room.state.fight.dice[i].trapped })));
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
  if ((location.hash || '#/') !== '#/zug/kampf' || !room || room.result || ev.ctrlKey || ev.metaKey || ev.altKey) return;
  const f = room.state.fight;
  if (!f || room.state.phase !== 'fight') return;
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
