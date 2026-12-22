// Ton (M5): kurze Klänge, im Browser mit der Web Audio API erzeugt. Keine Audiodateien, keine Musik.
// Stil: warm, hölzern, cartoonhaft, leise. Jeder Klang variiert die Tonhöhe leicht (±5 %),
// damit er bei Wiederholung nicht nervt. Der AudioContext entsteht erst beim ersten unlock() oder play().
// Ohne Web Audio (Node, alte Browser) tut das Modul nichts und wirft nie.

export const SOUNDS = ['roll', 'place', 'pick', 'attack', 'hit', 'block', 'hurt', 'heal', 'coin', 'step', 'click', 'reward', 'victory', 'defeat', 'guardian', 'poison', 'reroll'];

const MASTER = 0.35;
let enabled = true;
let ctx = null;
let master = null;
let noiseBuf = null;

export function setSoundEnabled(on) { enabled = !!on; }
export function soundEnabled() { return enabled; }

function audioCtor() {
  const g = typeof globalThis !== 'undefined' ? globalThis : {};
  const w = g.window || g;
  return w.AudioContext || w.webkitAudioContext || null;
}

function ensure() {
  if (ctx) return ctx;
  const Ctor = audioCtor();
  if (!Ctor) return null;
  ctx = new Ctor();
  setup(ctx);
  return ctx;
}

// Gemeinsamer Ausgang: Master-Gain und sanfter Begrenzer gegen Spitzen.
function setup(c) {
  const comp = c.createDynamicsCompressor();
  comp.threshold.value = -10; comp.knee.value = 6; comp.ratio.value = 6;
  comp.attack.value = 0.002; comp.release.value = 0.1;
  master = c.createGain();
  master.gain.value = MASTER;
  master.connect(comp).connect(c.destination);
  // 1 s weißes Rauschen, wird für alle Rauschklänge wiederverwendet.
  noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
}

export function unlock() {
  try {
    const c = ensure();
    if (c && c.state === 'suspended' && c.resume) c.resume().catch(() => {});
  } catch { /* still weiter */ }
}

export function play(name) {
  try {
    if (!enabled || typeof name !== 'string' || !Object.hasOwn(RECIPES, name)) return;
    const c = ensure();
    if (!c) return;
    if (c.state === 'suspended' && c.resume) c.resume().catch(() => {});
    RECIPES[name](c, master, c.currentTime + 0.005, vary());
  } catch { /* Ton darf das Spiel nie stören */ }
}

// Für Tests und Hörprobe: Klang in einen beliebigen (Offline-)Kontext rendern.
export function renderInto(c, name, dest = c.destination, rate = 1) {
  if (!noiseBuf || noiseBuf.sampleRate !== c.sampleRate) {
    noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const g = c.createGain();
  g.gain.value = MASTER;
  g.connect(dest);
  RECIPES[name](c, g, 0.005, rate);
}

const vary = () => 1 + (Math.random() * 2 - 1) * 0.05;

// ---------- Bausteine ----------

// Ton mit Hüllkurve: Anstieg a, Abfall bis t+len. Optional Gleiten der Frequenz auf f2.
function tone(c, out, t, { f, f2, len, vol = 0.5, type = 'sine', a = 0.004 }) {
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + len);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(out);
  o.start(t);
  o.stop(t + len + 0.02);
}

// Gefiltertes Rauschen: Bandpass bei f (optional Gleiten auf f2), Güte q.
function noise(c, out, t, { f, f2, q = 1, len, vol = 0.5, a = 0.002, type = 'bandpass' }) {
  const s = c.createBufferSource();
  s.buffer = noiseBuf;
  const flt = c.createBiquadFilter();
  flt.type = type;
  flt.frequency.setValueAtTime(f, t);
  if (f2) flt.frequency.exponentialRampToValueAtTime(f2, t + len);
  flt.Q.value = q;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(vol, t + a);
  g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  s.connect(flt).connect(g).connect(out);
  s.start(t, Math.random() * 0.5);
  s.stop(t + len + 0.02);
}

// Holzklick: kurzer Rauschimpuls plus gedämpfter Resonanzton.
function knock(c, out, t, f, vol = 0.5, len = 0.05) {
  noise(c, out, t, { f: f * 2.2, q: 4, len: len * 0.6, vol: vol * 0.8 });
  tone(c, out, t, { f, f2: f * 0.85, len, vol: vol * 0.7, type: 'triangle', a: 0.002 });
}

// ---------- Klänge ----------
// Jede Funktion bekommt Kontext, Ausgang, Startzeit und Tonhöhenfaktor r (0,95 bis 1,05).

const RECIPES = {
  // Holzwürfel klackern: 2 bis 4 kurze Klicks in unregelmäßigem Abstand.
  roll(c, out, t, r) {
    const n = 2 + Math.floor(Math.random() * 3);
    let dt = 0;
    for (let i = 0; i < n; i++) {
      knock(c, out, t + dt, (700 + Math.random() * 300) * r, 0.5 - i * 0.07, 0.04);
      dt += 0.035 + Math.random() * 0.04;
    }
  },
  // Würfel auf Holz legen: ein satter, tiefer Klopfer.
  place(c, out, t, r) {
    knock(c, out, t, 420 * r, 0.6, 0.08);
    tone(c, out, t, { f: 160 * r, f2: 110 * r, len: 0.09, vol: 0.35 });
  },
  // Würfel aufnehmen: heller, kurzer Klick mit kleinem Aufwärtsschwung.
  pick(c, out, t, r) {
    knock(c, out, t, 900 * r, 0.35, 0.03);
    tone(c, out, t + 0.01, { f: 520 * r, f2: 780 * r, len: 0.06, vol: 0.15, type: 'triangle' });
  },
  // Nadelstich: kurzes Wusch-Rauschen, das nach oben fegt, mit feinem Stich am Ende.
  attack(c, out, t, r) {
    noise(c, out, t, { f: 600 * r, f2: 3200 * r, q: 1.5, len: 0.14, vol: 0.75, a: 0.04 });
    tone(c, out, t + 0.11, { f: 1800 * r, f2: 1400 * r, len: 0.05, vol: 0.12, type: 'triangle' });
  },
  // Gegner getroffen: dumpfer Tock.
  hit(c, out, t, r) {
    tone(c, out, t, { f: 190 * r, f2: 80 * r, len: 0.14, vol: 0.7 });
    noise(c, out, t, { f: 500 * r, q: 1, len: 0.05, vol: 0.4, type: 'lowpass' });
  },
  // Deckung: zwei hölzerne Klopfer auf einen kleinen Schild.
  block(c, out, t, r) {
    knock(c, out, t, 330 * r, 0.55, 0.07);
    knock(c, out, t + 0.07, 300 * r, 0.4, 0.08);
  },
  // Pip getroffen: kurzes Quieken nach oben, dann dumpf.
  hurt(c, out, t, r) {
    tone(c, out, t, { f: 900 * r, f2: 1500 * r, len: 0.08, vol: 0.18, type: 'triangle', a: 0.01 });
    tone(c, out, t + 0.06, { f: 170 * r, f2: 90 * r, len: 0.12, vol: 0.55 });
  },
  // Heilen: sanftes Glöckchen, drei Töne aufwärts.
  heal(c, out, t, r) {
    [880, 1109, 1319].forEach((f, i) => {
      tone(c, out, t + i * 0.06, { f: f * r, len: 0.16, vol: 0.2, a: 0.005 });
      tone(c, out, t + i * 0.06, { f: f * 2.01 * r, len: 0.08, vol: 0.05 });
    });
  },
  // Krümel in den Beutel: leises Rascheln und ein heller Pling.
  coin(c, out, t, r) {
    noise(c, out, t, { f: 2500 * r, q: 2, len: 0.06, vol: 0.25 });
    tone(c, out, t + 0.03, { f: 1568 * r, len: 0.1, vol: 0.16, type: 'triangle' });
    tone(c, out, t + 0.07, { f: 2093 * r, len: 0.12, vol: 0.12, type: 'triangle' });
  },
  // Pfoten tappen: zwei weiche, gedämpfte Tapser.
  step(c, out, t, r) {
    for (let i = 0; i < 2; i++) {
      noise(c, out, t + i * 0.09, { f: 700 * r, q: 0.8, len: 0.04, vol: 0.35, type: 'lowpass' });
      tone(c, out, t + i * 0.09, { f: (240 - i * 30) * r, f2: 150 * r, len: 0.05, vol: 0.2 });
    }
  },
  // Knopf: kleiner, trockener Holzklick.
  click(c, out, t, r) {
    knock(c, out, t, 1200 * r, 0.3, 0.025);
  },
  // Fanfare: drei Töne aufwärts, der letzte länger.
  reward(c, out, t, r) {
    [[523, 0.1], [659, 0.1], [784, 0.24]].forEach(([f, len], i) => {
      tone(c, out, t + i * 0.1, { f: f * r, len, vol: 0.22, type: 'triangle', a: 0.008 });
      tone(c, out, t + i * 0.1, { f: f * 2 * r, len: len * 0.6, vol: 0.05 });
    });
  },
  // Sieg: fröhliche Melodie aus 5 Tönen, unter 1,2 s.
  victory(c, out, t, r) {
    const notes = [[523, 0, 0.12], [659, 0.12, 0.12], [784, 0.24, 0.12], [659, 0.36, 0.1], [1047, 0.48, 0.5]];
    for (const [f, at, len] of notes) {
      tone(c, out, t + at, { f: f * r, len, vol: 0.22, type: 'triangle', a: 0.008 });
      tone(c, out, t + at, { f: f * 2 * r, len: len * 0.5, vol: 0.05 });
    }
    knock(c, out, t + 0.48, 600 * r, 0.25, 0.05);
  },
  // Niederlage: absteigend und traurig, unter 1 s.
  defeat(c, out, t, r) {
    [[392, 0, 0.2], [349, 0.2, 0.2], [311, 0.4, 0.45]].forEach(([f, at, len], i) => {
      tone(c, out, t + at, { f: f * r, f2: i === 2 ? f * 0.94 * r : undefined, len, vol: 0.22, type: 'triangle', a: 0.02 });
    });
  },
  // Wächter tritt auf: tiefer Gong mit Trommelschlag.
  guardian(c, out, t, r) {
    tone(c, out, t, { f: 82 * r, f2: 70 * r, len: 0.9, vol: 0.6, a: 0.005 });
    tone(c, out, t, { f: 196 * r, len: 0.6, vol: 0.15, a: 0.01 });
    tone(c, out, t, { f: 277 * r, len: 0.4, vol: 0.08, a: 0.01 });
    noise(c, out, t, { f: 180 * r, q: 1, len: 0.15, vol: 0.5, type: 'lowpass' });
  },
  // Gift: drei Blasen, die aufsteigen und platzen.
  poison(c, out, t, r) {
    for (let i = 0; i < 3; i++) {
      const f = (260 + Math.random() * 120) * r;
      tone(c, out, t + i * 0.06 + Math.random() * 0.02, { f, f2: f * 2.2, len: 0.05, vol: 0.3, a: 0.004 });
    }
  },
  // Neu würfeln: Würfel im Becher schütteln, rasches Rasseln.
  reroll(c, out, t, r) {
    noise(c, out, t, { f: 1500 * r, q: 2, len: 0.2, vol: 0.2, a: 0.03 });
    for (let i = 0; i < 6; i++) knock(c, out, t + i * 0.03 + Math.random() * 0.012, (800 + Math.random() * 400) * r, 0.22, 0.025);
  },
};
