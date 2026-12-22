// Zufallsströme. Jeder Wurf hängt nur vom Haupt-Startwert und seinem Namen ab,
// nicht von der Zahl der Züge davor (Entscheidung D3, Architektur Kapitel 4).

/** mulberry32: Generator mit 32-Bit-Zustand, liefert Zahlen in [0, 1). Gleich wie im Kern. */
export function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** FNV-1a über einen Text, 32 Bit. */
function fnv1a(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/** Generator für einen benannten Strom, z. B. stream(master, 'roll', kampf, zug, wurf). */
export function stream(master, ...parts) {
  return mulberry32((fnv1a(parts.join('|')) ^ Math.imul(master >>> 0, 0x9e3779b1)) >>> 0);
}

/** Ganze Zahl in [0, n). */
export function pick(rng, n) {
  return Math.floor(rng() * n);
}
