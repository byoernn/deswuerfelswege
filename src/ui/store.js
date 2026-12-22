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
};
