// Bot „Einsteiger“: einfache Regeln, wie eine Person beim ersten Spiel.
// Dient als KI für das Testkit und für die Simulation. Liefert immer einen gültigen Zug.
import { contentOf, legalMoves, enemyAt, threatAt, reachable, roleTricks } from '../rules/rules.js';
import { simplePath, simpleReward, simpleBench, simpleEvent } from './common.js';

/** Zug „Würfel ablegen“; ein Joker zeigt immer 6. */
const put = (d, f, to) => ({ k: 'place', d: d.i, f, ...(to !== undefined ? { to } : {}), ...(d.k === 'joker' ? { joker: 6 } : {}) });

function bestColumn(c, f) {
  let best = f.col;
  for (let col = 0; col < c.story.columns; col++) {
    const a = threatAt(f, col) - (enemyAt(f, col) ? 0.5 : 0);
    const b = threatAt(f, best) - (enemyAt(f, best) ? 0.5 : 0);
    if (a < b) best = col;
  }
  return best;
}

export function chooseEinsteiger(state) {
  const legal = legalMoves(state);
  const has = (m) => legal.some((x) => JSON.stringify(x) === JSON.stringify(m));
  if (state.phase === 'map') return simplePath(state, { careful: false });
  if (state.phase === 'reward') return simpleReward(state, { careful: false });
  if (state.phase === 'bench') return simpleBench(state, { careful: false });
  if (state.phase === 'event') return simpleEvent(state, { careful: false });
  const c = contentOf(state);
  const f = state.fight;

  // Kniffe, sobald der Beutel reicht: teuerster zuerst.
  for (const t of [...roleTricks(state)].sort((a, b) => b.cost - a.cost)) {
    if (['heal', 'chamomile'].includes(t.effect.type) && state.maxHp - state.hp < t.effect.n) continue;
    if (t.effect.target === 'column') {
      const target = [...f.enemies].sort((a, b) => a.hp - b.hp)[0];
      if (target && has({ k: 'trick', t: t.id, col: target.col })) return { k: 'trick', t: t.id, col: target.col };
    } else if (has({ k: 'trick', t: t.id })) return { k: 'trick', t: t.id };
  }

  const tray = f.dice.map((d, i) => ({ ...d, i })).filter((d) => d.at === null);
  if (tray.length === 0) return { k: 'end' };

  // Viele kleine Würfel am Zuganfang: neu würfeln.
  if (f.rerolls > 0 && tray.length === f.dice.length && tray.filter((d) => d.p <= 2).length >= 3) return { k: 'reroll' };

  const low = [...tray].sort((a, b) => a.p - b.p);
  const high = [...tray].sort((a, b) => b.p - a.p);

  // Gefangene Würfel und leere Seiten zuerst loswerden.
  const stuck = tray.find((d) => d.trapped || d.k === 'empty');
  if (stuck) {
    const to = reachable(c, f.col, stuck.p, stuck.k)[0];
    const pref = stuck.trapped ? put(stuck, 'mov', to) : put(stuck, 'trick');
    if (has(pref)) return pref;
  }

  // Ausweichen, wenn eine andere Spalte sicherer ist.
  const target = bestColumn(c, f);
  if (target !== f.col && threatAt(f, f.col) > threatAt(f, target)) {
    const mover = low.find((d) => has(put(d, 'mov', target)));
    if (mover) return put(mover, 'mov', target);
  }

  const need = threatAt(f, f.col) - f.block;
  const top = high.find((d) => !d.trapped && d.k !== 'empty');
  if (top) {
    if (need > 0) return put(top, 'def');
    if (enemyAt(f, f.col) && top.p >= 3) return put(top, 'atk');
  }

  // Keine Gefahr, kein Gegner in der Spalte: zu einem Gegner gehen.
  if (!enemyAt(f, f.col) && f.enemies.length > 0) {
    for (const d of low) {
      const to = reachable(c, f.col, d.p, d.k).find((col) => enemyAt(f, col));
      if (to !== undefined && has(put(d, 'mov', to))) return put(d, 'mov', to);
    }
  }

  // Rest in den Beutel.
  const rest = low.find((d) => has(put(d, 'trick'))) || low[0];
  return has(put(rest, 'trick')) ? put(rest, 'trick') : put(rest, 'mov', reachable(c, f.col, rest.p, rest.k)[0]);
}
