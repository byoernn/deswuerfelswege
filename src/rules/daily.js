// Täglicher Streifzug: Startwert aus dem Datum, Plan des Tages.
// Der Startwert sind die ersten 32 Bit von SHA-256 über "daily:" + Datum (JJJJ-MM-TT).
// Jedes Gerät rechnet ihn ohne Netz und ohne Web Crypto (geht auch ohne sicheren Kontext).
import { stream, pick } from './random.js';

const K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

/** SHA-256 über einen Text (UTF-8). Liefert 8 Wörter zu je 32 Bit. */
export function sha256(text) {
  const bytes = new TextEncoder().encode(text);
  const len = Math.ceil((bytes.length + 9) / 64) * 64;
  const buf = new Uint8Array(len);
  buf.set(bytes);
  buf[bytes.length] = 0x80;
  const bits = bytes.length * 8;
  const dv = new DataView(buf.buffer);
  dv.setUint32(len - 8, Math.floor(bits / 2 ** 32));
  dv.setUint32(len - 4, bits >>> 0);
  const H = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]);
  const W = new Uint32Array(64);
  const rot = (x, n) => (x >>> n) | (x << (32 - n));
  for (let o = 0; o < len; o += 64) {
    for (let i = 0; i < 16; i++) W[i] = dv.getUint32(o + i * 4);
    for (let i = 16; i < 64; i++) {
      const s0 = rot(W[i - 15], 7) ^ rot(W[i - 15], 18) ^ (W[i - 15] >>> 3);
      const s1 = rot(W[i - 2], 17) ^ rot(W[i - 2], 19) ^ (W[i - 2] >>> 10);
      W[i] = (W[i - 16] + s0 + W[i - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const t1 = (h + (rot(e, 6) ^ rot(e, 11) ^ rot(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + W[i]) >>> 0;
      const t2 = ((rot(a, 2) ^ rot(a, 13) ^ rot(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) >>> 0;
      h = g; g = f; f = e; e = (d + t1) >>> 0; d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    H[0] += a; H[1] += b; H[2] += c; H[3] += d; H[4] += e; H[5] += f; H[6] += g; H[7] += h;
  }
  return Array.from(H);
}

export const DATE_RE = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

/** Datum des Tages in UTC, Format JJJJ-MM-TT. Der Tag wechselt um 00:00 UTC. */
export function todayUTC(now = new Date()) {
  return now.toISOString().slice(0, 10);
}

/** Startwert des Tages: die ersten 32 Bit von SHA-256("daily:" + Datum). */
export function dailySeed(date) {
  return sha256(`daily:${date}`)[0] >>> 0;
}

/** Plan des Tages: Kapitel, Rolle, Regel, Start-Fundstück und Proviant (`life`, zusätzliches Leben). Hängt nur vom Startwert ab. */
export function dailyPlan(c, seed) {
  const r = stream(seed, 'daily');
  const chapter = c.chapters[pick(r, c.chapters.length)].id;
  const hero = c.roles[pick(r, c.roles.length)];
  const role = hero.id;
  const rule = c.dailies.rules[pick(r, c.dailies.rules.length)].id;
  // Ein Fundstück für eine Seitenart nützt nur einer Rolle, die mit der Art startet.
  const pool = c.relics.filter((x) => !c.dailies.noStartRelic.includes(x.id) && (!x.kind || hero.dice.some((d) => d.some((f) => f.k === x.kind))));
  const relic = pool[pick(r, pool.length)].id;
  return { chapter, role, rule, relic, difficulty: c.dailies.difficulty, life: c.dailies.life };
}
