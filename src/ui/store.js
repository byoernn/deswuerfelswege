// Speicher auf dem Gerät. Alle Schlüssel beginnen mit „dww.v1.“.
// localStorage kann fehlen oder werfen (privater Modus, WebView); dann läuft das Spiel ohne Speichern.
const PREFIX = 'dww.v1.';
// Rückfallkopie: der Stand vor dem letzten Einspielen. Sie gehört nicht in eine Sicherung.
const PREVIOUS = 'previous';

function ls() {
  try { return window.localStorage; } catch { return null; }
}

/** Schlüssel des Spiels ohne Präfix. */
function keys() {
  const l = ls();
  const out = [];
  for (let i = 0; l && i < l.length; i++) {
    const k = l.key(i);
    if (k?.startsWith(PREFIX)) out.push(k.slice(PREFIX.length));
  }
  return out;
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
  /** Gespeicherter Text eines Werts. Daran erkennt ein Fenster, dass ein anderes inzwischen gespeichert hat. */
  raw(key) {
    try { return ls()?.getItem(PREFIX + key) ?? null; } catch { return null; }
  },
  set(key, value) {
    try { ls()?.setItem(PREFIX + key, JSON.stringify(value)); } catch { /* voll oder gesperrt */ }
  },
  remove(key) {
    try { ls()?.removeItem(PREFIX + key); } catch { /* gesperrt */ }
  },
  /** Alle Werte des Spiels als Objekt (für „Spielstand sichern“). Ein unlesbarer Wert fehlt, der Rest bleibt. */
  dump() {
    const out = {};
    try {
      for (const k of keys()) {
        const v = k === PREVIOUS ? undefined : this.get(k);
        if (v !== undefined) out[k] = v;
      }
    } catch { /* gesperrt */ }
    return out;
  },
  /** Stand vor dem letzten Einspielen als Objekt, oder null. */
  previous() {
    const p = this.get(PREVIOUS, null);
    return p && typeof p === 'object' && p.profile ? p : null;
  },
  /**
   * Alle Werte durch `data` ersetzen. Der alte Stand liegt danach in der Rückfallkopie.
   * Schlägt ein Schritt fehl (Speicher voll), steht alles wieder wie vorher. Liefert true bei Erfolg.
   */
  replace(data) {
    const l = ls();
    if (!l) return false;
    let before;
    try { before = keys().map((k) => [PREFIX + k, l.getItem(PREFIX + k)]); } catch { return false; }
    const wipe = () => { for (const k of keys()) if (k !== PREVIOUS) l.removeItem(PREFIX + k); };
    try {
      l.setItem(PREFIX + PREVIOUS, JSON.stringify(this.dump()));
      wipe();
      for (const [k, v] of Object.entries(data)) l.setItem(PREFIX + k, JSON.stringify(v));
      return true;
    } catch {
      try {
        wipe();
        l.removeItem(PREFIX + PREVIOUS);
        for (const [k, raw] of before) l.setItem(k, raw);
      } catch { /* gesperrt */ }
      return false;
    }
  },
  /** Alle Werte des Spiels löschen, auch die Rückfallkopie. */
  clear() {
    try { for (const k of keys()) this.remove(k); } catch { /* gesperrt */ }
  },
};
