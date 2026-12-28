// Bewegung im Kampf: spielt den Zeitplan aus timeline.js auf dem stehenden Bildschirm ab.
// Der Spielstand ist dann schon berechnet und gespeichert. Wer abbricht, verliert nichts.
// Nur transform, opacity und kurz filter. Bei reduzierter Bewegung bleiben Zahlen, Balken und Klang.
import { h, raw } from './dom.js';
import { timeline, T } from './timeline.js';
import { die as dieArt } from './art.js';

const reducedQuery = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
export const reduced = () => !!reducedQuery?.matches;

const BURST = '<svg class="burst-art" viewBox="-20 -20 40 40" aria-hidden="true" focusable="false"><path d="M0 -19 L3.4 -6 L14 -13 L7 -2.6 L19 1 L6.6 4.4 L12 15 L2.4 7.6 L-2 19 L-4.4 6.8 L-15 12 L-7.6 2.6 L-19 -2 L-6.4 -4.6 L-11 -15 L-2.6 -7Z" fill="#fff3cf" stroke="#f2b544" stroke-width="1.6" stroke-linejoin="round"/></svg>';

const timers = new Map(); // Kennung → Aufräumen beim Abbruch, oder null
const running = new Set();
let playing = null; // { done } während ein Ablauf den Bildschirm hält

function later(ms, fn, onStop = null) {
  const id = setTimeout(() => { timers.delete(id); fn(); }, ms);
  timers.set(id, onStop);
}

/** Bewegung mit der Web Animations API. Reduzierte Bewegung: nur, wenn `calm` sie erlaubt. */
function move(el, frames, opts, calm = false) {
  if (!el?.animate || (reduced() && !calm)) return null;
  const a = el.animate(frames, { easing: 'ease-out', ...opts });
  running.add(a);
  a.onfinish = () => { if (opts.fill !== 'forwards') running.delete(a); };
  a.oncancel = () => running.delete(a);
  return a;
}

const q = (sel) => document.querySelector(`.fight ${sel}`);
const foeEl = (uid) => q(`.fx .foe[data-uid="${uid}"]`) || q(`.foe[data-uid="${uid}"]`);
const pipEl = () => q('.pipslot .art');

/** Mitte und Kanten eines Elements, bezogen auf die Arena. */
function box(el) {
  const a = q('.arena').getBoundingClientRect();
  const b = el.getBoundingClientRect();
  return { x: b.left - a.left + b.width / 2, y: b.top - a.top + b.height / 2, top: b.top - a.top, bottom: b.bottom - a.top, left: b.left - a.left, width: b.width, height: b.height, arena: a.width };
}

// Plätze für Zahlen am selben Ort: nebeneinander, dann eine Reihe tiefer. Untereinander lägen sie aufeinander, weil sie steigen.
const SLOTS = [[0, 0], [46, 0], [-46, 0], [23, 26], [-23, 26]];
function freeSlot(layer, el) {
  const who = el.closest('.foe')?.dataset.uid ?? 'pip';
  const used = new Set([...layer.querySelectorAll('.float')].map((f) => f.dataset.slot));
  const i = Math.max(0, SLOTS.findIndex((_, n) => !used.has(`${who}:${n}`)));
  return { key: `${who}:${i}`, dx: SLOTS[i][0], dy: SLOTS[i][1] };
}

function float(el, text, cls, pace, big = false) {
  const layer = q('.fx');
  if (!layer || !el || !text) return;
  const b = box(el);
  const flee = cls === 'flee';
  // Flucht: dort, wo eben noch die Absicht stand. Pip: knapp über dem Kopf. Sonst auf der Figur.
  const sign = flee && el.querySelector('.intent');
  const mid = sign ? box(sign).top : el === pipEl() ? b.top - 8 : b.y - 6;
  const slot = flee ? { key: '', dx: 0, dy: 0 } : freeSlot(layer, el);
  const fl = h('div', { class: `float ${cls}${big ? ' big' : ''}`, 'data-slot': slot.key, style: `left:${Math.round(b.x + slot.dx)}px;top:${Math.round(Math.max(flee ? 4 : 26, mid + slot.dy))}px` }, text);
  layer.append(fl);
  later(1200 * pace, () => fl.remove(), () => fl.remove());
}

function burst(el, pace) {
  const layer = q('.fx');
  if (!layer || !el || reduced()) return;
  const b = box(el);
  const s = h('div', { class: 'burst', style: `left:${Math.round(b.x)}px;top:${Math.round(b.y)}px` }, raw(BURST));
  layer.append(s);
  move(s, [{ transform: 'translate(-50%, -50%) scale(.3) rotate(0deg)', opacity: 1 }, { transform: 'translate(-50%, -50%) scale(1.15) rotate(20deg)', opacity: 1, offset: 0.5 }, { transform: 'translate(-50%, -50%) scale(1.3) rotate(28deg)', opacity: 0 }], { duration: 260 * pace, fill: 'forwards' });
  later(260 * pace, () => s.remove(), () => s.remove());
}

function setBar(barEl, value, max) {
  const fill = barEl?.querySelector('.fill');
  if (fill) fill.style.width = `${max > 0 ? Math.max(0, Math.min(100, (100 * value) / max)) : 0}%`;
}

function setLife(hp, max) {
  setBar(q('.stat.life .bar'), hp, max);
  const l = q('.stat.life b');
  if (l) l.textContent = `${hp}/${max}`;
}

const twitch = (el, pace, dur = T.hit) => move(el, [
  { transform: 'translateX(0)', filter: 'brightness(1)' },
  { transform: 'translateX(-7px) rotate(-4deg)', filter: 'brightness(1.9)', offset: 0.2 },
  { transform: 'translateX(6px) rotate(3deg)', filter: 'brightness(1.3)', offset: 0.5 },
  { transform: 'translateX(-3px)', offset: 0.75 },
  { transform: 'translateX(0)', filter: 'brightness(1)' },
], { duration: dur * pace });

function runAway(el, dur, guardian, pace) {
  if (!el) return;
  const b = box(el);
  const dir = b.x < b.arena * 0.4 ? -1 : 1;
  const far = dir * (b.arena / 2 + b.width);
  const hop = (k, y) => ({ transform: `translate(${Math.round(far * k)}px, ${y}px) rotate(${dir * 5}deg)` });
  const start = guardian
    // Wächter: taumelt, sackt zusammen, dann erst die Flucht.
    ? [{ transform: 'none', filter: 'brightness(1.8)' }, { transform: 'translateX(-9px) rotate(-4deg)', offset: 0.08 }, { transform: 'translateX(9px) rotate(4deg)', offset: 0.16 },
      { transform: 'translateX(-6px) rotate(-3deg)', filter: 'brightness(1)', offset: 0.24 }, { transform: 'translateY(8px) scale(1.06, .86)', offset: 0.36 }, { transform: 'translateY(8px) scale(1.06, .86)', offset: 0.5 }]
    : [{ transform: 'none' }, { transform: 'translateY(6px) scale(1.08, .88)', offset: 0.18 }];
  const from = guardian ? 0.5 : 0.18;
  const at = (k) => from + (1 - from) * k;
  const frames = [...start, { ...hop(0.2, -14), offset: at(0.25) }, { ...hop(0.45, 0), offset: at(0.5) }, { ...hop(0.7, -12), offset: at(0.75) }, hop(1, 0)];
  if (reduced()) move(el, [{ opacity: 1 }, { opacity: 0 }], { duration: dur * pace, fill: 'forwards' }, true);
  else move(el, frames, { duration: dur * pace, easing: 'linear', fill: 'forwards' });
}

/** Ein Schritt des Zeitplans auf dem Bildschirm. */
function perform(cue, c) {
  const { ev } = cue;
  const { pace } = c;
  const foe = ev.uid != null ? foeEl(ev.uid) : null;
  const art = foe?.querySelector('.enemy .art');
  const ms = cue.dur * pace;
  c.line(ev);
  switch (cue.do) {
    case 'stab': {
      const pip = pipEl();
      c.sound('attack');
      if (!pip) return;
      const p = box(pip);
      const goal = cue.target != null ? foeEl(cue.target)?.querySelector('.enemy .art') : null;
      const g = goal ? box(goal) : null;
      const dx = g ? Math.round((g.x - p.x) * 0.6) : 0;
      const dy = Math.round(g ? Math.min(-18, (g.bottom - p.top) * 0.65) : -34);
      const spin = cue.target == null ? 'rotate(340deg)' : 'rotate(24deg)';
      move(pip, [{ transform: 'none' }, { transform: 'translateY(4px) scale(1.06, .9)', offset: 0.15 }, { transform: `translate(${dx}px, ${dy}px) ${spin}`, offset: T.stabHit / T.stab }, { transform: 'none' }], { duration: ms });
      return;
    }
    case 'lunge': {
      c.sound('step');
      foe?.querySelector('.intent')?.classList.add('spent');
      const pip = pipEl();
      if (!art || !pip) return;
      const a = box(art);
      const p = box(pip);
      const dx = Math.round((p.x - a.x) * 0.55);
      const dy = Math.round(Math.max(14, (p.top - a.bottom) * 0.8));
      move(art, [{ transform: 'none' }, { transform: 'translateY(-7px) scale(1.05)', offset: 0.2 }, { transform: `translate(${dx}px, ${dy}px) scale(1.12)`, offset: T.lungeHit / T.lunge }, { transform: 'none' }], { duration: ms });
      return;
    }
    case 'gesture':
      foe?.querySelector('.intent')?.classList.add('spent');
      move(art, [{ transform: 'none' }, { transform: 'translateY(4px) scale(1.08, .9)', offset: 0.35 }, { transform: 'translateY(-5px) scale(.97, 1.07)', offset: 0.65 }, { transform: 'none' }], { duration: ms });
      if (ev.k === 'armor') { c.sound('block'); float(foe, `⛉ ${ev.n}`, 'guard', pace); }
      return;
    case 'hit': {
      const lost = ev.n - ev.blocked;
      c.sound(ev.via === 'poison' ? 'poison' : lost > 0 ? 'hit' : 'block');
      c.vibrate(lost > 0 ? 15 : 8);
      if (!foe) return;
      twitch(art, pace);
      if (ev.via !== 'poison') burst(art, pace);
      float(art, lost > 0 ? `−${lost}` : `⛉ ${ev.blocked}`, ev.via === 'poison' ? 'poison' : 'dmg', pace);
      if (!c.hold && !foe.closest('.fx')) return; // der neue Stand steht schon da
      const max = c.maxOf(ev.uid);
      setBar(foe.querySelector('.ehp'), ev.hp, max);
      const num = foe.querySelector('.enum')?.firstChild;
      if (num?.nodeType === 3) num.data = `${ev.hp}/${max}`;
      return;
    }
    case 'flee':
      c.sound(cue.guardian ? 'guardian' : 'step');
      c.vibrate(cue.guardian ? [30, 60, 30, 60, 90] : [12, 40, 12]);
      foe?.classList.add('fleeing');
      float(foe, c.fleeText(ev), 'flee', pace, cue.guardian);
      runAway(foe, cue.dur, cue.guardian, pace);
      return;
    case 'hurt': {
      const lost = ev.n - ev.blocked;
      const pip = pipEl();
      c.sound(ev.via === 'venom' ? 'poison' : lost > 0 ? 'hurt' : 'block');
      c.vibrate(lost > 0 ? 40 : 12);
      if (lost > 0) {
        twitch(pip, pace);
        burst(pip, pace);
        move(q('.arena-bg'), [{ transform: 'none' }, { transform: 'translate(-4px, 2px)' }, { transform: 'translate(4px, -2px)' }, { transform: 'none' }], { duration: ms });
      } else move(q('.stat.guard'), [{ transform: 'none' }, { transform: 'scale(1.25)' }, { transform: 'none' }], { duration: ms });
      float(pip, lost > 0 ? `−${lost}` : `⛉ ${ev.blocked}`, lost > 0 ? 'hurt' : 'guard', pace);
      if (!c.hold) return; // sonst steht der neue Stand schon da
      c.guard = Math.max(0, c.guard - ev.blocked);
      const g = q('.stat.guard b');
      if (g) g.textContent = String(c.guard);
      setLife(ev.hp, c.maxHp);
      return;
    }
    case 'fall':
      move(pipEl(), [{ transform: 'none', opacity: 1 }, { transform: 'translateY(-10px) rotate(-20deg)', offset: 0.3 }, { transform: 'translateY(8px) rotate(88deg)', offset: 0.6 }, { transform: 'translateY(8px) rotate(84deg)', opacity: 0.55 }], { duration: ms, fill: 'forwards' });
      return;
    default: note(ev, foe, c);
  }
}

/** Ereignisse ohne eigene Bewegung: Zahl und Klang am Ort des Geschehens. */
function note(ev, foe, c) {
  const { pace } = c;
  if (ev.e === 'heal' && ev.n > 0) { c.sound('heal'); float(pipEl(), `+${ev.n}`, 'heal', pace); if (c.hold) setLife(ev.hp, c.maxHp); }
  else if (ev.e === 'block') { c.sound('block'); float(pipEl(), `+${ev.n}`, 'guard', pace); }
  else if (ev.e === 'poison') { c.sound('poison'); float(foe?.querySelector('.enemy .art'), `+${ev.n}`, 'poison', pace); }
  else if (ev.e === 'miss') float(foe?.querySelector('.enemy .art'), '∅', 'miss', pace);
  else if (ev.e === 'dodge') { c.sound('step'); move(pipEl(), [{ transform: 'none' }, { transform: 'translateX(-22px) rotate(-14deg)' }, { transform: 'none' }], { duration: 240 * pace }); }
  else if (ev.e === 'pouch' && ev.n > 0) c.sound('coin');
  else if (ev.e === 'venom') c.sound('poison');
  else if (ev.e === 'move') c.sound('step');
  else if (ev.e === 'summon') c.sound('guardian');
}

/**
 * Zug abspielen.
 * c.hold = false: Der neue Stand steht schon auf dem Bildschirm, die Bewegung läuft daneben, Eingaben bleiben frei.
 * c.hold = true: Der alte Stand steht noch da. Am Ende ruft der Ablauf c.done(), auch nach skip().
 */
export function playEvents(events, c) {
  const plan = timeline(events, { isGuardian: c.isGuardian });
  if (c.hold) {
    clear();
    playing = { done: c.done };
    q('')?.classList.add('acting');
  }
  for (const cue of plan.cues) {
    // Der erste Schritt sofort: Er gehört zum Tipp.
    if (cue.at === 0) perform(cue, c);
    else later(cue.at * c.pace, () => perform(cue, c));
  }
  if (c.hold) later(plan.end * c.pace, finish);
}

function clear() {
  for (const [id, onStop] of [...timers]) { clearTimeout(id); onStop?.(); }
  timers.clear();
  for (const a of [...running]) a.cancel();
  running.clear();
  document.querySelector('.fight .fx')?.replaceChildren();
}

function finish() {
  const p = playing;
  playing = null;
  clear();
  p?.done();
}

export const isPlaying = () => !!playing;
/** Ablauf überspringen: sofort der neue Stand. */
export const skip = () => { if (playing) finish(); };
/** Ablauf verwerfen, zum Beispiel beim Verlassen des Bildschirms. */
export function stopFx() {
  playing = null;
  clear();
}

/** Orte der Figuren vor dem Angleichen. offsetLeft zählt laufende Bewegungen nicht mit. */
export function places() {
  const out = { foes: new Map(), pip: null };
  if (!q('.arena')) return null;
  for (const el of document.querySelectorAll('.fight .arena > .foe')) out.foes.set(el.dataset.uid, { left: el.offsetLeft, top: el.offsetTop, width: el.offsetWidth, height: el.offsetHeight, el });
  const slot = q('.pipslot .art')?.parentElement;
  if (slot) out.pip = slot.offsetLeft;
  return out;
}

/** Fliehende Gegner bleiben als Kopie in der Effekt-Ebene stehen, bis ihre Flucht vorbei ist. */
export function keepFleeing(uids, before) {
  const layer = q('.fx');
  for (const uid of uids) {
    const was = before?.foes.get(String(uid));
    if (!layer || !was) continue;
    const copy = was.el.cloneNode(true);
    copy.style.cssText = `position:absolute;left:${was.left}px;top:${was.top}px;width:${was.width}px;height:${was.height}px`;
    layer.append(copy);
    // Aufräumen übernimmt der Ablauf: Nach der längsten Flucht ist die Kopie weg.
    later(T.guardianFlee + T.stab * 3, () => copy.remove(), () => copy.remove());
  }
}

/** Nach dem Angleichen: Wer die Spalte gewechselt hat, springt vom alten Ort herüber. Neue Gegner fallen ins Bild. */
export function settle(before, pace) {
  const now = places();
  if (!before || !now) return;
  const hop = (el, dx) => move(el, [{ transform: `translateX(${dx}px)` }, { transform: `translate(${dx / 2}px, -16px)`, offset: 0.5 }, { transform: 'none' }], { duration: 220 * pace });
  if (before.pip !== null && now.pip !== null && before.pip !== now.pip) hop(pipEl(), before.pip - now.pip);
  for (const [uid, f] of now.foes) {
    const was = before.foes.get(uid);
    if (!was) move(f.el, [{ transform: 'translateY(-40px) scale(.8)', opacity: 0 }, { transform: 'translateY(4px)', opacity: 1, offset: 0.7 }, { transform: 'none' }], { duration: 300 * pace });
    else if (was.left !== f.left) hop(f.el, was.left - f.left);
  }
}

/** Würfel rollen: Sie hüpfen, drehen sich und zeigen kurz fremde Augen. `list`: Nummern der Würfel. */
export function rollDice(list, pace) {
  if (reduced()) return;
  list.forEach((i, nth) => {
    const art = q(`.die[data-die="${i}"] .art`);
    if (!art) return;
    const turn = (i % 2 ? 1 : -1) * 200;
    move(art, [
      { transform: `translateY(-26px) rotate(${turn}deg) scale(.86)` },
      { transform: `translateY(0) rotate(${turn * 0.4}deg) scale(1)`, offset: 0.45 },
      { transform: `translateY(-9px) rotate(${turn * 0.12}deg)`, offset: 0.7 },
      { transform: 'none' },
    ], { duration: (T.roll + nth * 35) * pace });
    const face = art._raw;
    const own = [...art.childNodes];
    // Hat ein Zug die Seite inzwischen ersetzt, gilt die neue.
    const restore = () => { if (art._raw === face) art.replaceChildren(...own); };
    const show = () => { if (art._raw === face) art.replaceChildren(...raw(dieArt(1 + Math.floor(Math.random() * 6))).childNodes); };
    show();
    later(80 * pace, show);
    later(160 * pace, restore, restore);
  });
}

/** Feld nickt, wenn ein Würfel darauf landet. */
export function pulseField(m, pace) {
  move(q(m.f === 'mov' ? `.f-mov[data-to="${m.to}"]` : `.f-${m.f}`), [{ transform: 'scale(.94)' }, { transform: 'scale(1.05)', offset: 0.5 }, { transform: 'none' }], { duration: 200 * pace });
}
