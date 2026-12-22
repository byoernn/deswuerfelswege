// Weg eines Abschnitts: Reihen von unten nach oben, Knoten in Bahnen, Verbindungen zur nächsten Reihe.
// Ganz oben wartet der Wächter. Der Weg hängt nur vom Haupt-Startwert und der Nummer des Abschnitts ab.
import { stream, pick } from './random.js';

export const NODE_TYPES = ['fight', 'elite', 'bench', 'supply', 'event', 'guardian'];

function weighted(r, weights) {
  const entries = Object.entries(weights).filter(([, w]) => w > 0);
  let x = r() * entries.reduce((sum, [, w]) => sum + w, 0);
  for (const [k, w] of entries) {
    x -= w;
    if (x < 0) return k;
  }
  return entries.at(-1)[0];
}

/**
 * Neuer Weg für Abschnitt `section`.
 * Liefert { rows: [[{ lane, type, next: [Index in der nächsten Reihe] }]] }; die letzte Reihe ist der Wächter.
 */
export function makeMap(c, master, section) {
  const cfg = c.story.map;
  const r = stream(master, 'map', section);
  const rows = [];
  for (let row = 0; row < cfg.rows; row++) {
    const count = row === 0 ? cfg.lanes : 2 + pick(r, cfg.lanes - 1);
    const lanes = [...Array(cfg.lanes).keys()];
    while (lanes.length > count) lanes.splice(pick(r, lanes.length), 1);
    rows.push(lanes.map((lane) => {
      let type = row === 0 ? cfg.first : weighted(r, cfg.weights);
      if (type === 'elite' && row === cfg.noEliteRow) type = 'fight';
      return { lane, type, next: [] };
    }));
  }
  // Keine zwei gleichen Nicht-Kampf-Knoten in einer Reihe: der zweite wird Kampf.
  for (const nodes of rows) {
    const seen = new Set();
    for (const n of nodes) {
      if (n.type !== 'fight' && seen.has(n.type)) n.type = 'fight';
      seen.add(n.type);
    }
  }
  // Verbindungen: zur gleichen oder benachbarten Bahn; jeder Knoten hat Vorgänger und Nachfolger.
  for (let row = 0; row < rows.length - 1; row++) {
    const a = rows[row];
    const b = rows[row + 1];
    a.forEach((n) => {
      b.forEach((m, j) => { if (Math.abs(m.lane - n.lane) <= 1) n.next.push(j); });
      if (n.next.length === 0) {
        let best = 0;
        b.forEach((m, j) => { if (Math.abs(m.lane - n.lane) < Math.abs(b[best].lane - n.lane)) best = j; });
        n.next.push(best);
      }
    });
    b.forEach((m, j) => {
      if (a.some((n) => n.next.includes(j))) return;
      let best = 0;
      a.forEach((n, i) => { if (Math.abs(m.lane - n.lane) < Math.abs(m.lane - a[best].lane)) best = i; });
      a[best].next.push(j);
      a[best].next.sort((x, y) => x - y);
    });
  }
  rows.at(-1).forEach((n) => { n.next = [0]; });
  rows.push([{ lane: Math.floor(cfg.lanes / 2), type: 'guardian', next: [] }]);
  return { rows };
}

/** Knoten, die als Nächstes wählbar sind: Indizes in der nächsten Reihe. */
export function nextChoices(map, pos) {
  if (!pos) return map.rows[0].map((_, i) => i);
  return map.rows[pos.row].at(pos.i)?.next ?? [];
}
