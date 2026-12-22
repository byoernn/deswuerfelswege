// Speicher auf dem Gerät. Alle Schlüssel beginnen mit „dww.v1.“.
// localStorage kann fehlen oder werfen (privater Modus, WebView); dann läuft das Spiel ohne Speichern.
const PREFIX = 'dww.v1.';

function ls() {
  try { return window.localStorage; } catch { return null; }
}

export const store = {
  get(key, fallback) {
    try {
      const raw = ls()?.getItem(PREFIX + key);
      return raw == null ? fallback : JSON.parse(raw);
    } catch {
      return fallback;
    }
  },
  set(key, value) {
    try { ls()?.setItem(PREFIX + key, JSON.stringify(value)); } catch { /* voll oder gesperrt */ }
  },
  remove(key) {
    try { ls()?.removeItem(PREFIX + key); } catch { /* gesperrt */ }
  },
  /** Alle Werte des Spiels als Objekt (für „Spielstand sichern“). */
  dump() {
    const out = {};
    try {
      const l = ls();
      for (let i = 0; l && i < l.length; i++) {
        const k = l.key(i);
        if (k?.startsWith(PREFIX)) out[k.slice(PREFIX.length)] = JSON.parse(l.getItem(k));
      }
    } catch { /* gesperrt */ }
    return out;
  },
  /** Alle Werte des Spiels löschen. */
  clear() {
    for (const k of Object.keys(this.dump())) this.remove(k);
  },
};
