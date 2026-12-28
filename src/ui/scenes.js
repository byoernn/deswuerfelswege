// Szenenbilder: Abschnitte, Ereignisse, Pip in jeder Rolle und das Ende.
// Stil: Bilderbuch bei Kerzenlicht, Schichten Hintergrund, Mittelgrund, Vordergrund.
// Nur Formen, kein Text. Bildformat 360 × 200. Animationen: public/styles.css, Block „Animationen der Grafik“.
import {
  storeroom, pipRig, mauzRig, fly, uid, bone, lin, rad, rnd, shadow, twinkle, candle, barrel, sack, motes,
  vignette, lightPool, plankWall, floorBoards, cornerWeb, jar, foreground, mausefalle,
  setLite, setDepth, depth, tex, ink, pen, hair, tufts, furFill, paw, mix, eye, shelf, inkify,
} from './art.js';

const svg = (body, cls = 'scene') => `<svg class="${cls}" viewBox="0 0 360 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">${body}</svg>`;
const f1 = (n) => Math.round(n * 10) / 10;

/** Pip steht mit den Füßen auf (x, y), Maßstab s. o.flip: schaut nach rechts. gear === null: kein Pip. */
function pipAt(x, y, s = 1, gear = 'nadelfechter', o = {}) {
  if (gear === null) return '';
  return `<g transform="translate(${x} ${f1(y - 18 * s)}) scale(${o.flip ? -s : s} ${s})">${pipRig(gear, o)}</g>`;
}

// ---------- Bausteine ----------

/** Mauerwerk: unterschiedlich große, leicht schiefe Steine mit Lichtkante oben links, Schatten unten rechts und Textur. */
function bricks(k, x0, y0, x1, y1, { seed = 4, h = 12, w = 26, tones = ['#5a3e2c', '#4a3224', '#664834', '#3e2a1e'], mortar = '#21140c', texture = true } = {}) {
  const r = rnd(seed);
  let out = '', hi = '', lo = '';
  for (let y = y0, row = 0; y < y1; row++) {
    const hh = Math.min(h * (0.85 + r() * 0.3), y1 - y);
    if (hh < 3) break;
    for (let x = x0 - r() * w * 0.6; x < x1;) {
      const ww = w * (0.7 + r() * 0.6), xa = Math.max(x, x0), xb = Math.min(x + ww, x1);
      if (xb - xa >= 3) {
        const j = () => f1((r() - 0.5) * 1.2), a = f1(xa + 0.9), b = f1(y + 0.9), c = f1(xb - 0.9), d = f1(y + hh - 0.9);
        out += `<path d="M${a + 1.6} ${b + j()} L${c - 1.6} ${b + j()} Q${c} ${b} ${c + j()} ${b + 1.6} L${c + j()} ${d - 1.6} Q${c} ${d} ${c - 1.6} ${d + j()} L${a + 1.6} ${d + j()} Q${a} ${d} ${a + j()} ${d - 1.6} L${a + j()} ${b + 1.6} Q${a} ${b} ${a + 1.6} ${b}Z" fill="${mix(tones[Math.floor(r() * tones.length)], '#000000', r() * 0.15)}"/>`;
        hi += `M${a + 1} ${f1(d - 2)} L${a + 1} ${b + 1} L${f1(c - 2)} ${b + 1} `;
        lo += `M${f1(a + 2)} ${f1(d - 0.4)} L${f1(c - 0.4)} ${f1(d - 0.4)} L${f1(c - 0.4)} ${f1(b + 2)} `;
        if (r() > 0.75) lo += `M${f1(a + (c - a) * r())} ${b + 1} l${f1(2 + r() * 3)} ${f1(2 + r() * 3)} l-1 3 `;
      }
      x += ww;
    }
    y += hh;
  }
  return `<rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="${mortar}"/>${out}
    <path d="${hi}" stroke="#ffe0b8" stroke-width=".8" fill="none" opacity=".16"/><path d="${lo}" stroke="#000" stroke-width="1" fill="none" opacity=".35"/>
    ${texture ? tex(k, 'stone', x0, y0, x1 - x0, y1 - y0, 0.85) : ''}
    <defs>${lin(`${k}bk${x0}`, 0, 0, 0, 1, [[0, '#fff', 0.06], [1, '#000', 0.3]])}</defs><rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="url(#${k}bk${x0})"/>`;
}

/** Feuer mit Flammenzungen, Glut und Funken. (x, y) ist die Mitte der Glut. */
function fire(k, x, y, s = 1) {
  const tongue = (dx, h, w, cls, fill) => bone(cls, f1(x + dx * s), y, `<path d="M${f1(x + (dx - w) * s)} ${y} C${f1(x + (dx - w) * s)} ${f1(y - h * 0.5 * s)} ${f1(x + (dx - w * 0.2) * s)} ${f1(y - h * 0.6 * s)} ${f1(x + dx * s)} ${f1(y - h * s)} C${f1(x + (dx + w * 0.3) * s)} ${f1(y - h * 0.6 * s)} ${f1(x + (dx + w) * s)} ${f1(y - h * 0.5 * s)} ${f1(x + (dx + w) * s)} ${y}Z" fill="${fill}"/>`);
  return `<defs>${lin(`${k}fo`, 0, 1, 0, 0, [[0, '#ffcf4a'], [0.5, '#ff8a2a'], [1, '#d8401a', 0.6]])}${lin(`${k}fi`, 0, 1, 0, 0, [[0, '#fffbe0'], [0.6, '#ffd84a'], [1, '#ffb030', 0.6]])}</defs>
    ${tongue(-12, 30, 9, 'a-flame f2', `url(#${k}fo)`)}${tongue(12, 34, 9, 'a-flame f3', `url(#${k}fo)`)}${tongue(0, 46, 13, 'a-flame', `url(#${k}fo)`)}
    ${tongue(-4, 26, 7, 'a-flame f3', `url(#${k}fi)`)}${tongue(6, 22, 6, 'a-flame f2', `url(#${k}fi)`)}
    <path d="M${f1(x - 26 * s)} ${y + 2} q${f1(10 * s)} ${f1(-8 * s)} ${f1(20 * s)} ${f1(-2 * s)} q${f1(8 * s)} ${f1(-6 * s)} ${f1(18 * s)} 0 q${f1(8 * s)} ${f1(-5 * s)} ${f1(14 * s)} 2Z" fill="#3a1a0a"/>
    <path d="M${f1(x - 24 * s)} ${y + 1} l${f1(14 * s)} ${f1(-5 * s)} M${f1(x - 4 * s)} ${y} l${f1(16 * s)} ${f1(-4 * s)} M${f1(x + 8 * s)} ${y + 2} l${f1(12 * s)} ${f1(-6 * s)}" stroke="#5a3218" stroke-width="${f1(4 * s)}" stroke-linecap="round"/>
    <g fill="#ff7a2a">${[-18, -6, 6, 16].map((d, i) => `<circle cx="${f1(x + d * s)}" cy="${y + 1}" r="${f1((1.4 + (i % 2)) * s)}"/>`).join('')}</g>
    ${[-8, 4, 12, -14].map((d, i) => bone(`a-spark p${i}`, f1(x + d * s), f1(y - 30 * s), `<circle cx="${f1(x + d * s)}" cy="${f1(y - 30 * s)}" r="${f1(1.1 * s)}" fill="#ffd27a"/>`)).join('')}`;
}

/** Dampf- oder Rauchwolken, die aufsteigen. */
function steam(x, y, n = 3, color = '#efe6d6', o = 0.35, r = 7) {
  const id = uid('st');
  return `<defs>${rad(id, 0.5, 0.5, 0.5, [[0, color, o], [0.6, color, o * 0.45], [1, color, 0]])}</defs>${Array.from({ length: n }, (_, i) => bone(`a-steam r${i}`, x + (i % 2 ? 5 : -4), y, `<circle cx="${x + (i % 2 ? 5 : -4)}" cy="${y}" r="${r}" fill="url(#${id})"/>`)).join('')}`;
}

/** Hängendes Bündel (Kräuter, Zwiebeln, Knoblauch, Kelle, Pfanne). (x, y) ist der Haken. */
function hanging(x, y, kind, cls) {
  const body = {
    herbs: `<path d="M${x} ${y} V${y + 8}" stroke="#7a5228" stroke-width="1"/><path d="M${x - 2} ${y + 8} h4" stroke="#b0623a" stroke-width="2.4"/>
      <path d="M${x} ${y + 9} C${x - 8} ${y + 16} ${x - 9} ${y + 26} ${x - 5} ${y + 36} C${x - 2} ${y + 28} ${x + 2} ${y + 28} ${x + 5} ${y + 36} C${x + 9} ${y + 26} ${x + 8} ${y + 16} ${x} ${y + 9}Z" fill="#5d8f4a"/>
      <path d="M${x} ${y + 10} L${x - 4} ${y + 32} M${x} ${y + 10} L${x + 4} ${y + 32} M${x} ${y + 10} V${y + 34}" stroke="#8fc070" stroke-width=".8" opacity=".8"/>
      <path d="M${x - 6} ${y + 18} l-3 2 M${x + 6} ${y + 20} l3 1 M${x - 4} ${y + 26} l-3 3" stroke="#7fb069" stroke-width="2" stroke-linecap="round"/>`,
    onions: `<path d="M${x} ${y} C${x - 2} ${y + 16} ${x + 2} ${y + 30} ${x} ${y + 44}" stroke="#c9a060" stroke-width="2" fill="none"/>
      ${[[0, 10, 7], [-5, 20, 7.5], [5, 28, 7], [-3, 38, 6.4]].map(([dx, dy, r]) => `<ellipse cx="${x + dx}" cy="${y + dy}" rx="${r}" ry="${f1(r * 0.9)}" fill="#c98a3e"/><path d="M${f1(x + dx - r * 0.5)} ${f1(y + dy - r * 0.6)} Q${f1(x + dx - r * 0.9)} ${y + dy} ${f1(x + dx - r * 0.4)} ${f1(y + dy + r * 0.7)}" stroke="#ffd08a" stroke-width="1" fill="none" opacity=".6"/><path d="M${x + dx} ${f1(y + dy - r * 0.9)} V${f1(y + dy + r * 0.8)}" stroke="#8a5220" stroke-width=".6" opacity=".6"/>`).join('')}`,
    garlic: `<path d="M${x} ${y} V${y + 10}" stroke="#c9a060" stroke-width="1.4"/>
      ${[[-4, 16], [4, 18], [0, 24]].map(([dx, dy]) => `<path d="M${x + dx} ${y + dy - 7} C${x + dx - 7} ${y + dy - 2} ${x + dx - 6} ${y + dy + 6} ${x + dx} ${y + dy + 6} C${x + dx + 6} ${y + dy + 6} ${x + dx + 7} ${y + dy - 2} ${x + dx} ${y + dy - 7}Z" fill="#efe4d0"/><path d="M${x + dx} ${y + dy - 5} V${y + dy + 5} M${x + dx - 3} ${y + dy - 2} Q${x + dx - 4} ${y + dy + 2} ${x + dx - 2} ${y + dy + 5}" stroke="#b8a88a" stroke-width=".6" fill="none"/>`).join('')}`,
    ladle: `<path d="M${x} ${y} V${y + 30}" stroke="#8a8f94" stroke-width="2"/><path d="M${x - 7} ${y + 30} Q${x} ${y + 42} ${x + 7} ${y + 30}Z" fill="#9aa1a7"/><path d="M${x - 5} ${y + 32} Q${x - 2} ${y + 37} ${x + 2} ${y + 37}" stroke="#eef3f6" stroke-width="1" fill="none" opacity=".7"/>`,
    pan: `<path d="M${x} ${y} V${y + 8}" stroke="#2a2a2e" stroke-width="1.4"/><circle cx="${x}" cy="${y + 24}" r="15" fill="#2a2624"/><circle cx="${x}" cy="${y + 24}" r="12" fill="#3a3430"/><path d="M${x} ${y + 9} V${y - 2}" stroke="#2a2624" stroke-width="3"/><path d="M${x - 10} ${y + 18} A12 12 0 0 1 ${x - 2} ${y + 12}" stroke="#d9a060" stroke-width="1.4" fill="none" opacity=".5"/>`,
  }[kind];
  return bone(cls, x, y, body);
}

/** Schlafende Gans: Kopf auf dem Rücken, atmet. */
function sleepingGoose(...a) { return inkify(sleepingGoose0(...a), 0.7, '#2a2018'); }
function sleepingGoose0(x, y, s = 1) {
  return `<g transform="translate(${x} ${y}) scale(${s})">${shadow(0, 2, 30, 4)}
    ${bone('a-breathe', 0, 2, `<path d="M-28 0 C-32 -14 -16 -24 2 -24 C18 -24 30 -16 32 -6 L40 -14 L38 -2 C34 4 16 4 -28 0Z" fill="#f3efe6"/>
      <path d="M-24 -6 C-14 -18 6 -20 24 -12 C20 -4 6 0 -14 0Z" fill="#e2dccf"/>
      <path d="M-18 -10 q6 4 12 0 M-6 -12 q6 4 12 0 M6 -12 q6 4 12 0 M-12 -5 q6 4 12 0 M2 -6 q6 4 12 0" stroke="#b5ad9f" stroke-width=".8" fill="none"/>
      <path d="M-26 -10 C-22 -20 -6 -26 10 -24" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round" opacity=".8"/>
      <path d="M-30 -8 C-36 -16 -30 -24 -22 -22 C-18 -20 -18 -14 -22 -10Z" fill="#faf7f0"/>
      <path d="M-30 -14 L-36 -12 L-30 -10Z" fill="#e8822a"/>
      <path d="M-26 -18 q2 1.4 4 0" stroke="#2a1a10" stroke-width=".9" fill="none"/>`)}
  </g>`;
}

/** Bein eines Menschen: Hosenbein mit Falten und Stiefel, stampft im Takt. (x, y) ist die Sohle. */
function boot(...a) { return inkify(boot0(...a), 0.9, '#120a06', true); }
function boot0(x, y, s, cls, tone = '#4a2e1c', cloth = '#4e5236') {
  return bone(cls, x, y, `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M-17 -60 C-21 -140 -19 -220 -15 -320 H27 C29 -220 27 -140 23 -60Z" fill="${cloth}"/>
    <path d="M-17 -60 C-21 -140 -19 -220 -15 -320 H-5 C-8 -220 -9 -140 -6 -60Z" fill="#000" opacity=".25"/>
    <path d="M16 -70 C20 -140 20 -220 18 -320" stroke="#fff" stroke-width="3" fill="none" opacity=".12"/>
    <path d="M-12 -78 q10 -7 24 -2 M-14 -98 q12 -8 30 -1 M-10 -124 q8 -6 22 -2 M4 -150 q3 -24 1 -48" stroke="#000" stroke-width="2" fill="none" opacity=".3" stroke-linecap="round"/>
    <path d="M-13 -70 V-32 C-13 -22 -19 -13 -33 -9 C-41 -7 -41 0 -35 0 H15 C19 0 19 -6 19 -14 V-70Z" fill="${tone}"/>
    <path d="M-15 -72 H21 V-58 Q3 -53 -15 -58Z" fill="#7a5638"/><path d="M-15 -58 Q3 -53 21 -58" stroke="#2a1a10" stroke-width="1.6" fill="none"/>
    <path d="M-37 0 H17" stroke="#140a04" stroke-width="4" stroke-linecap="round"/>
    <path d="M-8 -52 V-30 C-10 -22 -16 -16 -29 -12" stroke="#c89a6a" stroke-width="2.4" fill="none" opacity=".45" stroke-linecap="round"/>
    <path d="M14 -66 V-18" stroke="#000" stroke-width="3" opacity=".3"/>
  </g>`);
}

// ---------- Abschnitte ----------

function kitchen(gear, calm = false) {
  const k = uid('kc');
  return svg(`<rect width="360" height="200" fill="#1e120a"/>
    <defs>${lin(`${k}w`, 0, 0, 0, 1, [[0, '#1e130b'], [0.6, '#4e3220'], [1, '#5e3e26']])}${rad(`${k}c`, 0.4, 0.3, 0.8, [[0, '#5a5654'], [0.6, '#2e2a28'], [1, '#141210']])}${lin(`${k}t`, 0, 0, 0, 1, [[0, '#a8743f'], [1, '#6e4624']])}</defs>
    <rect width="360" height="170" fill="url(#${k}w)"/>
    ${tex(k, 'stone', 0, 0, 360, 170, 0.45)}
    <g fill="#f0d0a0" opacity=".05"><ellipse cx="220" cy="60" rx="60" ry="30"/><ellipse cx="320" cy="110" rx="40" ry="24"/><ellipse cx="190" cy="118" rx="30" ry="14"/></g>
    <g fill="#000" opacity=".1"><ellipse cx="270" cy="34" rx="40" ry="12"/><ellipse cx="340" cy="140" rx="30" ry="10"/></g>
    ${bricks(k, 296, 90, 334, 117, { seed: 31, h: 9, w: 16, tones: ['#6e4a34', '#5a3a28', '#7a523a'] })}
    <path d="M296 90 Q300 86 312 89 Q326 85 334 91 L336 100 Q333 110 335 117 Q322 121 308 118 Q298 121 294 115 Q297 104 294 96Z" fill="none" stroke="#5e3e26" stroke-width="3"/>
    <path d="M238 100 l6 8 l-2 6 l7 9 M244 108 l6 -2 M200 30 l-4 10 l3 6" stroke="#1e130b" stroke-width=".8" fill="none" opacity=".6"/>
    <path d="M164 16 h8 v154 h-8Z M350 16 h10 v154 h-10Z" fill="#3a2414"/><path d="M165 16 v154 M351 16 v154" stroke="#8a5a2e" stroke-width="1" opacity=".5"/>
    <path d="M172 112 L198 132 L192 132 L172 117Z" fill="#3a2414"/>

    <path d="M0 0 H360 V16 H0Z" fill="#2e1a0e"/><path d="M0 16 H360" stroke="#7a5228" stroke-width="1"/><path d="M0 18 H360" stroke="#000" stroke-width="4" opacity=".3"/>
    ${bricks(k, 8, 52, 158, 170, { seed: 9 })}
    <path d="M4 50 H162 V60 H4Z" fill="#6e4a2e"/><path d="M4 50 H162" stroke="#c49a5a" stroke-width="1" opacity=".7"/>
    <path d="M28 170 V112 Q28 80 83 80 Q138 80 138 112 V170Z" fill="#0e0704"/>
    ${lightPool(k, 83, 150, 200, '#ff8a3a', 0.55, 'a-glow')}
    <path d="M28 170 V112 Q28 80 83 80 Q138 80 138 112 V170" stroke="#2a1a10" stroke-width="5" fill="none"/>
    ${fire(k, 83, 166, 1)}
    <path d="M83 60 V100" stroke="#2a2624" stroke-width="2" stroke-dasharray="3 2"/>
    ${inkify(`    <path d="M57 112 Q57 140 83 140 Q109 140 109 112Z" fill="url(#${k}c)"/>
    <ellipse cx="83" cy="112" rx="27" ry="6" fill="#1a1614"/><ellipse cx="83" cy="112" rx="23" ry="4.4" fill="#8a7a4a"/>`, 0.7, '#1a0d08', true)}
    <path d="M60 104 Q83 92 106 104" stroke="#2a2624" stroke-width="1.6" fill="none"/>
    <path d="M62 118 Q64 132 76 137" stroke="#ffb070" stroke-width="2" fill="none" opacity=".45" stroke-linecap="round"/>
    ${bone('a-bubble', 76, 110, '<circle cx="76" cy="110" r="2.4" fill="#c9b878"/>')}${bone('a-bubble u2', 90, 111, '<circle cx="90" cy="111" r="1.8" fill="#c9b878"/>')}
    ${steam(83, 98, 4, '#efe6d6', 0.3, 8)}
    ${inkify(`    ${hanging(186, 16, 'herbs', 'a-sway s5')}${hanging(206, 16, 'garlic', 'a-sway s3')}${hanging(236, 16, 'onions', 'a-sway s1')}${hanging(268, 16, 'herbs', 'a-sway s2')}
    ${hanging(310, 40, 'pan', 'a-sway s5')}${hanging(338, 40, 'ladle', 'a-sway s4')}
    <path d="M176 98 h30 v6 h-30Z" fill="#6e4a2e"/><path d="M176 98 h30" stroke="#c49a5a" stroke-width=".8" opacity=".7"/>
    ${[[181, 'spoon'], [191, 'knife'], [201, 'spoon']].map(([x, t]) => t === 'spoon' ? `<path d="M${x} 104 V114" stroke="#a87a4a" stroke-width="1.6"/><ellipse cx="${x}" cy="117" rx="2.4" ry="3.4" fill="#a87a4a"/>` : `<path d="M${x} 104 V109" stroke="#3a2212" stroke-width="2.4"/><path d="M${x - 1.4} 109 H${x + 1.6} L${x + 1} 122 L${x - 1.4} 119Z" fill="#b9c4cc"/><path d="M${x - 0.6} 110 V119" stroke="#fff" stroke-width=".5" opacity=".7"/>`).join('')}
    <path d="M176 86 H288 V91 H176Z" fill="#6e4a2e"/><path d="M176 86 H288" stroke="#c49a5a" stroke-width="1" opacity=".7"/><path d="M176 91 H288" stroke="#000" stroke-width="4" opacity=".3"/>
    ${[194, 214, 234].map((x) => `<ellipse cx="${x}" cy="74" rx="9" ry="12" fill="#d8cdb8"/><ellipse cx="${x}" cy="74" rx="6" ry="8.4" fill="none" stroke="#5d7fa0" stroke-width="1.4"/><path d="M${x - 6} 68 Q${x - 7} 74 ${x - 5} 80" stroke="#fff" stroke-width="1.2" fill="none" opacity=".6"/>`).join('')}
    <path d="M256 86 C252 76 254 66 262 64 V60 H272 V64 C280 66 282 76 278 86Z" fill="#a8603a"/><path d="M278 70 q8 2 4 12" stroke="#a8603a" stroke-width="2.4" fill="none"/><path d="M259 80 C258 72 260 68 264 66" stroke="#f0b886" stroke-width="1.4" fill="none" opacity=".6"/>
`, 0.7, '#1a0d08', true)}
    ${floorBoards(k, 168, { near: '#4e3220', far: '#24160c' })}
    ${inkify(`    <path d="M168 132 H360 V142 H168Z" fill="url(#${k}t)"/><path d="M168 132 H360" stroke="#e0b47a" stroke-width="1" opacity=".7"/>
    <path d="M168 142 H360 V150 H168Z" fill="#3a2412"/>
    <path d="M180 150 h12 v46 h-12Z M340 150 h12 v46 h-12Z" fill="#4a2e18"/><path d="M182 150 v46" stroke="#8a5a2e" stroke-width="1.4" opacity=".6"/>
    <path d="M200 132 C198 116 214 110 228 110 C242 110 256 116 254 132Z" fill="#c98a42"/><path d="M206 120 l8 -6 M218 116 l8 -4 M232 116 l8 -2" stroke="#8a5220" stroke-width="2" stroke-linecap="round"/><path d="M204 124 C206 116 218 112 228 112" stroke="#ffe0a0" stroke-width="1.6" fill="none" opacity=".6"/>
    <path d="M258 132 L296 132 L294 128 L260 128Z" fill="#8a5a2e"/><path d="M262 128 C262 120 276 118 282 122 C288 118 292 124 290 128Z" fill="#d9a050"/>
    <g fill="#c98a3e"><ellipse cx="180" cy="128" rx="5" ry="4.4"/><ellipse cx="190" cy="129" rx="4" ry="3.6"/></g>
    ${calm ? '' : sleepingGoose(326, 130, 0.8)}`, 0.7, '#1a0d08', true)}
    ${calm ? '' : steam(228, 106, 2, '#fff4dc', 0.18, 5)}
    ${vignette(k)}
    ${pipAt(146, 190, 0.95, gear)}
    ${calm ? '' : foreground(k, '<path d="M300 200 L306 168 Q336 160 366 168 L366 200Z" fill="#1a100a"/><path d="M306 170 Q336 162 366 170" stroke="#6e4a2e" stroke-width="3" fill="none"/><path d="M304 182 Q336 176 366 182" stroke="#2c2622" stroke-width="4" fill="none"/><path d="M-6 200 C-2 190 14 186 30 192 L34 200Z" fill="#120a05"/>')}`);
}

function taproom(gear, calm = false) {
  const k = uid('tr');
  return svg(`<rect width="360" height="200" fill="#1a0f08"/>
    ${plankWall(k, 0, 162, { top: '#1a0f08', bottom: '#4a2c18', seed: 21, step: 28 })}
    ${bricks(k, 214, 58, 346, 162, { seed: 13, texture: false })}
    <path d="M206 50 H354 V62 H206Z" fill="#6e4a2e"/><path d="M206 50 H354" stroke="#c49a5a" stroke-width="1" opacity=".7"/>
    <path d="M236 162 V110 Q236 86 280 86 Q324 86 324 110 V162Z" fill="#0e0704"/>
    ${lightPool(k, 280, 150, 190, '#ff9a4a', 0.6, 'a-glow')}
    ${fire(k, 280, 158, 0.8)}
    ${floorBoards(k, 160, { near: '#5a3820', far: '#2a180c', vx: 200 })}
    ${calm ? '' : `<g transform="translate(270 174) scale(.5)">${mauzRig({ oneEye: true })}</g>`}
    <defs>${lin(`${k}tb`, 0, 0, 0, 1, [[0, '#7a5030'], [0.35, '#5e3c22'], [1, '#2e1a0c']])}</defs>
    <path d="M0 0 H360 V22 H0Z" fill="#22130a"/>
    <g stroke="#3a2212" stroke-width="1" opacity=".8"><path d="M0 7 H360 M0 14.6 H360"/></g>
    <path d="M36 0 H50 L58 22 H42Z M146 0 H158 L162 22 H148Z M262 0 H276 L272 22 H258Z" fill="#160b05"/><path d="M50 0 L58 22 M158 0 L162 22 M276 0 L272 22" stroke="#5a3a1c" stroke-width=".8" opacity=".6"/>
    <path d="M0 20 H360 V36 H0Z" fill="url(#${k}tb)"/>
    <path d="M0 21.4 H360" stroke="#d8a468" stroke-width="1.2" opacity=".55"/>
    <path d="M0 26 Q40 24 80 27 T170 26 T260 27 T360 25 M0 31 Q60 29 120 32 T240 30 T360 32" stroke="#2a170b" stroke-width=".7" fill="none" opacity=".6"/>
    <g fill="#2a170b" opacity=".7"><ellipse cx="118" cy="28" rx="5" ry="2.4"/><ellipse cx="300" cy="29" rx="4" ry="2"/></g><ellipse cx="118" cy="28" rx="2.4" ry="1.1" fill="#6e4a2e"/>
    ${[24, 96, 182, 250, 330].map((x) => `<circle cx="${x}" cy="28" r="1.5" fill="#1a1210"/><circle cx="${x - 0.5}" cy="27.5" r=".5" fill="#c9b8a0"/>`).join('')}
    <path d="M206 36 l6 -4 l8 4" stroke="#000" stroke-width="1" fill="none" opacity=".4"/>
    <path d="M0 36 H360" stroke="#000" stroke-width="6" opacity=".35"/>
    ${calm ? '' : `${bone('a-drip', 228, 38, '<path d="M228 35 C231 40 231 43 228 43 C225 43 225 40 228 35Z" fill="#d9a03a"/><circle cx="227.2" cy="40.4" r=".7" fill="#fff3c0"/>')}<path d="M222 36 q6 3 12 0" stroke="#d9a03a" stroke-width="2" fill="none" opacity=".8"/>`}
    <path d="M14 36 h18 v164 h-18Z M172 36 h16 v164 h-16Z" fill="#3a2212"/><path d="M16 36 v164 M174 36 v164" stroke="#8a5a2e" stroke-width="1.4" opacity=".5"/>
    <path d="M14 70 h18 M14 74 h18 M172 70 h16 M172 74 h16" stroke="#1a0e06" stroke-width="1.4" opacity=".7"/>
    ${cornerWeb(188, 36, 0.6, 'l')}
    ${calm ? '' : `${boot(66, 190, 0.95, 'a-stomp', '#4a2e1c', '#5a4a6a')}${boot(150, 184, 0.85, 'a-stomp s2', '#3e2a1c', '#4e5236')}`}
    ${[[60, 34, 0], [110, 36, 1], [148, 34, 2], [232, 36, 3]].map(([x, y, i]) => bone(`a-crumb c${i}`, x, y, `<path d="M${x} ${y} l3 -1 l1 2.4 l-3 1.2Z" fill="#e8c98a"/>`)).join('')}
    <g fill="#e8c98a"><circle cx="70" cy="192" r="2"/><circle cx="200" cy="190" r="1.6"/><path d="M150 194 l4 -1 l1 3 l-4 1Z"/></g>
    ${motes(10, 200, 60, 150, 100, 9, '#ffd8a0')}
    ${vignette(k, 0.7)}
    ${pipAt(108, 190, 0.85, gear)}
    ${calm ? '' : foreground(k, '<path d="M338 0 H356 L352 200 H332Z" fill="#140a05"/><path d="M341 0 L337 200" stroke="#5a3a1c" stroke-width="2" opacity=".6"/><path d="M200 200 C206 192 224 190 236 196 L238 200Z" fill="#140a05"/>')}`);
}

// ---------- Bausteine für Kapitel 2 und 3 ----------

const gl = (d, w = 1, o = 0.5, c = '#fff') => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" opacity="${o}" stroke-linecap="round"/>`;

/** Kopfsteinpflaster mit Perspektive: Reihen runder Steine, unten größer. */
function cobbles(k, y0, { seed = 5, tones = ['#5a5550', '#4a4642', '#66605a', '#3e3a36'] } = {}) {
  const r = rnd(seed);
  const yb = depth();
  const grow = yb > 200 ? 0.11 : 0.16;
  let out = '';
  for (let y = y0 + 3, row = 0; y < yb + 6; row++) {
    const h = 4 + (y - y0) * grow, w = h * 1.7;
    for (let x = -10 + (row % 2) * w * 0.5 + r() * 4; x < 370; x += w + 1) {
      const c = tones[Math.floor(r() * tones.length)];
      out += `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(w / 2)}" ry="${f1(h / 2)}" fill="${c}"/><path d="M${f1(x - w * 0.32)} ${f1(y - h * 0.18)} Q${f1(x)} ${f1(y - h * 0.48)} ${f1(x + w * 0.3)} ${f1(y - h * 0.22)}" stroke="#d8d0c0" stroke-width="${f1(0.4 + h * 0.05)}" fill="none" opacity=".25"/>`;
    }
    y += h + 0.8;
  }
  return `<rect x="0" y="${y0}" width="360" height="${yb - y0}" fill="#1e1c1a"/>${out}${tex(k, 'stone', 0, y0, 360, yb - y0, 0.6)}
    <defs>${lin(`${k}cb`, 0, 0, 0, 1, [[0, '#000', 0.55], [0.4, '#000', 0.1], [1, '#000', 0]])}</defs><rect x="0" y="${y0}" width="360" height="${yb - y0}" fill="url(#${k}cb)"/>`;
}

/** Kiste aus Brettern. (x, y) unten links. */
const crate = (x, y, w, h, c = '#8a5a30') => `${ink(`M${x} ${y} V${y - h} H${x + w} V${y}Z`, c, { w: 0.8, c: '#1a0e06', dx: 1, dy: 1 })}
  <path d="M${x} ${f1(y - h / 3)} H${x + w} M${x} ${f1(y - h * 2 / 3)} H${x + w}" stroke="#3a2410" stroke-width=".8"/>
  <path d="M${x + 2} ${y - 2} L${x + w - 2} ${y - h + 2}" stroke="#1a0e06" stroke-width="4.4"/><path d="M${x + 2} ${y - 2} L${x + w - 2} ${y - h + 2}" stroke="${mix(c, '#000000', 0.15)}" stroke-width="3"/>
  <path d="M${x + 1} ${y - h} H${x + w - 1}" stroke="#e0b07a" stroke-width="1" opacity=".6"/>
  <g fill="#1a1412">${[[2, 2], [w - 3, 2], [2, h - 3], [w - 3, h - 3]].map(([a, b]) => `<circle cx="${x + a}" cy="${y - b}" r=".8"/>`).join('')}</g>`;

/** Wasseroberfläche mit Glanzstreifen (schimmern) und Wellenringen. */
function water(k, x, y, w, h, { c1 = '#0e2a2a', c2 = '#1e4a46', seed = 3, rings = [] } = {}) {
  const r = rnd(seed);
  let gls = '';
  for (let i = 0; i < 9; i++) {
    const gx = f1(x + r() * w), gy = f1(y + 3 + r() * (h - 6)), gw = f1(8 + r() * 26);
    gls += bone(`a-shimmer${i % 2 ? ' h2' : ''}`, gx, gy, `<path d="M${gx} ${gy} h${gw}" stroke="#a8e8d8" stroke-width="${f1(0.6 + r() * 0.8)}" opacity="${f1(0.15 + r() * 0.3)}" stroke-linecap="round"/>`);
  }
  return `<defs>${lin(`${k}wa`, 0, 0, 0, 1, [[0, c2], [1, c1]])}</defs><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#${k}wa)"/>
    <path d="M${x} ${y + 0.6} H${x + w}" stroke="#c8f0e0" stroke-width="1" opacity=".35"/>${gls}
    ${rings.map(([rx, ry, q], i) => bone(`a-ripple${q ? ` q${q}` : ''}`, rx, ry, `<ellipse cx="${rx}" cy="${ry}" rx="9" ry="2.4" fill="none" stroke="#c8f0e0" stroke-width=".8"/>`)).join('')}`;
}

/** Fallender Tropfen bei (x, y), Fallhöhe über a-drip. */
const drop = (x, y, cls = 'a-drip', c = '#a8d8d0') => bone(cls, x, y, `<path d="M${x} ${y - 4} C${x + 2.4} ${y} ${x + 2.4} ${y + 2} ${x} ${y + 2} C${x - 2.4} ${y + 2} ${x - 2.4} ${y} ${x} ${y - 4}Z" fill="${c}"/><circle cx="${x - 0.6}" cy="${y}" r=".6" fill="#fff"/>`);

/** Rohr mit Flanschen und Nieten, waagerecht (dir 'h') oder senkrecht ('v'). */
function pipe(x, y, len, d = 10, dir = 'h', c = '#6a6a5a') {
  const H = dir === 'h';
  const k = uid('pi');
  const body = H ? `M${x} ${y - d / 2} h${len} v${d} h${-len}Z` : `M${x - d / 2} ${y} v${len} h${d} v${-len}Z`;
  const fl = (t) => H ? `<rect x="${x + t - 2}" y="${y - d / 2 - 2}" width="4" height="${d + 4}" rx="1" fill="${mix(c, '#000000', 0.25)}" stroke="#141410" stroke-width=".6"/>` : `<rect x="${x - d / 2 - 2}" y="${y + t - 2}" width="${d + 4}" height="4" rx="1" fill="${mix(c, '#000000', 0.25)}" stroke="#141410" stroke-width=".6"/>`;
  return `<defs>${lin(`${k}g`, H ? 0 : 0, H ? 0 : 0, H ? 0 : 1, H ? 1 : 0, [[0, mix(c, '#ffffff', 0.3)], [0.4, c], [1, mix(c, '#000000', 0.6)]])}</defs>
    ${ink(body, `url(#${k}g)`, { w: 0.7, c: '#141410' })}
    <g fill="#8a4a1a" opacity=".5">${[0.2, 0.55, 0.8].map((t) => H ? `<ellipse cx="${f1(x + len * t)}" cy="${f1(y + d * 0.2)}" rx="3" ry="1.4"/>` : `<ellipse cx="${f1(x + d * 0.15)}" cy="${f1(y + len * t)}" rx="1.4" ry="3"/>`).join('')}</g>
    ${fl(4)}${fl(len - 4)}`;
}

/** Leuchtpilz mit Lichthof. */
const shroom = (x, y, s = 1, cls = 'a-glowpulse', c = '#9af0c0') => `${bone(cls, x, y - 6 * s, `<circle cx="${x}" cy="${f1(y - 6 * s)}" r="${f1(12 * s)}" fill="${c}" opacity=".18"/>`)}
  <path d="M${x} ${y} Q${f1(x - 1 * s)} ${f1(y - 4 * s)} ${x} ${f1(y - 7 * s)}" stroke="#d8e8d0" stroke-width="${f1(2 * s)}" fill="none"/>
  ${ink(`M${f1(x - 6 * s)} ${f1(y - 6 * s)} C${f1(x - 6 * s)} ${f1(y - 12 * s)} ${f1(x + 6 * s)} ${f1(y - 12 * s)} ${f1(x + 6 * s)} ${f1(y - 6 * s)} Q${x} ${f1(y - 7.6 * s)} ${f1(x - 6 * s)} ${f1(y - 6 * s)}Z`, c, { w: 0.5, c: '#0a2a1a', dx: 0.3, dy: 0.4 })}
  <circle cx="${f1(x - 2 * s)}" cy="${f1(y - 9.6 * s)}" r="${f1(0.9 * s)}" fill="#fff" opacity=".8"/>`;

/** Moosbüschel an einer Kante. */
const mossAt = (pts, seed = 2) => tufts(pts, { n: pts.length * 6, len: 3, fill: '#4a6a2a', c: '#1a2a0a', side: -1, seed, lean: 0.3, w: 0.5 });

/** Lichtstrahlen aus einem Gitter nach unten. */
const beams = (k, x, y, w, len, c = '#c8f0d0', o = 0.22) => `<defs>${lin(`${k}be`, 0, 0, 0, 1, [[0, c, o], [1, c, 0]])}</defs>${[0, 1, 2].map((i) => bone(`a-beam${i % 2 ? ' b2' : ''}`, x + i * w / 3, y, `<path d="M${f1(x + i * w / 3)} ${y} h${f1(w / 3 - 3)} l${f1(10 + i * 4)} ${len} h${f1(-w / 3 - 8)}Z" fill="url(#${k}be)"/>`)).join('')}`;

/** Garnrolle. */
const spool = (x, y, c, s = 1) => `${ink(`M${f1(x - 6 * s)} ${f1(y - 14 * s)} h${f1(12 * s)} v${f1(2 * s)} h${f1(-1 * s)} v${f1(10 * s)} h${f1(1 * s)} v${f1(2 * s)} h${f1(-12 * s)} v${f1(-2 * s)} h${f1(1 * s)} v${f1(-10 * s)} h${f1(-1 * s)}Z`, '#c89a5a', { w: 0.5, c: '#2a1a0a', dx: 0.4, dy: 0.5 })}
  <rect x="${f1(x - 5 * s)}" y="${f1(y - 12 * s)}" width="${f1(10 * s)}" height="${f1(10 * s)}" fill="${c}"/><path d="M${f1(x - 5 * s)} ${f1(y - 10 * s)} h${f1(10 * s)} M${f1(x - 5 * s)} ${f1(y - 7 * s)} h${f1(10 * s)} M${f1(x - 5 * s)} ${f1(y - 4 * s)} h${f1(10 * s)}" stroke="#000" stroke-width=".4" opacity=".3"/>
  <path d="M${f1(x - 3 * s)} ${f1(y - 12 * s)} v${f1(10 * s)}" stroke="#fff" stroke-width="${f1(1.2 * s)}" opacity=".35"/>`;

/** Glas voller Knöpfe. */
function buttonJar(x, y, w, h, seed) {
  const r = rnd(seed);
  const cs = ['#d84a3a', '#3a7ad0', '#e8c050', '#5aa04a', '#f0f0e8', '#8a4ac0'];
  let b = '';
  for (let i = 0; i < 10; i++) { const bx = f1(x - w / 2 + 2.6 + r() * (w - 5)), by = f1(y - 2.6 - r() * h * 0.6); b += `<circle cx="${bx}" cy="${by}" r="2" fill="${cs[Math.floor(r() * cs.length)]}" stroke="#1a0e06" stroke-width=".3"/>`; }
  return `<rect x="${x - w / 2}" y="${y - h}" width="${w}" height="${h}" rx="3" fill="#cfe0e6" opacity=".18" stroke="#1a0e06" stroke-width=".6"/>${b}<rect x="${f1(x - w / 2 - 0.6)}" y="${f1(y - h - 3)}" width="${w + 1.2}" height="3.4" rx="1" fill="#8a5a2e" stroke="#1a0e06" stroke-width=".5"/>${gl(`M${f1(x - w / 2 + 2)} ${f1(y - h + 3)} V${f1(y - 3)}`, 1.2, 0.5)}`;
}

/** Stoffballen, liegend. */
const bolt = (x, y, w, r, c) => `${ink(`M${x} ${y - r} h${w} a${r * 0.5} ${r} 0 0 1 0 ${2 * r} h${-w}Z`, c, { w: 0.7, c: '#1a0e06' })}<ellipse cx="${x}" cy="${y}" rx="${r * 0.5}" ry="${r}" fill="${mix(c, '#ffffff', 0.25)}" stroke="#1a0e06" stroke-width=".7"/><ellipse cx="${x}" cy="${y}" rx="${f1(r * 0.15)}" ry="${f1(r * 0.3)}" fill="#3a2410"/><path d="M${x} ${f1(y - r * 0.6)} a${r * 0.3} ${r * 0.6} 0 0 0 0 ${f1(r * 1.2)}" stroke="#000" stroke-width=".5" fill="none" opacity=".35"/>${gl(`M${x + 4} ${f1(y - r + 1.4)} h${w - 6}`, 1.2, 0.35)}`;

// ---------- Kapitel 2: Krämerladen ----------

function hinterhof(gear, calm = false) {
  const k = uid('hf');
  return svg(`<defs>${lin(`${k}sky`, 0, 0, 0, 1, [[0, '#2a2a5a'], [0.55, '#8a4a6a'], [1, '#f0a060']])}${rad(`${k}win`, 0.5, 0.5, 0.6, [[0, '#ffe8a0'], [1, '#e08a30']])}</defs>
    <rect width="360" height="200" fill="url(#${k}sky)"/>
    ${twinkle(40, 14, 2, 'a-twinkle')}${twinkle(120, 8, 1.6, 'a-twinkle t2')}${twinkle(300, 18, 1.8, 'a-twinkle t3')}
    ${bone('a-cloud', 60, 30, '<path d="M40 34 q4 -8 14 -6 q6 -8 16 -2 q10 -2 10 6 q-20 4 -40 2Z" fill="#c87a8a" opacity=".55"/>')}
    ${bone('a-cloud c2', 230, 22, '<path d="M210 26 q5 -7 14 -5 q8 -7 18 0 q8 0 8 6 q-20 3 -40 -1Z" fill="#b86a8a" opacity=".5"/>')}
    <path d="M0 64 L20 40 L44 40 L64 64Z M180 60 L214 30 L250 60Z M290 64 L310 46 L340 46 L360 64Z" fill="#3a2a3a"/><path d="M226 40 h8 v-14 h-8Z" fill="#2e2030"/>
    ${calm ? '' : `${bone('a-smoke', 230, 24, '<circle cx="230" cy="24" r="4" fill="#d8c8d0" opacity=".5"/>')}${bone('a-smoke k1', 230, 24, '<circle cx="230" cy="24" r="4" fill="#d8c8d0" opacity=".5"/>')}`}
    ${bricks(k, 0, 62, 250, 152, { seed: 41, h: 13, w: 28, tones: ['#7a5a4a', '#6a4a3e', '#8a6a52', '#5a4236'], mortar: '#2a1e1a' })}
    <path d="M-2 58 H252 V66 H-2Z" fill="#9a8a7a" stroke="#2a1e1a" stroke-width=".8"/><path d="M-2 58.6 H252" stroke="#f0d8c0" stroke-width="1" opacity=".5"/>
    ${mossAt([[0, 66, 60, 68, 120, 66, 180, 67]], 3)}
    <path d="M70 66 C66 80 76 92 70 110 M74 80 l6 -4 M70 96 l-6 -2" stroke="#3a5a2a" stroke-width="1.6" fill="none"/><g fill="#5a8a3a">${[[78, 76], [66, 94], [74, 104], [70, 84]].map(([x, y]) => `<path d="M${x} ${y} q4 -4 6 0 q-2 4 -6 0Z"/>`).join('')}</g>
    ${plankWall(k, 30, 152, { top: '#3a2414', bottom: '#5a3a22', seed: 4, step: 22, x0: 250, x1: 360 })}
    <rect x="248" y="28" width="114" height="6" fill="#2a1a10"/>
    ${ink('M274 152 V82 H318 V152Z', '#5a3a22', { w: 0.9, c: '#140a04' })}<path d="M285 84 V152 M296 84 V152 M307 84 V152" stroke="#2a1a0c" stroke-width=".8"/>
    <path d="M276 96 h12 M276 138 h12" stroke="#2a2420" stroke-width="3"/><circle cx="312" cy="118" r="1.8" fill="#c8a050" stroke="#2a1a0c" stroke-width=".5"/>
    ${ink('M328 70 H352 V100 H328Z', `url(#${k}win)`, { w: 1, c: '#140a04' })}<path d="M340 70 V100 M328 85 H352" stroke="#3a2410" stroke-width="1.6"/>
    ${lightPool(k, 340, 110, 60, '#ffc46a', 0.35)}
    ${cobbles(k, 150)}
    <ellipse cx="60" cy="170" rx="44" ry="6" fill="#000" opacity=".35"/>
    ${barrel(52, 172, 52, 62)}
    <ellipse cx="52" cy="112" rx="22" ry="5" fill="#2a4a5a" stroke="#1a1410" stroke-width=".6"/>${calm ? '' : `${bone('a-shimmer', 46, 112, '<path d="M40 112 h12" stroke="#c8e8f0" stroke-width=".8" opacity=".5"/>')}${drop(30, 140, 'a-drip d2', '#8ac0d0')}`}
    ${crate(180, 168, 40, 34)}${crate(214, 170, 34, 30, '#7a4e2a')}${crate(190, 134, 30, 26, '#9a6a3a')}
    ${sack(260, 172, 30, 34, { tone: 1 })}
    <path d="M110 176 q10 -3 22 0" stroke="#6a5a4a" stroke-width="2" fill="none"/>
    ${motes(6, 120, 80, 200, 70, 21, '#ffd8b0')}
    ${vignette(k, 0.6)}
    ${pipAt(136, 182, 0.95, gear)}
    ${calm ? '' : foreground(k, '<path d="M-8 200 C0 182 30 178 50 190 L54 200Z" fill="#14100c"/><path d="M320 200 C330 176 354 170 370 176 V200Z" fill="#14100c"/>')}`);
}

function regale(gear, calm = false) {
  const k = uid('rg');
  const spools = ['#c0392b', '#2a6ab0', '#e8b030', '#3a8a4a', '#8a3a9a', '#e86a8a', '#f0f0e0'];
  return svg(`<rect width="360" height="200" fill="#1a120c"/>
    ${plankWall(k, 0, 160, { top: '#1a120c', bottom: '#3e2c20', seed: 9, step: 26 })}
    ${lightPool(k, 250, 40, 160, '#ffd88a', 0.42)}
    <defs>${lin(`${k}sh`, 0, 0, 1, 0, [[0, '#4a2e18'], [0.5, '#7a5230'], [1, '#3a2412']])}</defs>
    ${ink('M20 0 V162 H30 V0Z M330 0 V162 H340 V0Z', `url(#${k}sh)`, { w: 0.8, c: '#140a04' })}
    <rect x="30" y="0" width="300" height="160" fill="#000" opacity=".25"/>
    ${[44, 92, 140].map((y) => `${ink(`M24 ${y} H336 V${y + 6} H24Z`, '#7a5230', { w: 0.8, c: '#140a04' })}<path d="M24 ${y + 0.6} H336" stroke="#e0b07a" stroke-width=".8" opacity=".6"/><path d="M24 ${y + 6} H336" stroke="#000" stroke-width="5" opacity=".3"/>`).join('')}
    ${spools.map((c, i) => spool(46 + i * 15, 44, c)).join('')}
    ${buttonJar(170, 44, 18, 24, 3)}${buttonJar(194, 44, 16, 20, 4)}
    ${jar(224, 44, 14, 22, '#d9a441')}${jar(244, 44, 12, 18, '#a86ab0')}
    ${[0, 1, 2, 3].map((i) => `${ink(`M${270 + i * 7} 44 V24 Q${273 + i * 7} 22 ${276 + i * 7} 24 V44Z`, '#f4ead0', { w: 0.5, c: '#3a2a1a' })}`).join('')}<path d="M268 36 H300" stroke="#c0392b" stroke-width="2"/>
    ${candle(318, 44, 0.55, { halo: 34 })}
    ${bolt(40, 82, 44, 9, '#3a6a9a')}${bolt(40, 66, 40, 8, '#b84a3a')}${bolt(92, 84, 40, 7, '#d8c08a')}${bolt(92, 70, 36, 7, '#4a7a4a')}
    ${buttonJar(160, 92, 20, 26, 7)}${spool(186, 92, '#e8b030', 1.3)}${spool(206, 92, '#2a6ab0', 1.3)}
    <path d="M226 92 C226 80 246 76 252 86 C256 78 270 80 268 92Z" fill="#c8b8a0" stroke="#2a1a0a" stroke-width=".7"/><path d="M232 88 q6 -6 14 -2 M250 90 q6 -6 12 -2" stroke="#8a7a60" stroke-width=".7" fill="none"/>
    ${jar(290, 92, 16, 26, '#8fbf5a')}${jar(312, 92, 14, 20, '#e8705a')}
    ${crate(40, 140, 44, 34, '#7a4e2a')}${bolt(96, 132, 50, 8, '#7a3a6a')}
    ${buttonJar(176, 140, 22, 28, 11)}${spool(204, 140, '#c0392b', 1.4)}${spool(226, 140, '#3a8a4a', 1.4)}
    ${sack(274, 140, 32, 30)}${jar(316, 140, 18, 30, '#c8a060')}
    ${calm ? '' : `${bone('a-pend', 150, 92, '<path d="M150 92 V112" stroke="#e8b030" stroke-width=".8"/><circle cx="150" cy="113" r="2" fill="#e8b030"/>')}`}
    ${floorBoards(k, 160, { near: '#5a3e28', far: '#2a1c10' })}
    <g transform="rotate(-12 270 196)">${ink('M262 196 V108 H268 V196Z M292 196 V108 H298 V196Z', '#8a6038', { w: 0.7, c: '#140a04' })}<path d="${[118, 136, 154, 172, 190].map((y) => `M268 ${y} H292`).join(' ')}" stroke="#140a04" stroke-width="4"/><path d="${[118, 136, 154, 172, 190].map((y) => `M268 ${y} H292`).join(' ')}" stroke="#8a6038" stroke-width="2.6"/></g>
    <g fill="#e8b030">${[[120, 184], [210, 190], [226, 186]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.4" stroke="#1a0e06" stroke-width=".4"/>`).join('')}</g><path d="M130 186 C150 182 160 192 190 186" stroke="#c0392b" stroke-width="1.2" fill="none"/>
    ${motes(10, 160, 40, 160, 120, 31)}
    ${vignette(k, 0.7)}
    ${pipAt(150, 190, 0.95, gear)}
    ${calm ? '' : foreground(k, '<path d="M-8 200 L-8 168 Q20 160 44 172 L50 200Z" fill="#120a06"/><path d="M340 0 H368 V200 H344Z" fill="#120a06"/>')}`);
}

function ladentisch(gear, calm = false) {
  const k = uid('lt');
  return svg(`<defs>${lin(`${k}w`, 0, 0, 0, 1, [[0, '#2a2018'], [1, '#5a4434']])}${lin(`${k}ct`, 0, 0, 0, 1, [[0, '#b07a44'], [1, '#6a4422']])}${lin(`${k}cf`, 0, 0, 0, 1, [[0, '#5a3a20'], [1, '#2a180c']])}${lin(`${k}br`, 0, 0, 1, 1, [[0, '#ffe08a'], [0.5, '#c8902a'], [1, '#6a4410']])}${lin(`${k}win`, 0, 0, 0, 1, [[0, '#3a3a6a'], [1, '#d88a5a']])}</defs>
    <rect width="360" height="200" fill="url(#${k}w)"/>${tex(k, 'stone', 0, 0, 360, 164, 0.4)}
    <path d="M0 0 H360 V14 H0Z" fill="#2a1a10"/><path d="M0 14 H360" stroke="#7a5228" stroke-width="1"/>
    ${ink('M20 30 H100 V100 H20Z', `url(#${k}win)`, { w: 1.2, c: '#140a04' })}<path d="M60 30 V100 M20 65 H100" stroke="#3a2410" stroke-width="3"/>${twinkle(36, 42, 1.6, 'a-twinkle t2')}
    <path d="M14 100 H106 V106 H14Z" fill="#6a4a2e" stroke="#140a04" stroke-width=".7"/>
    ${lightPool(k, 60, 120, 70, '#ffb070', 0.25)}
    ${ink('M290 164 V40 H344 V164Z', '#4a2e1a', { w: 1, c: '#140a04' })}<path d="M296 46 H338 V100 H296Z M296 106 H338 V158 H296Z" fill="none" stroke="#2a180c" stroke-width="1.4"/><circle cx="300" cy="110" r="2" fill="#c8a050"/>
    <path d="M290 40 q-4 -8 -14 -8 q-6 0 -6 6" stroke="#2a2420" stroke-width="2" fill="none"/>
    ${bone(calm ? 'a-pend slow' : 'a-pend', 272, 38, `<path d="M272 38 V44" stroke="#2a2420" stroke-width="1.2"/>${ink('M264 58 C264 46 280 46 280 58 L283 60 H261Z', `url(#${k}br)`, { w: 0.7, c: '#3a2408' })}<circle cx="272" cy="61.6" r="2" fill="#6a4410"/>${gl('M266 56 Q267 49 271 48', 1, 0.7)}`)}
    ${shelf(120, 52, 150)}${[0, 1, 2, 3, 4].map((i) => jar(134 + i * 26, 52, 14, 18 + (i % 2) * 4, ['#d9a441', '#c0392b', '#8fbf5a', '#e8b030', '#7a5ab0'][i])).join('')}
    ${floorBoards(k, 164, { near: '#5a3e28', far: '#2a1c10', vx: 200 })}
    ${ink('M100 196 V112 H330 V196Z', `url(#${k}cf)`, { w: 1, c: '#140a04', dx: 1, dy: 1 })}
    <path d="M120 122 H190 V184 H120Z M206 122 H310 V184 H206Z" fill="none" stroke="#140a04" stroke-width="1.2"/><path d="M121 123 H189 M207 123 H309" stroke="#c08a50" stroke-width=".8" opacity=".5"/>
    ${ink('M92 112 H338 V102 H92Z', `url(#${k}ct)`, { w: 1, c: '#140a04' })}<path d="M92 102.8 H338" stroke="#ffd8a0" stroke-width="1" opacity=".7"/>
    ${ink('M240 102 V78 H286 V102Z', '#7a4a26', { w: 0.9, c: '#140a04' })}<path d="M244 94 H282 V100 H244Z" fill="#5a3418" stroke="#140a04" stroke-width=".6"/><circle cx="263" cy="97" r="1.4" fill="#e8c050"/><path d="M240 84 H286" stroke="#3a2410" stroke-width="1"/><path d="M246 80 h8 M258 80 h8" stroke="#e8c050" stroke-width="1.6"/>
    ${ink('M150 102 L156 96 H176 L182 102Z', `url(#${k}br)`, { w: 0.7, c: '#3a2408' })}<path d="M166 96 V60" stroke="#3a2408" stroke-width="3"/><path d="M166 96 V60" stroke="#c8902a" stroke-width="1.6"/>
    ${bone('a-tilt', 166, 62, `<path d="M140 62 H192" stroke="#3a2408" stroke-width="3" stroke-linecap="round"/><path d="M140 62 H192" stroke="#e0b050" stroke-width="1.6" stroke-linecap="round"/><circle cx="166" cy="62" r="2.4" fill="#e0b050" stroke="#3a2408" stroke-width=".6"/>
      <path d="M142 62 L134 82 M142 62 L150 82 M190 62 L182 80 M190 62 L198 80" stroke="#8a6a2a" stroke-width=".6"/>
      ${ink('M132 82 C134 88 150 88 152 82Z', `url(#${k}br)`, { w: 0.6, c: '#3a2408' })}${ink('M180 80 C182 86 198 86 200 80Z', `url(#${k}br)`, { w: 0.6, c: '#3a2408' })}
      <circle cx="139" cy="80.6" r="2.4" fill="#c8b8a0" stroke="#3a2408" stroke-width=".4"/><circle cx="145" cy="81" r="1.8" fill="#e8c050" stroke="#3a2408" stroke-width=".4"/>`)}
    <g fill="#e8c050" stroke="#6a4410" stroke-width=".4"><circle cx="210" cy="100" r="2.6"/><circle cx="216" cy="100.6" r="2.2"/><circle cx="213" cy="97.6" r="2.2"/></g>
    ${sack(60, 190, 40, 44)}${crate(-4, 196, 40, 40)}
    ${motes(8, 120, 40, 160, 60, 17)}
    ${vignette(k, 0.65)}
    ${pipAt(206, 103, 0.8, gear)}
    ${calm ? '' : foreground(k, '<path d="M344 200 L350 150 Q358 146 370 150 V200Z" fill="#120a06"/>')}`);
}

// ---------- Kapitel 3: Kanalisation ----------

const SEWER = ['#4a5248', '#3e463c', '#56604e', '#343c34'];

function abfluss(gear, calm = false) {
  const k = uid('ab');
  return svg(`<rect width="360" height="200" fill="#0e1410"/>
    ${bricks(k, 0, 0, 360, 160, { seed: 51, h: 15, w: 30, tones: SEWER, mortar: '#141a14' })}
    <defs>${rad(`${k}gl`, 0.5, 0, 0.9, [[0, '#a8f0c0', 0.35], [1, '#a8f0c0', 0]])}</defs><rect width="360" height="200" fill="url(#${k}gl)"/>
    ${ink('M140 0 H220 V14 H140Z', '#2a2e2a', { w: 1, c: '#060806' })}<path d="${[150, 160, 170, 180, 190, 200, 210].map((x) => `M${x} 0 V14`).join(' ')}" stroke="#0a0c0a" stroke-width="3"/><path d="${[150, 160, 170, 180, 190, 200, 210].map((x) => `M${x - 1} 0 V13`).join(' ')}" stroke="#7a8a7a" stroke-width=".7"/>
    ${beams(k, 140, 14, 80, 150)}
    ${pipe(0, 60, 120, 14, 'h', '#6a6a58')}${pipe(300, 0, 110, 16, 'v', '#5a6a5a')}
    <path d="M120 54 Q130 54 130 66 V82" stroke="#141410" stroke-width="10" fill="none"/><path d="M120 54 Q130 54 130 66 V82" stroke="#5a5a4a" stroke-width="8" fill="none"/>
    ${mossAt([[0, 67, 40, 69, 80, 67, 118, 68]], 5)}${mossAt([[292, 110, 294, 120, 292, 130, 293, 140]], 6)}
    <path d="M0 120 Q20 124 30 160 M340 80 Q330 120 336 160" stroke="#2a4a2a" stroke-width="5" opacity=".5" fill="none"/>
    ${calm ? drop(130, 90) : `${drop(130, 90)}${drop(160, 30, 'a-drip d2')}${drop(204, 34)}${drop(308, 118, 'a-drip d2')}`}
    <path d="M0 158 H360 V166 H0Z" fill="#5a6252" stroke="#0a0c0a" stroke-width=".8"/>${mossAt([[0, 158, 120, 157, 240, 159, 360, 158]], 7)}
    ${water(k, 0, 166, 360, 34, { rings: calm ? [] : [[130, 180, 0], [204, 176, 2], [308, 184, 3]] })}
    ${motes(8, 140, 30, 80, 120, 23, '#d8ffe0')}
    ${vignette(k, 0.8)}
    ${pipAt(70, 162, 0.9, gear)}
    ${calm ? '' : foreground(k, '<path d="M330 200 C334 176 352 168 370 172 V200Z" fill="#060806"/><path d="M-10 0 H18 L8 200 H-10Z" fill="#060806"/>')}`);
}

function tunnel(gear, calm = false) {
  const k = uid('tu');
  const arch = (w, h, cy) => `M${180 - w} ${cy} V${cy - h} A${w} ${w * 0.7} 0 0 1 ${180 + w} ${cy - h} V${cy}`;
  return svg(`<rect width="360" height="200" fill="#080c08"/>
    ${bricks(k, 0, 0, 360, 170, { seed: 61, h: 14, w: 28, tones: SEWER, mortar: '#121812' })}
    <path d="${arch(70, 30, 150)}Z" fill="#0a100c"/><path d="${arch(40, 14, 140)}Z" fill="#050806"/>
    <defs>${rad(`${k}tg`, 0.5, 0.7, 0.5, [[0, '#6ae0a0', 0.35], [1, '#6ae0a0', 0]])}</defs><ellipse cx="180" cy="126" rx="44" ry="30" fill="url(#${k}tg)"/>
    <path d="${arch(70, 30, 150)}" stroke="#2a322a" stroke-width="6" fill="none"/><path d="${arch(100, 50, 170)}" stroke="#141a14" stroke-width="10" fill="none" opacity=".7"/>
    <path d="M0 0 C60 30 120 40 180 40 C240 40 300 30 360 0" fill="#060806" opacity=".6"/>
    ${mossAt([[110, 150, 130, 152, 150, 150, 168, 151], [192, 151, 210, 150, 230, 152, 250, 150]], 8)}
    <path d="M0 150 L110 150 L150 168 L0 168Z M360 150 L250 150 L210 168 L360 168Z" fill="#4a5244" stroke="#0a0c0a" stroke-width=".8"/>
    ${water(k, 0, 168, 360, 32, { c1: '#0a1e18', c2: '#1a3e34', seed: 7, rings: calm ? [] : [[180, 184, 0], [90, 190, 2]] })}
    <path d="M150 168 L180 150 L210 168Z" fill="#1a3e34"/>${bone('a-shimmer', 176, 160, '<path d="M172 160 h10" stroke="#a8f0d8" stroke-width=".8" opacity=".5"/>')}
    ${shroom(40, 150, 1.2)}${shroom(54, 150, 0.8, 'a-glowpulse', '#a8f0e0')}${shroom(306, 150, 1.1)}${shroom(320, 150, 1.4, 'a-glowpulse', '#c8f0a0')}${shroom(96, 150, 0.7)}
    ${pipe(330, 40, 110, 12, 'v', '#5a5a48')}
    ${calm ? '' : `${drop(120, 60)}${drop(250, 52, 'a-drip d2')}`}
    ${motes(10, 60, 60, 240, 90, 29, '#c8ffd8')}
    ${vignette(k, 0.85)}
    ${pipAt(84, 160, 0.9, gear)}
    ${calm ? '' : foreground(k, '<path d="M-10 200 L-10 140 Q8 136 20 150 L24 200Z" fill="#050805"/><path d="M370 200 V160 Q350 158 344 174 L340 200Z" fill="#050805"/>')}`);
}

function zisterne(gear, calm = false) {
  const k = uid('zi');
  const col = (x, w, top, bot) => `${ink(`M${x - w} ${bot} V${top} H${x + w} V${bot}Z`, `url(#${k}co)`, { w: 0.8, c: '#060806' })}<path d="M${x - w - 3} ${top} h${2 * w + 6} v6 h${-2 * w - 6}Z" fill="#5a6254" stroke="#060806" stroke-width=".6"/><path d="${[0.3, 0.55, 0.8].map((t) => `M${x - w} ${f1(top + (bot - top) * t)} h${2 * w}`).join(' ')}" stroke="#141a14" stroke-width=".8"/>`;
  const cols = [[40, 14], [130, 10], [230, 10], [320, 14]];
  return svg(`<rect width="360" height="200" fill="#060a08"/>
    <defs>${lin(`${k}co`, 0, 0, 1, 0, [[0, '#2a322a'], [0.4, '#6a7468'], [1, '#1a201a']])}${lin(`${k}sh`, 0, 0, 0, 1, [[0, '#c8f0d8', 0.3], [1, '#c8f0d8', 0]])}</defs>
    ${bricks(k, 0, 0, 360, 130, { seed: 71, h: 16, w: 34, tones: ['#2e362e', '#283028', '#343c32', '#222a22'], mortar: '#0c100c' })}
    ${[[85, 28], [180, 34], [275, 28]].map(([x, w]) => `<path d="M${x - w - 10} 130 V60 A${w + 10} ${w + 10} 0 0 1 ${x + w + 10} 60 V130Z" fill="#040604"/><path d="M${x - w - 10} 60 A${w + 10} ${w + 10} 0 0 1 ${x + w + 10} 60" stroke="#3a4238" stroke-width="5" fill="none"/>`).join('')}
    ${bone('a-beam', 180, 0, `<path d="M168 0 h24 l30 132 h-84Z" fill="url(#${k}sh)"/>`)}
    ${cols.map(([x, w]) => col(x, w, 20, 132)).join('')}
    ${water(k, 0, 130, 360, 70, { c1: '#020806', c2: '#0e2420', seed: 11, rings: calm ? [] : [[180, 160, 0], [100, 176, 2], [260, 150, 3]] })}
    <g opacity=".25" transform="translate(0 262) scale(1 -1)">${cols.map(([x, w]) => `<rect x="${x - w}" y="64" width="${2 * w}" height="68" fill="#6a7468"/>`).join('')}</g>
    <path d="M168 130 h24 l14 70 h-52Z" fill="#c8f0d8" opacity=".08"/>
    ${calm ? '' : `${drop(180, 100)}${drop(100, 120, 'a-drip d2')}${drop(260, 110)}`}
    ${mossAt([[26, 134, 34, 133, 46, 133, 54, 134], [306, 134, 314, 133, 326, 133, 334, 134]], 9)}
    <path d="M10 150 H80 L74 158 H16Z" fill="#4a5244" stroke="#060806" stroke-width=".8"/>
    ${motes(12, 150, 20, 60, 110, 37, '#d8ffe8')}
    ${vignette(k, 0.85)}
    ${pipAt(46, 152, 0.8, gear)}
    ${calm ? '' : foreground(k, '<path d="M330 200 L336 160 Q350 156 370 160 V200Z" fill="#030503"/>')}`);
}

const SECTIONS = { kueche: kitchen, schankraum: taproom, hinterhof, regale, ladentisch, abfluss, tunnel, zisterne };

export function sectionScene(id, gear = 'nadelfechter') {
  if (SECTIONS[id]) return SECTIONS[id](gear, gear === null);
  return storeroom({ withPip: gear !== null, gear: gear || undefined }).replace('<svg ', '<svg preserveAspectRatio="xMidYMid slice" ');
}

// Die Arena ist höher als eine Szene: Der Boden reicht bis ARENA_H nach vorn, darauf stehen die Figuren.
const ARENA_H = 366;

/** Steinerner Steg vor dem Wasser: Platten mit Fluchtpunkt, vorn größer, Moos an der Kante. */
function quay(k, y0) {
  const r = rnd(17);
  const tones = ['#4e5a5a', '#465252', '#586464', '#525c56'];
  const at = (x, y) => f1(180 + (x - 180) * (0.45 + 0.55 * (y - y0) / (ARENA_H - y0)));
  let slabs = '';
  for (let y = y0, row = 0; y < ARENA_H; row++) {
    const y2 = Math.min(ARENA_H, y + 20 + row * 9);
    const w = 96;
    for (let x = -260 + (row % 2) * 48; x < 620; x += w) {
      const x2 = x + w;
      slabs += `<path d="M${at(x, y)} ${y} L${at(x2, y)} ${y} L${at(x2, y2)} ${y2} L${at(x, y2)} ${y2}Z" fill="${tones[Math.floor(r() * tones.length)]}" stroke="#141c1c" stroke-width="${f1(1 + row * 0.25)}"/><path d="M${f1(+at(x, y) + 3)} ${f1(y + 1.8)} L${f1(+at(x2, y) - 3)} ${f1(y + 1.8)}" stroke="#b8d0c8" stroke-width="1" opacity=".22"/>`;
      if (r() > 0.6) slabs += `<path d="M${f1(+at(x + 20 + r() * 40, (y + y2) / 2))} ${f1(y + 5)} l${f1(4 + r() * 6)} ${f1((y2 - y) * 0.35)} l${f1(-3 - r() * 5)} ${f1((y2 - y) * 0.3)}" stroke="#1a2424" stroke-width=".9" fill="none" opacity=".6"/>`;
      if (r() > 0.72) slabs += `<ellipse cx="${at(x + 30 + r() * 40, y2)}" cy="${f1(y2 - 3)}" rx="${f1(7 + r() * 9)}" ry="${f1(2 + row * 0.5)}" fill="#5a7a3a" opacity=".55"/>`;
    }
    y = y2;
  }
  return `<path d="M0 ${y0 - 9} H360 V${y0} H0Z" fill="#2a3434" stroke="#0c1212" stroke-width=".8"/><path d="M0 ${y0 - 8.4} H360" stroke="#b8d0c8" stroke-width="1.2" opacity=".4"/>${slabs}
    ${mossAt([[0, y0 - 8, 70, y0 - 9, 120, y0 - 7, 170, y0 - 8], [230, y0 - 8, 280, y0 - 9, 320, y0 - 7, 360, y0 - 8]], 12)}`;
}

// Licht und Farbe je Kapitel. gamma < 1 hellt auf, tint färbt die Szene ein.
const MOODS = {
  schenke: { gamma: 0.76, tint: '#f0a850', mix: 0.1, light: '#ffd08a' },
  kraemerladen: { gamma: 0.74, tint: '#a4c47c', mix: 0.13, light: '#fff0b8' },
  kanalisation: { gamma: 0.7, tint: '#86b0bc', mix: 0.14, light: '#c8f4e4' },
};
const MOOD_OF = { hinterhof: 'kraemerladen', regale: 'kraemerladen', ladentisch: 'kraemerladen', abfluss: 'kanalisation', tunnel: 'kanalisation', zisterne: 'kanalisation' };
const WATERSIDE = ['abfluss', 'tunnel', 'zisterne'];

/** Eine Farbe aufhellen und einfärben. Fest eingerechnet, denn ein CSS-Filter müsste jedes Bild neu rechnen. */
const relight = (hex, m) => mix(`#${[1, 3, 5].map((i) => Math.round(255 * (parseInt(hex.slice(i, i + 2), 16) / 255) ** m.gamma).toString(16).padStart(2, '0')).join('')}`, m.tint, m.mix);

const arenas = new Map();

/** Hintergrund für den Kampf: Szene des Abschnitts ohne Figuren, hell, mit Boden bis ganz nach vorn. */
export function backdrop(id) {
  if (!arenas.has(id)) arenas.set(id, buildArena(id));
  return arenas.get(id);
}

function buildArena(id) {
  const m = MOODS[MOOD_OF[id] || 'schenke'];
  const k = uid('ar');
  let out;
  setLite(true);
  setDepth(ARENA_H);
  try {
    out = sectionScene(id, null).replace(/<\/svg>$/, `${WATERSIDE.includes(id) ? quay(k, 206) : ''}</svg>`);
  } finally { setLite(false); setDepth(200); }
  return out
    .replace(/#[0-9a-f]{6}/g, (c) => relight(c, m))
    .replace('class="scene"', 'class="scene backdrop"')
    .replace('viewBox="0 0 360 200"', `viewBox="0 0 360 ${ARENA_H}"`)
    .replace(/<\/svg>$/, `<defs>${lin(`${k}cone`, 0, 0, 0, 1, [[0, m.light, 0.1], [1, m.light, 0.02]])}${rad(`${k}pool`, 0.5, 0.5, 0.5, [[0, m.light, 0.42], [0.6, m.light, 0.18], [1, m.light, 0]])}${lin(`${k}rim`, 0, 0, 0, 1, [[0, '#120a06', 0.5], [0.2, '#120a06', 0], [0.84, '#120a06', 0], [1, '#120a06', 0.45]])}${lin(`${k}back`, 0, 0, 0, 1, [[0, '#120a06', 0.28], [0.8, '#120a06', 0.24], [1, '#120a06', 0]])}</defs>
      <rect width="360" height="216" fill="url(#${k}back)"/>
      ${['M124 0 H236 L354 262 H6Z', 'M144 0 H216 L310 262 H50Z', 'M160 0 H200 L268 262 H92Z'].map((d) => `<path d="${d}" fill="url(#${k}cone)"/>`).join('')}
      <ellipse cx="180" cy="262" rx="190" ry="84" fill="url(#${k}pool)"/>
      <rect width="360" height="${ARENA_H}" fill="url(#${k}rim)"/></svg>`);
}

// ---------- Ende ----------

/** Nest aus Stroh und Stoffresten. */
function nest(k, cx, cy, w) {
  const r = rnd(31);
  let straw = '';
  for (let i = 0; i < 26; i++) {
    const x = f1(cx - w / 2 + 8 + r() * (w - 16)), y = f1(cy - 6 + r() * 22), a = f1((r() - 0.5) * 30);
    straw += `M${x} ${y} l${a} ${f1(-4 + r() * 8)} `;
  }
  return `<defs>${rad(`${k}n`, 0.5, 0.2, 0.8, [[0, '#a8804a'], [0.7, '#6b4a2c'], [1, '#3a2614']])}</defs>
    <ellipse cx="${cx}" cy="${cy + 26}" rx="${w / 2 + 10}" ry="9" fill="#000" opacity=".4"/>
    <path d="M${cx - w / 2} ${cy + 24} C${cx - w / 2 - 6} ${cy - 10} ${cx - w / 4} ${cy - 18} ${cx} ${cy - 18} C${cx + w / 4} ${cy - 18} ${cx + w / 2 + 6} ${cy - 10} ${cx + w / 2} ${cy + 24}Z" fill="url(#${k}n)"/>
    <path d="M${cx - w / 2 + 10} ${cy + 2} C${cx - w / 4} ${cy - 10} ${cx - 10} ${cy - 4} ${cx - 20} ${cy + 12} L${cx - w / 2 + 6} ${cy + 18}Z" fill="#8a3a3a"/><path d="M${cx - w / 2 + 12} ${cy + 4} L${cx - 24} ${cy + 10}" stroke="#e8c0a0" stroke-width="1" stroke-dasharray="2 2"/>
    <path d="M${cx + w / 2 - 8} ${cy} C${cx + w / 4} ${cy - 12} ${cx + 16} ${cy - 2} ${cx + 22} ${cy + 14} L${cx + w / 2 - 2} ${cy + 18}Z" fill="#3f6a7c"/><path d="M${cx + 26} ${cy + 6} l20 -6 M${cx + 28} ${cy + 12} l20 -6" stroke="#9fd2e0" stroke-width="1" opacity=".6"/>
    <path d="${straw}" stroke="#d9b878" stroke-width="1.4" fill="none" stroke-linecap="round" opacity=".85"/>`;
}

/** Vorderer Rand des Nests, liegt vor Pip. */
function nestFront(k, cx, cy, w) {
  const r = rnd(77);
  let straw = '';
  for (let i = 0; i < 22; i++) {
    const x = f1(cx - w * 0.42 + r() * w * 0.84), y = f1(cy + 12 + r() * 10);
    straw += `M${x} ${y} l${f1((r() - 0.5) * 26)} ${f1(-3 + r() * 6)} `;
  }
  return `<path d="M${cx - w / 2 + 2} ${cy + 24} C${cx - w * 0.4} ${cy + 6} ${cx + w * 0.4} ${cy + 6} ${cx + w / 2 - 2} ${cy + 24} Q${cx} ${cy + 32} ${cx - w / 2 + 2} ${cy + 24}Z" fill="url(#${k}n)"/>
    <path d="${straw}" stroke="#e0c080" stroke-width="1.4" fill="none" stroke-linecap="round" opacity=".9"/>
    <path d="M${cx - w * 0.42} ${cy + 14} Q${cx} ${cy + 4} ${cx + w * 0.42} ${cy + 14}" stroke="#f0d49a" stroke-width="1.6" fill="none" opacity=".6"/>`;
}

// Zubehör, das beim Schlafen neben Pip im Nest liegt. Ursprung = Auflagepunkt.
const SLEEP_GEAR = {
  nadelfechter: '<path d="M-30 4 L14 -2" stroke="#59626a" stroke-width="2.2" stroke-linecap="round"/><path d="M-30 3.2 L14 -2.8" stroke="#eef3f6" stroke-width=".8"/><ellipse cx="12" cy="-2" rx="2.2" ry="1" fill="#2a2420"/><path d="M6 -1 l-1 2 M3 -.6 l-1 2" stroke="#c0392b" stroke-width="1.6"/><path d="M14 -2 q6 4 4 10" stroke="#c0392b" stroke-width=".9" fill="none"/>',
  knopftraeger: '<ellipse cx="0" cy="0" rx="15" ry="7" fill="#7a3f1d"/><ellipse cx="0" cy="-1.4" rx="15" ry="7" fill="#b0623a"/><ellipse cx="0" cy="-1.4" rx="10" ry="4.4" fill="none" stroke="#6e3418" stroke-width="1.2"/><g fill="#3a1808"><circle cx="-3" cy="-3" r="1.2"/><circle cx="3" cy="-3" r="1.2"/><circle cx="-3" cy=".4" r="1.2"/><circle cx="3" cy=".4" r="1.2"/></g><path d="M-12 -4 Q-6 -8 2 -8" stroke="#f0b886" stroke-width="1" fill="none" opacity=".7"/>',
  huscher: '<path d="M-20 2 C-12 -6 0 2 10 -4 C16 -6 20 -2 18 2 C10 8 -6 6 -20 2Z" fill="#3f7a8c"/><path d="M-14 1 C-6 -3 4 2 12 -2" stroke="#9fd2e0" stroke-width=".8" fill="none" opacity=".7"/>',
  kraeuterkundler: '<path d="M-8 2 C-10 -8 -6 -12 0 -12 C6 -12 10 -8 8 2Z" fill="#8a6a3e"/><path d="M-8 -6 C-4 -3 4 -3 8 -6 L7 -2 C3 0 -3 0 -7 -2Z" fill="#6e5030"/><path d="M-2 -12 Q-4 -18 -8 -20 M2 -12 Q4 -17 8 -18" stroke="#4a7a3a" stroke-width=".9" fill="none"/><path d="M-8 -20 C-12 -22 -12 -17 -8 -17Z M8 -18 C12 -20 12 -15 8 -15Z" fill="#7fb069"/>',
};

const pea = (x, y, r = 5) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#7fb04a"/><circle cx="${f1(x - r * 0.35)}" cy="${f1(y - r * 0.35)}" r="${f1(r * 0.35)}" fill="#d8f0a0" opacity=".7"/>`;

/** Bild am Ende: Pip im Nest mit Beute (`won`), verbunden bei Mondlicht (`lost`) oder heimgekehrt (`abandoned`). */
/** Große Garnrolle auf dem Boden, rund gezeichnet. x: Mitte, y: Unterkante. */
function bigSpool(k, x, y) {
  const c = '#1c0f08';
  const rim = (cy) => `<path d="M-18 ${cy} v5 a18 5 0 0 0 36 0 v-5Z" fill="#8a5a2e" stroke="${c}" stroke-width=".9"/><ellipse cy="${cy}" rx="18" ry="5" fill="#c08a4c" stroke="${c}" stroke-width=".9"/>`;
  const turns = [-30, -26, -22, -18, -14].map((v) => `M-13.6 ${v} a13.6 3.6 0 0 0 27.2 0`).join('');
  return `<defs>${lin(`${k}sp`, 0, 0, 1, 0, [[0, '#7a1f1a'], [0.35, '#d2483a'], [1, '#6e1a16']])}</defs>${shadow(x + 3, y + 2, 24, 6)}<g transform="translate(${x} ${y})">
    ${rim(-9)}<path d="M-14 -34 V-9 a14 3.8 0 0 0 28 0 V-34Z" fill="url(#${k}sp)" stroke="${c}" stroke-width=".9"/>
    <path d="${turns}" stroke="#5a1410" stroke-width=".9" fill="none" opacity=".7"/>
    ${rim(-40)}<ellipse cy="-40" rx="4" ry="1.3" fill="#3a2010"/><path d="M-11 -41.6 a13 3 0 0 1 9 -1.8" stroke="#f0c98a" stroke-width="1" fill="none" stroke-linecap="round"/>
    <path d="M12 -12 C22 -8 20 2 30 1 S40 -3 44 2" stroke="${c}" stroke-width="2.4" fill="none" stroke-linecap="round" opacity=".5"/><path d="M12 -12 C22 -8 20 2 30 1 S40 -3 44 2" stroke="#d2483a" stroke-width="1.4" fill="none" stroke-linecap="round"/></g>`;
}

export function endScene(kind, gear = 'nadelfechter') {
  const k = uid('en');
  if (kind === 'won') {
    return svg(`<rect width="360" height="200" fill="#1e120a"/>
      ${plankWall(k, 0, 150, { top: '#1e120a', bottom: '#4e301a', seed: 5, step: 40 })}
      ${floorBoards(k, 148, { near: '#5e3c22', far: '#2e1a0c' })}
      ${lightPool(k, 180, 110, 220, '#ffc46a', 0.55)}
      ${candle(300, 150, 1, { stub: true, halo: 60 })}
      <path d="M30 150 V90 H80 V150Z" fill="#4a2e18"/><path d="M30 90 H80" stroke="#c49a5a" stroke-width="1.2" opacity=".6"/>${jar(55, 150, 18, 30, '#d9a441')}
      ${nest(k, 180, 150, 200)}
      <g transform="translate(110 154)"><path d="M-14 6 C-16 -10 6 -16 14 -4 C18 4 8 10 -14 6Z" fill="#d9a050"/><path d="M-10 -2 C-4 -8 6 -8 10 -4" stroke="#ffe0a0" stroke-width="1.6" fill="none" opacity=".7"/><path d="M-6 0 l3 -3 M2 -1 l3 -3" stroke="#8a5220" stroke-width="1.4"/></g>
      ${pea(130, 166)}${pea(140, 170)}${pea(124, 172)}
      <g transform="translate(246 160)"><path d="M-14 6 L6 -12 L18 2 L4 8Z" fill="#f2d16b"/><path d="M-14 6 L4 8 L4 11 L-14 9Z" fill="#c8a040"/><circle cx="4" cy="-2" r="2.2" fill="#d9a441"/><circle cx="-4" cy="4" r="1.4" fill="#d9a441"/></g>
      <g transform="translate(226 170)"><rect x="-8" y="-10" width="16" height="16" rx="2" fill="#c0392b"/><rect x="-10" y="-12" width="20" height="4" rx="1" fill="#a8743f"/><rect x="-10" y="5" width="20" height="4" rx="1" fill="#a8743f"/><path d="M-8 -6 H8 M-8 -2 H8 M-8 2 H8" stroke="#8a2a20" stroke-width=".8"/></g>
      <g transform="translate(270 172)"><circle r="7" fill="#c9cfd4"/><circle r="5" fill="none" stroke="#8a9198" stroke-width="1"/><circle cx="-1.6" cy="-1.6" r="1" fill="#5a6068"/><circle cx="1.6" cy="1.6" r="1" fill="#5a6068"/><path d="M-5 -3 A6 6 0 0 1 -1 -6" stroke="#fff" stroke-width="1.2" fill="none"/></g>
      ${pipAt(184, 168, 1.6, gear, { happy: true })}${nestFront(k, 180, 150, 200)}
      ${twinkle(262, 160, 5)}${twinkle(118, 140, 4, 'a-twinkle t2')}${twinkle(232, 150, 3.4, 'a-twinkle t3')}${twinkle(150, 120, 3, 'a-twinkle t2')}
      ${bigSpool(k, 42, 186)}
      ${motes(10, 120, 40, 200, 100, 3)}
      ${vignette(k)}`);
  }
  const lost = kind === 'lost';
  return svg(`<defs>${lin(`${k}m`, 0, 0, 0, 1, [[0, '#c9d8f0', 0.35], [1, '#c9d8f0', 0]])}${rad(`${k}s`, 0.5, 0.5, 0.5, [[0, '#2a4a70'], [1, '#101c30']])}</defs>
    <rect width="360" height="200" fill="#120c0a"/>
    ${plankWall(k, 0, 150, { top: '#0e0a08', bottom: '#2a1c14', seed: 6, step: 40 })}
    ${floorBoards(k, 148, { near: '#2e2018', far: '#140e0a' })}
    <rect x="244" y="18" width="80" height="66" rx="4" fill="url(#${k}s)"/>
    ${lost ? '<circle cx="300" cy="40" r="11" fill="#f3efe6"/><circle cx="295" cy="36" r="10" fill="#22405f"/>' : '<path d="M244 70 H324 V84 H244Z" fill="#c9805a" opacity=".55"/><circle cx="270" cy="74" r="8" fill="#ffc07a" opacity=".8"/>'}
    ${twinkle(262, 30, 2.4)}${twinkle(316, 66, 2, 'a-twinkle t2')}${twinkle(256, 56, 1.6, 'a-twinkle t3')}
    <path d="M284 18 V84 M244 50 H324" stroke="#3a2212" stroke-width="5"/><rect x="244" y="18" width="80" height="66" rx="4" fill="none" stroke="#3a2212" stroke-width="7"/>
    <path d="M240 86 H328 V92 H240Z" fill="#4a2e18"/>
    <path d="M246 90 L150 200 H330 L322 90Z" fill="url(#${k}m)"/>
    ${motes(10, 200, 100, 110, 90, 8, '#dce8ff')}
    ${nest(k, 170, 152, 190)}
    ${candle(70, 152, 0.9, { stub: true, halo: 36 })}
    ${lost ? pipAt(170, 160, 1.7, gear, { curl: true, bandage: true }) : pipAt(172, 170, 1.6, gear)}${nestFront(k, 170, 152, 190)}${lost && SLEEP_GEAR[gear] ? `<g transform="translate(238 170)">${SLEEP_GEAR[gear]}</g>` : ''}
    ${lost ? `<path d="M214 168 q6 -3 12 0" stroke="#f3efe6" stroke-width="3" fill="none" stroke-linecap="round"/>${pea(120, 176, 4)}` : `${pea(120, 176, 4)}${pea(128, 180, 4)}`}
    <rect width="360" height="200" fill="#1a2a50" opacity=".18"/>
    ${vignette(k, 0.85)}`);
}

// ---------- Ereignisse ----------

const EVENTS = {
  knopfdose: (k) => {
    const r = rnd(8), cs = ['#d84a3a', '#3a7ad0', '#e8c050', '#5aa04a', '#f0f0e8', '#8a4ac0', '#c87a3a'];
    const btn = (x, y, rr) => { const c = cs[Math.floor(r() * cs.length)]; return `<circle cx="${x}" cy="${y}" r="${rr}" fill="${c}" stroke="#1a0e06" stroke-width=".6"/><circle cx="${x}" cy="${y}" r="${f1(rr * 0.7)}" fill="none" stroke="#000" stroke-width=".5" opacity=".25"/><g fill="#1a0e06"><circle cx="${f1(x - rr * 0.25)}" cy="${f1(y - rr * 0.2)}" r="${f1(rr * 0.13)}"/><circle cx="${f1(x + rr * 0.25)}" cy="${f1(y - rr * 0.2)}" r="${f1(rr * 0.13)}"/><circle cx="${f1(x - rr * 0.25)}" cy="${f1(y + rr * 0.2)}" r="${f1(rr * 0.13)}"/><circle cx="${f1(x + rr * 0.25)}" cy="${f1(y + rr * 0.2)}" r="${f1(rr * 0.13)}"/></g><path d="M${f1(x - rr * 0.6)} ${f1(y - rr * 0.4)} q${f1(rr * 0.3)} ${f1(-rr * 0.4)} ${f1(rr * 0.8)} ${f1(-rr * 0.4)}" stroke="#fff" stroke-width=".7" fill="none" opacity=".6"/>`; };
    let heap = '';
    for (let i = 0; i < 46; i++) { const a = r() * Math.PI, q = Math.sqrt(r()); heap += btn(f1(200 + Math.cos(a) * 48 * q), f1(112 - Math.sin(a) * 26 * q), f1(4 + r() * 4)); }
    return `<rect width="360" height="200" fill="#1a120c"/>
    ${plankWall(k, 0, 150, { top: '#1a120c', bottom: '#3e2c20', seed: 19, step: 30 })}
    ${floorBoards(k, 148, { near: '#5a3e28', far: '#2a1c10' })}
    ${lightPool(k, 200, 100, 150, '#ffd88a', 0.4)}
    <defs>${lin(`${k}t`, 0, 0, 1, 0, [[0, '#3a4a5a'], [0.35, '#c8d4dc'], [0.6, '#8a98a4'], [1, '#2a3440']])}${lin(`${k}l`, 0, 0, 0, 1, [[0, '#d84a3a'], [1, '#7a1a14']])}</defs>
    ${shadow(200, 168, 70, 8)}
    ${ink('M150 112 V158 C150 172 250 172 250 158 V112Z', `url(#${k}t)`, { w: 1, c: '#10161c' })}
    <path d="M150 130 C150 142 250 142 250 130 M150 150 C150 162 250 162 250 150" stroke="#2a3440" stroke-width="1" fill="none"/>
    <path d="M168 124 l10 26 M210 140 l20 -12" stroke="#ffd8a0" stroke-width="1" opacity=".25"/>
    <ellipse cx="200" cy="112" rx="50" ry="12" fill="#2a3440" stroke="#10161c" stroke-width="1"/>
    ${heap}
    <g transform="rotate(-14 284 132)"><ellipse cx="287" cy="134" rx="16" ry="44" fill="#10161c"/><ellipse cx="284" cy="132" rx="16" ry="44" fill="url(#${k}t)" stroke="#10161c" stroke-width="1"/><ellipse cx="284" cy="132" rx="11" ry="34" fill="none" stroke="#2a3440" stroke-width="1"/><ellipse cx="284" cy="132" rx="7" ry="20" fill="url(#${k}l)" stroke="#2a0a06" stroke-width=".7"/>${gl('M274 112 Q276 96 282 92', 1.4, 0.6)}</g>
    ${btn(120, 170, 6)}${btn(136, 176, 4.4)}${btn(258, 178, 5)}${btn(96, 160, 4)}
    ${bone('a-tumble', 110, 168, btn(110, 168, 5))}
    ${twinkle(186, 100, 3, 'a-twinkle')}${twinkle(222, 106, 2.4, 'a-twinkle t2')}
    ${motes(8, 120, 40, 160, 90, 41)}
    ${vignette(k)}
    ${pipAt(66, 172, 0.95, 'nadelfechter', { flip: true })}`;
  },
  honigtopf: (k) => `<rect width="360" height="200" fill="#1a120c"/>
    ${plankWall(k, 0, 150, { top: '#1a120c', bottom: '#44301e', seed: 23, step: 34 })}
    ${floorBoards(k, 148, { near: '#5a3e28', far: '#2a1c10' })}
    ${lightPool(k, 190, 90, 150, '#ffc85a', 0.45)}
    <defs>${rad(`${k}p`, 0.35, 0.3, 0.85, [[0, '#e8a060'], [0.6, '#b0602a'], [1, '#4a200a']])}${lin(`${k}h`, 0, 0, 0, 1, [[0, '#ffd860'], [1, '#d88a10']])}</defs>
    ${shadow(190, 170, 60, 8)}
    ${ink('M150 70 C130 80 128 140 150 166 C170 176 210 176 230 166 C252 140 250 80 230 70Z', `url(#${k}p)`, { w: 1.2, c: '#2a0e04', dx: 1, dy: 1.2 })}
    ${ink('M144 64 C144 56 236 56 236 64 C236 72 144 72 144 64Z', '#8a4a20', { w: 1, c: '#2a0e04' })}<ellipse cx="190" cy="64" rx="40" ry="5" fill="url(#${k}h)"/>
    ${ink('M160 66 C158 76 166 84 164 96 C170 92 172 80 176 68 Z M196 68 C198 80 194 90 200 104 C204 92 206 80 208 68Z', `url(#${k}h)`, { w: 0.7, c: '#8a4a08' })}
    ${bone('a-drip', 164, 100, `<path d="M164 96 C167 101 167 104 164 104 C161 104 161 101 164 96Z" fill="#ffc030"/>`)}${bone('a-drip d2', 200, 108, `<path d="M200 104 C203 109 203 112 200 112 C197 112 197 109 200 104Z" fill="#ffc030"/>`)}
    <path d="M150 110 Q190 120 230 110" stroke="#4a200a" stroke-width="1" fill="none"/><path d="M146 100 C140 120 142 140 150 158" stroke="#ffd0a0" stroke-width="2.4" fill="none" opacity=".35" stroke-linecap="round"/>
    <ellipse cx="190" cy="170" rx="26" ry="4" fill="#ffc030" opacity=".8"/>${gl('M176 169 h14', 1, 0.6)}
    <g transform="translate(248 62)">
      ${bone('a-breathe slow', 0, 8, `${ink('M-10 4 C-12 -4 4 -8 10 -2 C14 4 6 10 -2 10 C-6 10 -9 8 -10 4Z', '#e8b030', { w: 0.7, c: '#2a1a04' })}<path d="M-4 -5 C-3 2 -3 6 -4 10 M2 -5 C3 2 3 6 2 9" stroke="#2a1a04" stroke-width="2.2"/>
        ${ink('M-1 -6 C-6 -16 4 -18 5 -8Z', '#e8f4ff', { w: 0.5, c: '#5a6a7a', more: ' opacity=".85"' })}
        ${ink('M-15 2 C-16 -4 -10 -6 -8 -1 C-8 4 -14 6 -15 2Z', '#3a2a10', { w: 0.6, c: '#140a02' })}${pen('M-14 0 q1.6 1.4 3 0', '#e8b030', 0.7)}`)}
      ${[0, 1, 2].map((i) => bone(`a-rise r${i + 1}`, -18, -8, `<path d="M${-18 - i * 3} ${-8 - i * 5} h4 l-4 3 h4" stroke="#f0e0b0" stroke-width=".8" fill="none"/>`)).join('')}</g>
    ${motes(8, 120, 30, 160, 90, 43, '#ffe8a0')}
    ${vignette(k)}
    ${pipAt(70, 172, 0.95, 'nadelfechter', { flip: true })}`,
  spieluhr: (k) => `<rect width="360" height="200" fill="#160e0a"/>
    ${plankWall(k, 0, 150, { top: '#160e0a', bottom: '#3a2618', seed: 27, step: 28 })}
    ${floorBoards(k, 148, { near: '#5a3e28', far: '#2a1c10' })}
    ${lightPool(k, 190, 80, 160, '#ffe0b0', 0.42)}
    <defs>${lin(`${k}b`, 0, 0, 0, 1, [[0, '#9a4a3a'], [1, '#4a1a14']])}${lin(`${k}g`, 0, 0, 1, 0, [[0, '#8a6a20'], [0.5, '#ffe08a'], [1, '#8a6a20']])}</defs>
    ${shadow(190, 170, 70, 8)}
    ${ink('M130 120 V160 H250 V120Z', `url(#${k}b)`, { w: 1.2, c: '#1a0606', dx: 1, dy: 1.2 })}
    <path d="M130 124 H250 M130 156 H250" stroke="url(#${k}g)" stroke-width="2"/><path d="M180 136 c4 -6 16 -6 20 0 c-4 6 -16 6 -20 0Z" fill="none" stroke="#e8c050" stroke-width="1"/>
    ${ink('M130 120 L120 58 H240 L250 120Z', '#6a2a20', { w: 1.2, c: '#1a0606' })}<path d="M126 64 H236 L244 116 H136Z" fill="#c8b8d0" opacity=".25"/><path d="M124 60 H238" stroke="url(#${k}g)" stroke-width="2.4"/>
    <ellipse cx="190" cy="120" rx="54" ry="6" fill="#2a0e0a" stroke="#1a0606" stroke-width=".8"/>
    <ellipse cx="190" cy="118" rx="14" ry="3" fill="url(#${k}g)" stroke="#3a2408" stroke-width=".6"/>
    ${bone('a-spin', 190, 118, `<path d="M190 118 V86" stroke="#3a2408" stroke-width="1"/>
      ${ink('M182 104 C180 96 200 96 198 104 L204 110 H176Z', '#f4c8d8', { w: 0.6, c: '#5a2a3a' })}<path d="M178 108 Q190 112 202 108" stroke="#fff" stroke-width=".8" fill="none" opacity=".7"/>
      ${ink('M186 104 C185 94 195 94 194 104Z', '#f8e8e0', { w: 0.5, c: '#5a2a3a' })}<path d="M186 96 L176 86 M194 96 L204 88" stroke="#5a2a3a" stroke-width="2.4" stroke-linecap="round"/><path d="M186 96 L176 86 M194 96 L204 88" stroke="#f8e0d8" stroke-width="1.4" stroke-linecap="round"/>
      ${ink('M185.6 88 C185.6 82 194.4 82 194.4 88 C194.4 92 185.6 92 185.6 88Z', '#f8e0d0', { w: 0.5, c: '#5a2a3a' })}<path d="M186 85 C188 80 194 81 195 86" fill="#6a3a1a"/><path d="M187.6 88.4 q.8 .6 1.6 0 M190.8 88.4 q.8 .6 1.6 0" stroke="#3a1a10" stroke-width=".5" fill="none"/>
      <path d="M190 110 L186 118 M190 110 L194 118" stroke="#f8e0d8" stroke-width="1.6"/>`)}
    <path d="M250 140 h8" stroke="#3a2408" stroke-width="2"/>${bone('a-key', 258, 140, `<g transform="translate(258 140)">${ink('M0 -1.4 L3 -1.4 C4 -7 12 -9 13 -3 C13.6 0 13.6 0 13 3 C12 9 4 7 3 1.4 L0 1.4Z', `url(#${k}g)`, { w: 0.6, c: '#4a3410' })}</g>`)}
    ${[0, 1, 2].map((i) => bone(`a-rise r${i + 1}`, 214 + i * 10, 100, `<path d="M${214 + i * 10} ${100 - i * 4} v-8 l5 -2 v8" stroke="#ffe8b0" stroke-width="1" fill="none"/><ellipse cx="${212.6 + i * 10}" cy="${100 - i * 4}" rx="1.8" ry="1.3" fill="#ffe8b0"/><ellipse cx="${217.6 + i * 10}" cy="${98 - i * 4}" rx="1.8" ry="1.3" fill="#ffe8b0"/>`)).join('')}
    ${twinkle(150, 70, 2.4, 'a-twinkle t2')}${twinkle(230, 74, 2, 'a-twinkle t3')}
    ${motes(10, 110, 30, 170, 100, 47, '#ffe8d0')}
    ${vignette(k)}
    ${pipAt(70, 172, 0.95, 'nadelfechter', { flip: true })}`,
  lehrling: (k) => {
    const sh = (x, flip) => `<g transform="translate(${x} 166) scale(${flip ? -1 : 1} 1)">${ink('M-4 0 C-6 -14 -2 -30 4 -34 L26 -34 C30 -26 28 -14 32 -10 C48 -8 58 -4 58 4 C40 8 10 8 -4 4Z', '#4a2a16', { w: 1.2, c: '#120804', dx: 1, dy: 1.2 })}<path d="M6 -34 L4 -6 M28 -10 C22 -8 14 -6 10 -2" stroke="#120804" stroke-width="1" fill="none"/><path d="M26 -18 l10 4 M24 -14 l10 3" stroke="#d8c8a8" stroke-width="1.2"/>${gl('M10 -2 C30 -4 44 -4 54 0', 1.4, 0.4, '#ffd8a0')}<path d="M-4 4 C10 8 40 8 58 4 L58 7 C40 11 10 11 -4 7Z" fill="#1a0e06"/></g>`;
    return `<rect width="360" height="200" fill="#1a120c"/>
    ${plankWall(k, 0, 150, { top: '#1a120c', bottom: '#3e2c20', seed: 31, step: 30 })}
    ${floorBoards(k, 148, { near: '#5a3e28', far: '#2a1c10' })}
    ${lightPool(k, 200, 80, 170, '#ffd88a', 0.35)}
    ${shadow(180, 168, 110, 7)}
    ${sh(110, false)}${sh(250, true)}
    ${bone('a-sweep', 290, 20, `<path d="M290 0 L270 150" stroke="#1a0e06" stroke-width="5" stroke-linecap="round"/><path d="M290 0 L270 150" stroke="#a87a4a" stroke-width="3.4" stroke-linecap="round"/>${ink('M262 146 L280 146 L292 176 L250 176Z', '#c8a860', { w: 0.9, c: '#3a2a10' })}<path d="M262 150 H280" stroke="#7a3a1a" stroke-width="2"/><path d="M256 160 l-2 16 M262 158 l-1 18 M268 158 v18 M274 158 l1 18 M280 158 l3 18 M286 160 l3 16" stroke="#8a6a30" stroke-width=".8"/>`)}
    ${[0, 1, 2, 3].map((i) => bone(`a-steam r${i}`, 240 + i * 8, 172, `<circle cx="${240 + i * 8}" cy="172" r="${8 + i * 2}" fill="#d8c8a8" opacity=".35"/>`)).join('')}
    <g fill="#e8c98a">${[[150, 176], [200, 182], [220, 174]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.6"/>`).join('')}</g>
    ${motes(12, 200, 90, 120, 80, 51, '#e8d8b0')}
    ${vignette(k)}
    ${pipAt(52, 172, 0.95, 'nadelfechter', { flip: true })}`;
  },
  flaschenpost: (k) => `<rect width="360" height="200" fill="#080c08"/>
    ${bricks(k, 0, 0, 360, 120, { seed: 81, h: 15, w: 30, tones: SEWER, mortar: '#121812' })}
    <path d="M200 124 V70 A50 46 0 0 1 300 70 V124Z" fill="#040604"/><path d="M200 70 A50 46 0 0 1 300 70" stroke="#3a4238" stroke-width="6" fill="none"/><path d="M196 70 A54 50 0 0 1 304 70" stroke="#0a0c0a" stroke-width="1.2" fill="none"/>
    ${pipe(300, 40, 60, 12, 'h', '#6a6a58')}<path d="M300 34 h-6 v12 h6" fill="#4a4a3c" stroke="#141410" stroke-width=".6"/>
    <path d="M294 42 C286 50 284 80 286 124" stroke="#6ab0a0" stroke-width="6" fill="none" opacity=".55"/>${bone('a-shimmer', 288, 70, '<path d="M287 56 V100" stroke="#e0fff4" stroke-width="1" opacity=".6"/>')}
    <path d="M0 116 H360 V124 H0Z" fill="#4a5244" stroke="#060806" stroke-width=".8"/>
    ${water(k, 0, 124, 360, 76, { seed: 13, rings: [[190, 150, 0], [230, 156, 2]] })}
    ${lightPool(k, 190, 60, 150, '#a8f0c0', 0.25)}
    <defs>${lin(`${k}b`, 0, 0, 1, 1, [[0, '#a8e0a0', 0.7], [0.5, '#4a8a5a', 0.75], [1, '#1a3a2a', 0.85]])}</defs>
    ${bone('a-bob', 190, 148, `<g transform="rotate(-14 190 146)">
      ${ink('M150 140 C150 132 156 130 164 130 L212 130 C220 130 224 134 228 137 L240 137 V145 L228 145 C224 148 220 152 212 152 L164 152 C156 152 150 150 150 140Z', `url(#${k}b)`, { w: 1, c: '#0a1a10' })}
      <rect x="240" y="135" width="8" height="12" rx="1.6" fill="#a87a4a" stroke="#2a1a0a" stroke-width=".7"/>
      ${ink('M166 136 C176 132 196 132 206 136 L206 146 C196 150 176 150 166 146Z', '#f0e0b8', { w: 0.6, c: '#5a4a2a' })}<path d="M166 136 v10 M206 136 v10" stroke="#c0392b" stroke-width="1.6"/>
      ${gl('M156 134 Q180 131 220 132', 1.6, 0.6)}</g>`)}
    <path d="M150 156 Q190 160 240 154" stroke="#c8f0e0" stroke-width=".8" fill="none" opacity=".4"/>
    ${drop(120, 40)}${motes(8, 150, 30, 120, 80, 53, '#d8ffe0')}
    ${vignette(k, 0.8)}
    ${pipAt(60, 120, 0.9, 'nadelfechter', { flip: true })}`,
  leuchtpilze: (k) => `<rect width="360" height="200" fill="#050805"/>
    ${bricks(k, 0, 0, 360, 150, { seed: 83, h: 15, w: 30, tones: ['#2e362e', '#283028', '#343c32', '#222a22'], mortar: '#0a0e0a' })}
    <path d="M120 150 V70 A80 60 0 0 1 280 70 V150Z" fill="#030503"/><path d="M120 70 A80 60 0 0 1 280 70" stroke="#2a322a" stroke-width="7" fill="none"/>
    <path d="M150 150 V96 A50 36 0 0 1 250 96 V150Z" fill="#0a1410" opacity=".8"/>
    <path d="M30 0 C26 40 34 80 28 150 M330 0 C336 50 326 100 332 150" stroke="#2a4a2a" stroke-width="6" opacity=".5" fill="none"/>
    <defs>${rad(`${k}r`, 0.5, 0.5, 0.5, [[0, '#8af0b0', 0.45], [1, '#8af0b0', 0]])}</defs>
    <rect x="0" y="148" width="360" height="52" fill="#1a2018"/>${mossAt([[0, 150, 120, 148, 240, 150, 360, 149]], 11)}
    ${bone('a-glow slow', 200, 160, `<ellipse cx="200" cy="160" rx="110" ry="50" fill="url(#${k}r)"/>`)}
    ${Array.from({ length: 11 }, (_, i) => { const a = (i / 11) * Math.PI * 2; return shroom(f1(200 + Math.cos(a) * 62), f1(166 + Math.sin(a) * 16), f1(1.1 + (i % 3) * 0.35), `a-glowpulse`, ['#9af0c0', '#a8f0e0', '#c8f0a0'][i % 3]); }).join('')}
    ${Array.from({ length: 6 }, (_, i) => bone(`a-mote m${i % 5}`, 170 + i * 12, 120, `<circle cx="${170 + i * 12}" cy="${120 + (i % 3) * 8}" r="1.4" fill="#c8ffd8"/>`)).join('')}
    ${vignette(k, 0.85)}
    ${pipAt(60, 170, 0.95, 'nadelfechter', { flip: true })}`,
  ring: (k) => {
    const r = rnd(9);
    const stones = Array.from({ length: 9 }, (_, i) => { const x = 120 + i * 28 + r() * 10, y = 132 + r() * 20, w = 16 + r() * 12; return ink(`M${f1(x - w)} ${f1(y + 6)} C${f1(x - w)} ${f1(y - 8)} ${f1(x + w)} ${f1(y - 10)} ${f1(x + w)} ${f1(y + 6)}Z`, SEWER[i % 4], { w: 0.8, c: '#060806' }) + gl(`M${f1(x - w * 0.6)} ${f1(y - 2)} Q${x} ${f1(y - 7)} ${f1(x + w * 0.4)} ${f1(y - 5)}`, 1, 0.3); }).join('');
    return `<rect width="360" height="200" fill="#080c08"/>
    ${bricks(k, 0, 0, 360, 120, { seed: 85, h: 26, w: 46, tones: ['#4a4436', '#3e3a2e', '#55503e', '#36322a'], mortar: '#14120c' })}
    ${[[90, 'a-sway s2'], [150, 'a-sway s5'], [270, 'a-sway s3']].map(([x, cls]) => bone(cls, x, 0, `<path d="M${x} 0 C${x - 6} 20 ${x + 8} 34 ${x + 2} 56 M${x + 2} 30 q8 6 10 16" stroke="#2a1a10" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M${x} 0 C${x - 6} 20 ${x + 8} 34 ${x + 2} 56" stroke="#6a4a2a" stroke-width="1.6" fill="none" stroke-linecap="round"/>`)).join('')}
    ${mossAt([[0, 30, 40, 28, 80, 30, 120, 29], [200, 60, 240, 58, 300, 61, 360, 59]], 13)}
    ${water(k, 0, 120, 360, 80, { seed: 17, rings: [[214, 152, 0], [180, 166, 2]] })}<path d="M0 116 H120 V124 H0Z" fill="#4a5244" stroke="#060806" stroke-width=".8"/>
    ${lightPool(k, 214, 140, 70, '#ffe08a', 0.35)}
    ${stones}
    <defs>${lin(`${k}g`, 0, 0, 1, 1, [[0, '#fff8c0'], [0.4, '#f0c040'], [1, '#8a5a10']])}</defs>
    <g transform="rotate(-20 214 146)"><ellipse cx="214" cy="146" rx="12" ry="5" fill="none" stroke="#3a2408" stroke-width="5"/><ellipse cx="214" cy="146" rx="12" ry="5" fill="none" stroke="url(#${k}g)" stroke-width="3.4"/>${ink('M209 139 L214 134 L219 139 L214 142Z', '#c84a8a', { w: 0.5, c: '#3a0a1a' })}</g>
    ${twinkle(206, 140, 4, 'a-twinkle')}${twinkle(222, 136, 2.6, 'a-twinkle t2')}
    ${drop(150, 40)}${motes(8, 150, 40, 140, 80, 57, '#fff0c0')}
    ${vignette(k, 0.8)}
    ${pipAt(60, 120, 0.9, 'nadelfechter', { flip: true })}`;
  },
  strudel: (k) => `<rect width="360" height="200" fill="#060a08"/>
    ${bricks(k, 0, 0, 360, 110, { seed: 87, h: 10, w: 22, tones: ['#5a4a40', '#4a3c34', '#665448', '#3e322c'], mortar: '#141010' })}
    <path d="M0 52 H360" stroke="#2a201a" stroke-width="5"/><path d="M0 50 H360" stroke="#8a7a6a" stroke-width="1" opacity=".4"/>
    ${pipe(140, 60, 50, 14, 'h', '#5a5a4a')}<path d="M190 60 C196 72 194 92 196 108" stroke="#6ab0a0" stroke-width="7" fill="none" opacity=".5"/>
    ${water(k, 0, 106, 360, 94, { seed: 19 })}<path d="M0 116 H120 V124 H0Z" fill="#4a5244" stroke="#060806" stroke-width=".8"/>
    <defs>${rad(`${k}s`, 0.5, 0.5, 0.5, [[0, '#000', 0.95], [0.4, '#0a1a16', 0.7], [1, '#1a3a34', 0]])}</defs>
    <ellipse cx="220" cy="150" rx="70" ry="24" fill="url(#${k}s)"/>
    <g transform="translate(220 150) scale(1 .34)">${[[60, 'a-swirl', 1.4], [42, 'a-swirl v2', 1.2], [26, 'a-swirl v3', 1]].map(([rr, cls, w]) => bone(cls, 0, 0, `<path d="M${rr} 0 A${rr} ${rr} 0 0 0 0 ${-rr} M${-rr} 0 A${rr} ${rr} 0 0 0 0 ${rr} M0 ${-rr * 0.8} A${rr * 0.8} ${rr * 0.8} 0 0 0 ${-rr * 0.8} 0" stroke="#a8e8d8" stroke-width="${w * 3}" fill="none" opacity=".5" stroke-linecap="round"/>`)).join('')}</g>
    ${ink('M270 80 H340 V150 H270Z', '#2a2e2a', { w: 1, c: '#060806' })}<path d="${[280, 290, 300, 310, 320, 330].map((x) => `M${x} 80 V150`).join(' ')}" stroke="#060806" stroke-width="3.4"/><path d="${[280, 290, 300, 310, 320, 330].map((x) => `M${x - 1} 80 V149`).join(' ')}" stroke="#7a8a7a" stroke-width=".7"/>
    ${bone('a-bob', 200, 140, '<path d="M196 140 l8 -2 l-2 4Z" fill="#8a6a3a"/>')}${bone('a-swirl v2', 220, 150, '<ellipse cx="236" cy="150" rx="3" ry="1.4" fill="#c8b890"/>')}
    ${motes(8, 120, 40, 200, 60, 59, '#d8ffe0')}
    ${vignette(k, 0.8)}
    ${pipAt(70, 120, 0.9, 'nadelfechter', { flip: true })}`,
  kruemelspur: (k) => `<rect width="360" height="200" fill="#1e120a"/>
    ${plankWall(k, 0, 160, { top: '#1e120a', bottom: '#4a2c18', seed: 17, step: 32 })}
    ${floorBoards(k, 158, { near: '#5e3c22', far: '#2e1a0c' })}
    ${lightPool(k, 300, 150, 120, '#ffd27a', 0.35)}
    ${barrel(236, 176, 100, 128)}
    ${sack(342, 176, 46, 42, { tone: 1 })}
    ${lightPool(k + 't', 298, 156, 50, '#ffe08a', 0.35)}
    <g transform="translate(296 ${f1(174 - 27 * 0.74)}) scale(.74)">${mausefalle()}</g>
    <g transform="translate(252 170)"><ellipse cx="0" cy="1.6" rx="5" ry="1.6" fill="#000" opacity=".4"/><circle r="4" fill="#f2c94a"/><circle r="2.8" fill="none" stroke="#b8902a" stroke-width=".8"/><circle cx="-1.2" cy="-1.2" r="1.2" fill="#fff8d8"/></g>${twinkle(252, 168, 7)}
    <g fill="#e8c98a">${[[72, 170, 2.6], [96, 166, 2], [120, 171, 2.4], [142, 165, 1.8], [162, 169, 2.2], [182, 164, 1.6], [198, 168, 2]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/><circle cx="${f1(x - r * 0.3)}" cy="${f1(y - r * 0.3)}" r="${f1(r * 0.35)}" fill="#fff4d8"/>`).join('')}</g>
    ${cornerWeb(360, 0, 1.2, 'r')}
    ${motes(8, 220, 60, 130, 90, 13)}
    ${vignette(k)}
    ${pipAt(40, 172, 0.95, 'nadelfechter', { flip: true })}`,
  weinfass: (k) => `<rect width="360" height="200" fill="#1e120a"/>
    ${bricks(k, 0, 0, 360, 160, { seed: 2, h: 16, w: 34, tones: ['#3e2a1e', '#342418', '#46301f', '#2e1e14'] })}
    ${floorBoards(k, 158, { near: '#4e3220', far: '#24160c' })}
    ${lightPool(k, 60, 40, 140, '#ffc46a', 0.4)}
    ${candle(60, 70, 0.7, { halo: 30 })}<path d="M40 70 H80 V74 H40Z" fill="#5a3a1c"/>
    <path d="M112 182 L124 150 M252 182 L240 150" stroke="#4a2e18" stroke-width="8" stroke-linecap="round"/>
    <defs>${lin(`${k}b`, 0, 0, 0, 1, [[0, '#3a2210'], [0.3, '#a8703c'], [0.5, '#b97f46'], [0.85, '#6e4321'], [1, '#2e1a0c']])}${rad(`${k}e`, 0.45, 0.4, 0.6, [[0, '#a8743f'], [1, '#4e3018']])}</defs>
    <path d="M100 60 Q182 48 264 60 Q272 108 264 156 Q182 168 100 156 Q92 108 100 60Z" fill="url(#${k}b)"/>
    <path d="M108 72 Q182 62 256 72 M106 100 Q182 92 260 100 M106 124 Q182 120 260 124 M108 146 Q182 152 256 146" stroke="#2a170b" stroke-width="1" fill="none" opacity=".5"/>
    <path d="M128 58 Q122 108 128 158 M234 58 Q240 108 234 158" stroke="#2c2622" stroke-width="7" fill="none"/>
    <path d="M126 60 Q120 108 126 156" stroke="#8c8278" stroke-width="1.4" fill="none" opacity=".7"/>
    <ellipse cx="100" cy="108" rx="16" ry="48" fill="url(#${k}e)" stroke="#2c2622" stroke-width="5"/>
    <g stroke="#3a2412" stroke-width=".8" fill="none" opacity=".6"><path d="M90 80 V136 M100 62 V154 M110 80 V136"/></g>
    <path d="M94 116 H80 V122 H94Z" fill="#7a5228"/><path d="M80 112 V126" stroke="#5a3a1c" stroke-width="4" stroke-linecap="round"/><path d="M86 112 V108" stroke="#5a3a1c" stroke-width="3"/>
    ${bone('a-drip', 79, 128, '<path d="M79 124 C82 129 82 132 79 132 C76 132 76 129 79 124Z" fill="#9a1e2c"/>')}${bone('a-drip d2', 79, 128, '<path d="M79 124 C82 129 82 132 79 132 C76 132 76 129 79 124Z" fill="#9a1e2c"/>')}
    <defs>${rad(`${k}p`, 0.5, 0.4, 0.6, [[0, '#b0303a'], [1, '#4a0e18']])}</defs>
    <ellipse cx="80" cy="172" rx="34" ry="6" fill="url(#${k}p)"/><ellipse cx="72" cy="170.6" rx="10" ry="1.6" fill="#ff9a9a" opacity=".45"/>
    <path d="M110 64 Q160 54 220 58" stroke="#ffd9a0" stroke-width="2.4" fill="none" opacity=".35" stroke-linecap="round"/>
    ${fly(150, 90, 1.5, 0)}${fly(196, 72, 1.3, 1)}${fly(120, 60, 1.2, 2)}${fly(230, 110, 1.4, 3)}${fly(96, 150, 1.2, 4)}${fly(176, 124, 1.1, 5)}
    ${vignette(k)}
    ${pipAt(300, 172, 0.95, 'nadelfechter')}`,
  knechtwuerfel: (k) => `<rect width="360" height="200" fill="#1a0f08"/>
    ${plankWall(k, 0, 160, { top: '#140a06', bottom: '#3e2414', seed: 8, step: 30 })}
    ${floorBoards(k, 158, { near: '#5a3820', far: '#2a180c' })}
    ${lightPool(k, 190, 160, 150, '#ffc46a', 0.4)}
    <path d="M0 0 H360 V40 H0Z" fill="#3a2212"/><path d="M0 40 H360 V48 H0Z" fill="#5a3a1c"/><path d="M0 48 H360" stroke="#000" stroke-width="6" opacity=".35"/>
    <path d="M40 48 h18 v152 h-18Z M304 48 h18 v152 h-18Z" fill="#3a2212"/>
    ${boot(100, 174, 1.05, 'a-stomp s3', '#3a2414', '#5a4a3a')}${boot(262, 176, 1.1, 'a-stomp s2', '#4a2e1c', '#3e4a5e')}
    ${bone('a-tumble', 176, 164, '<g transform="translate(176 164)"><rect x="-11" y="-11" width="22" height="22" rx="5" fill="#f3e3c0"/><path d="M-11 -6 V6 Q-11 11 -6 11 H6" stroke="#b8946a" stroke-width="2" fill="none"/><g fill="#2a170b"><circle cx="-5" cy="-5" r="2.4"/><circle cx="5" cy="5" r="2.4"/><circle r="2.4"/></g></g>')}
    ${motes(8, 120, 60, 140, 100, 4)}
    ${vignette(k)}
    ${pipAt(322, 172, 0.85, 'nadelfechter')}`,
  kerzenwachs: (k) => `<rect width="360" height="200" fill="#1a0f08"/>
    ${plankWall(k, 0, 200, { top: '#140a06', bottom: '#3e2414', seed: 12, step: 36 })}
    ${lightPool(k, 170, 70, 230, '#ffc46a', 0.65)}
    <path d="M20 132 H340 V146 H20Z" fill="#7a5228"/><path d="M20 132 H340" stroke="#e0b47a" stroke-width="1.4" opacity=".8"/><path d="M20 146 H340" stroke="#000" stroke-width="8" opacity=".3"/>
    <path d="M40 146 l0 26 l16 -26Z M320 146 l0 26 l-16 -26Z" fill="#5a3a1c"/>
    ${jar(64, 132, 20, 30, '#7a2a3a')}${jar(88, 132, 14, 20, '#d9a441')}
    <g transform="translate(170 132)">
      <ellipse cx="0" cy="0" rx="34" ry="5" fill="#efe0c0"/><path d="M-30 0 C-36 4 -24 6 -18 2 M10 1 C16 6 30 6 28 1" fill="#efe0c0"/>
      <defs>${lin(`${k}c`, 0, 0, 1, 0, [[0, '#fff4dc'], [0.55, '#f0dcb2'], [1, '#b8946a']])}</defs>
      <path d="M-20 0 V-40 C-20 -46 20 -46 20 -40 V0Z" fill="url(#${k}c)"/>
      <path d="M-20 -40 C-24 -30 -18 -26 -21 -14 C-19 -10 -16 -14 -17 -24 C-16 -30 -12 -34 -12 -42" fill="#fff8e6"/>
      <path d="M8 -44 C10 -36 14 -36 13 -26 C15 -22 18 -26 17 -34 C17 -40 20 -40 20 -40" fill="#fff8e6"/>
      ${bone('a-wax', -18, -14, '<path d="M-18 -16 C-15 -12 -15 -9 -18 -9 C-21 -9 -21 -12 -18 -16Z" fill="#fff8e6"/>')}
      <path d="M-14 -36 V-6" stroke="#fff" stroke-width="2.4" opacity=".5" stroke-linecap="round"/>
      <path d="M0 -44 V-52" stroke="#2a170b" stroke-width="1.6"/>
    </g>
    ${bone('a-flame', 170, 82, '<path d="M170 50 C178 66 178 76 170 82 C162 76 162 66 170 50Z" fill="#ffcf4a"/><path d="M170 60 C174 70 174 76 170 80 C166 76 166 70 170 60Z" fill="#fffbe0"/><ellipse cx="170" cy="78" rx="2" ry="3" fill="#8ab4ff" opacity=".55"/>')}
    ${steam(170, 40, 2, '#a89a8a', 0.2, 4)}
    ${motes(12, 100, 20, 160, 100, 21)}
    ${vignette(k, 0.8)}
    ${pipAt(268, 132, 0.9, 'nadelfechter')}`,
  mauseloch: (k) => `<rect width="360" height="200" fill="#1e120a"/>
    ${bricks(k, 0, 0, 360, 168, { seed: 7, h: 14, w: 30 })}
    ${floorBoards(k, 166, { near: '#5a3820', far: '#2a180c' })}
    <defs>${rad(`${k}h`, 0.5, 0.8, 0.8, [[0, '#ffb05a'], [0.5, '#8a4a1e'], [1, '#2a1408']])}</defs>
    <path d="M150 168 V118 Q150 84 190 84 Q230 84 230 118 V168Z" fill="url(#${k}h)"/>
    <path d="M150 168 V118 Q150 84 190 84 Q230 84 230 118 V168" stroke="#2a1a10" stroke-width="4" fill="none"/>
    <path d="M168 120 h44 M172 140 h36" stroke="#5a3018" stroke-width="2"/>
    <g fill="#d9a441"><circle cx="178" cy="116" r="2.4"/><rect x="190" y="112" width="5" height="8" rx="1.4" fill="#c0392b"/><circle cx="204" cy="116" r="2.6" fill="#8fbf5a"/></g>
    ${lightPool(k, 190, 150, 130, '#ffb05a', 0.45)}
    ${candle(214, 166, 0.45, { stub: true, halo: 20 })}
    <g transform="translate(248 168)"><circle r="6" fill="#ffd27a"/><circle r="4" fill="none" stroke="#c8a040" stroke-width="1"/><circle cx="-2" cy="-2" r="1.4" fill="#fff8d8"/></g>
    <g transform="translate(264 172)"><circle r="5" fill="#b0623a"/><g fill="#5e2c14"><circle cx="-1.4" cy="-1.4" r=".9"/><circle cx="1.4" cy="-1.4" r=".9"/><circle cx="-1.4" cy="1.4" r=".9"/><circle cx="1.4" cy="1.4" r=".9"/></g></g>
    <path d="M274 172 l8 -3 l3 4 l-8 2Z" fill="#c9cfd4"/>
    ${twinkle(248, 162, 4.4)}${twinkle(283, 170, 3, 'a-twinkle t2')}
    ${pipAt(206, 168, 1.05, 'hilde', { glasses: true, fur: ['#e0c8a6', '#9a7e62', '#4e3a2a'] })}
    ${vignette(k)}
    ${pipAt(70, 174, 0.95, 'nadelfechter', { flip: true })}`,
};

export function eventScene(id) {
  const k = uid('ev');
  return svg(EVENTS[id] ? EVENTS[id](k) : '<rect width="360" height="200" fill="#4a2c16"/>');
}

// ---------- Pip in jeder Rolle ----------

const PROPS = {
  nadelfechter: () => `${bone('a-sway s5', 300, 0, '<path d="M300 0 V70" stroke="#c0392b" stroke-width="1.4"/><circle cx="300" cy="72" r="3" fill="#c0392b"/>')}
    <g transform="translate(60 150)"><ellipse cx="0" cy="0" rx="34" ry="22" fill="#a8323a"/><path d="M-30 -6 Q0 -24 30 -6" stroke="#e06a6a" stroke-width="2" fill="none" opacity=".6"/><path d="M-34 0 Q0 30 34 0" stroke="#5a1418" stroke-width="2" fill="none" opacity=".6"/>
      ${[[-14, -10, -24, -40], [0, -16, 4, -48], [14, -8, 30, -36]].map(([x, y, a, b]) => `<path d="M${x} ${y} L${a} ${b}" stroke="#c9cfd4" stroke-width="1.6"/><circle cx="${a}" cy="${b}" r="3" fill="#ffd27a"/>`).join('')}</g>
    <g transform="translate(306 160)"><rect x="-20" y="-24" width="40" height="30" rx="3" fill="#c49a5a"/><rect x="-16" y="-20" width="32" height="22" fill="#3f6a7c"/><path d="M-16 -16 H16 M-16 -12 H16 M-16 -8 H16 M-16 -4 H16" stroke="#2b4a58" stroke-width="1"/><rect x="-22" y="-28" width="44" height="5" rx="2" fill="#a8743f"/><rect x="-22" y="5" width="44" height="5" rx="2" fill="#a8743f"/></g>`,
  knopftraeger: () => `${[[50, 170, 12, '#b0623a'], [86, 182, 8, '#3f6a7c'], [300, 176, 10, '#d9a441'], [326, 158, 7, '#8a3a5a']].map(([x, y, r, c]) => `<g transform="translate(${x} ${y})"><circle r="${r}" fill="${c}"/><circle r="${f1(r * 0.7)}" fill="none" stroke="#000" stroke-width="1" opacity=".3"/><g fill="#000" opacity=".45"><circle cx="${f1(-r * 0.25)}" cy="${f1(-r * 0.25)}" r="${f1(r * 0.12)}"/><circle cx="${f1(r * 0.25)}" cy="${f1(-r * 0.25)}" r="${f1(r * 0.12)}"/><circle cx="${f1(-r * 0.25)}" cy="${f1(r * 0.25)}" r="${f1(r * 0.12)}"/><circle cx="${f1(r * 0.25)}" cy="${f1(r * 0.25)}" r="${f1(r * 0.12)}"/></g><path d="M${f1(-r * 0.8)} ${f1(-r * 0.3)} A${r} ${r} 0 0 1 ${f1(-r * 0.2)} ${f1(-r * 0.85)}" stroke="#fff" stroke-width="1.2" fill="none" opacity=".6"/></g>`).join('')}
    <g transform="translate(70 120)"><path d="M-14 20 L-11 -10 Q0 -18 11 -10 L14 20Z" fill="#c9cfd4"/><path d="M-14 20 Q0 26 14 20" stroke="#8a9198" stroke-width="2" fill="none"/>${[-6, 0, 6].map((y) => `<path d="M-12 ${y} Q0 ${y + 3} 12 ${y}" stroke="#8a9198" stroke-width=".8" fill="none" stroke-dasharray="1 1.6"/>`).join('')}<path d="M-8 -6 V16" stroke="#fff" stroke-width="2" opacity=".5"/></g>`,
  huscher: (k) => `<defs>${lin(`${k}hm`, 0, 0, 0, 1, [[0, '#9ab8e0', 0.25], [1, '#9ab8e0', 0]])}</defs>
    <path d="M250 0 H300 L250 200 H130Z" fill="url(#${k}hm)"/>
    ${bone('a-sway s3', 330, 0, '<path d="M330 0 V60" stroke="#e8e2d6" stroke-width=".7" opacity=".5"/><circle cx="330" cy="62" r="4" fill="#2a1a20"/>')}
    <g stroke="#c9d6e8" stroke-width="2" stroke-linecap="round" opacity=".3"><path d="M268 120 h30 M276 132 h36 M264 144 h24"/></g>`,
  kraeuterkundler: () => `${hanging(40, 0, 'herbs', 'a-sway s2')}${hanging(70, 0, 'herbs', 'a-sway s4')}${hanging(320, 0, 'garlic', 'a-sway s3')}
    <g transform="translate(300 170)"><path d="M-22 -14 H22 C22 4 12 12 0 12 C-12 12 -22 4 -22 -14Z" fill="#8a8f94"/><ellipse cx="0" cy="-14" rx="22" ry="5" fill="#5a6068"/><ellipse cx="0" cy="-14" rx="18" ry="3.4" fill="#5d8f4a"/><path d="M6 -12 L26 -40" stroke="#c4a070" stroke-width="5" stroke-linecap="round"/><path d="M-16 -8 Q-14 4 -4 8" stroke="#fff" stroke-width="1.6" fill="none" opacity=".4"/></g>
    <g fill="#7fb069">${[[50, 180], [70, 186], [90, 178]].map(([x, y]) => `<path d="M${x} ${y} c-6 -6 -2 -12 6 -10 c-2 6 -2 8 -6 10Z"/>`).join('')}</g>`,
};

export function portrait(role) {
  const k = uid('pr');
  const night = role === 'huscher';
  return svg(`<rect width="360" height="200" fill="${night ? '#120e12' : '#1e120a'}"/>
    ${plankWall(k, 0, 160, night ? { top: '#0e0a0c', bottom: '#2a2028', seed: 19, step: 40 } : { top: '#1e120a', bottom: '#4e301a', seed: 19, step: 40 })}
    ${floorBoards(k, 158, night ? { near: '#2e2228', far: '#140e12' } : { near: '#5e3c22', far: '#2e1a0c' })}
    ${lightPool(k, 180, 110, 200, night ? '#9ab8e0' : '#ffc46a', night ? 0.25 : 0.5)}
    ${(PROPS[role] || (() => ''))(k)}
    ${vignette(k)}
    ${pipAt(176, 186, 2, role)}`, 'scene portrait');
}

// ---------- Stadtkarte ----------

/** Mittelpunkte der Orte auf der Stadtkarte (viewBox 0 0 360 300). */
export const CITY_SPOTS = { schenke: { x: 80, y: 220 }, kraemerladen: { x: 190, y: 140 }, kanalisation: { x: 285, y: 70 } };

/** Haus von schräg oben: Wand mit Fachwerk, Dach mit Ziegelreihen, Schornstein. (x, y) unten Mitte. */
function house(x, y, w, h, roof = '#a8503a', wall = '#e8d8b8', o = {}) {
  const rh = w * 0.42;
  const tiles = [0.3, 0.55, 0.8].map((t) => `M${f1(x - w / 2 - 2 + t * 2)} ${f1(y - h - rh * (1 - t))} H${f1(x + w / 2 + 2 - t * 2)}`).join(' ');
  return `${shadow(x + 3, y + 1, w * 0.62, 3, 0.35)}
    ${ink(`M${x - w / 2} ${y} V${y - h} H${x + w / 2} V${y}Z`, wall, { w: 0.6, c: '#2a1a10' })}
    ${o.timber === false ? '' : `<path d="M${x - w / 2} ${f1(y - h / 2)} H${x + w / 2} M${f1(x - w / 4)} ${y - h} V${y} M${f1(x + w / 4)} ${y - h} V${y} M${x - w / 2} ${y - h} L${f1(x - w / 4)} ${f1(y - h / 2)}" stroke="#5a3a22" stroke-width=".9"/>`}
    ${o.door === false ? '' : `<path d="M${f1(x - 2.4)} ${y} V${f1(y - h * 0.5)} Q${x} ${f1(y - h * 0.6)} ${f1(x + 2.4)} ${f1(y - h * 0.5)} V${y}Z" fill="#4a2a16"/>`}
    <rect x="${f1(x + w / 4 + 1)}" y="${f1(y - h * 0.8)}" width="${f1(w / 6)}" height="${f1(h * 0.24)}" fill="${o.lit ? '#ffd27a' : '#3a4a5a'}" stroke="#2a1a10" stroke-width=".4"/>
    ${o.chimney === false ? '' : `<rect x="${f1(x + w * 0.18)}" y="${f1(y - h - rh - 2)}" width="4" height="${f1(rh * 0.7)}" fill="#7a5040" stroke="#2a1a10" stroke-width=".5"/>`}
    ${ink(`M${x - w / 2 - 3} ${y - h} L${x} ${f1(y - h - rh)} L${x + w / 2 + 3} ${y - h}Z`, roof, { w: 0.7, c: '#2a1208' })}
    <path d="${tiles}" stroke="#000" stroke-width=".6" opacity=".3"/>${gl(`M${x - w / 2 - 1} ${y - h - 0.6} L${x} ${f1(y - h - rh + 0.6)}`, 1, 0.45, '#ffe0c0')}`;
}
const smokeAt = (x, y) => `${bone('a-smoke', x, y, `<circle cx="${x}" cy="${y}" r="3" fill="#e8e0d8" opacity=".6"/>`)}${bone('a-smoke k2', x, y, `<circle cx="${x}" cy="${y}" r="3" fill="#e8e0d8" opacity=".6"/>`)}`;
const tree = (x, y, s = 1, c = '#4a7a3a') => `${shadow(x + 3, y, 8 * s, 2.4, 0.35)}<path d="M${x} ${y} v${-6 * s}" stroke="#4a2e18" stroke-width="${f1(2 * s)}"/>${ink(`M${x} ${f1(y - 6 * s)} c${f1(-9 * s)} 0 ${f1(-10 * s)} ${f1(-12 * s)} ${f1(-4 * s)} ${f1(-15 * s)} c${f1(1 * s)} ${f1(-6 * s)} ${f1(9 * s)} ${f1(-6 * s)} ${f1(10 * s)} 0 c${f1(6 * s)} ${f1(3 * s)} ${f1(4 * s)} ${f1(15 * s)} ${f1(-6 * s)} ${f1(15 * s)}Z`, c, { w: 0.6, c: '#14240a' })}${gl(`M${f1(x - 5 * s)} ${f1(y - 15 * s)} q${f1(3 * s)} ${f1(-5 * s)} ${f1(7 * s)} ${f1(-4 * s)}`, f1(1.2 * s), 0.35, '#d8f0a0')}`;
const pennant = (x, y, c, cls = 'a-pennant') => `<path d="M${x} ${y} v-12" stroke="#3a2a1a" stroke-width=".9"/>${bone(cls, x, y - 12, `<path d="M${x} ${y - 12} l9 2.4 l-9 2.4Z" fill="${c}" stroke="#2a1208" stroke-width=".4"/>`)}`;
const tent = (x, y, w, c1, c2) => `${shadow(x + 2, y, w * 0.6, 3, 0.35)}${ink(`M${x - w / 2} ${y} L${x} ${y - w * 0.9} L${x + w / 2} ${y}Z`, c1, { w: 0.6, c: '#2a1208' })}<path d="M${x} ${y - w * 0.9} L${f1(x - w / 6)} ${y} M${x} ${y - w * 0.9} L${f1(x + w / 6)} ${y}" stroke="${c2}" stroke-width="${f1(w / 7)}"/><path d="M${f1(x - 2)} ${y} L${x} ${f1(y - w * 0.3)} L${f1(x + 2)} ${y}Z" fill="#2a1208"/>${pennant(x, y - w * 0.9, c2)}`;

/** Kleine Stadt von schräg oben mit Schenke, Krämerladen und Gully. Am Rand spätere Orte. */
export function cityMap() {
  const k = uid('cm');
  const r = rnd(77);
  const path = 'M80 220 C110 206 140 186 160 168 S180 150 190 140 C214 118 240 98 285 70';
  let houses = '';
  for (const [x, y, w, h, roof] of [[150, 252, 26, 16, '#8a4a3a'], [196, 262, 30, 18, '#6a5a6a'], [244, 244, 24, 16, '#a8603a'], [292, 258, 28, 18, '#8a4a3a'], [330, 220, 22, 14, '#6a5a6a'], [118, 166, 22, 14, '#a8603a'], [244, 178, 26, 16, '#6a5a6a'], [276, 140, 24, 15, '#8a4a3a'], [120, 108, 22, 14, '#6a5a6a'], [236, 104, 20, 13, '#a8603a'], [40, 150, 24, 15, '#8a4a3a'], [330, 116, 20, 13, '#a8603a']]) houses += house(x, y, w, h, roof, ['#e8d8b8', '#d8c8a8', '#f0e0c8'][Math.floor(r() * 3)], { lit: r() > 0.5 });
  return `<svg class="citymap-art" viewBox="0 0 360 300" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
    <defs>${lin(`${k}g`, 0, 0, 0, 1, [[0, '#5a7a4a'], [1, '#3e5a34']])}${lin(`${k}sky`, 0, 0, 0, 1, [[0, '#8ab0c8'], [1, '#c8d8c0']])}${lin(`${k}rv`, 0, 0, 1, 0, [[0, '#3a6a8a'], [1, '#5a8aa8']])}</defs>
    <rect width="360" height="300" fill="url(#${k}g)"/>${tex(k, 'stone', 0, 0, 360, 300, 0.3)}
    <path d="M0 0 H360 V26 C300 34 240 22 180 30 C120 38 60 24 0 32Z" fill="url(#${k}sky)"/>
    ${bone('a-cloud', 60, 12, '<path d="M40 16 q4 -8 14 -6 q6 -8 16 -2 q10 -2 10 6 q-20 4 -40 2Z" fill="#fff" opacity=".75"/>')}${bone('a-cloud c2', 200, 10, '<path d="M190 14 q5 -7 14 -5 q8 -7 18 0 q8 0 8 6 q-20 3 -40 -1Z" fill="#fff" opacity=".7"/>')}
    <path d="M300 0 C306 30 330 50 360 56 V0Z" fill="#7a8a6a" opacity=".5"/>
    <g>${ink('M318 30 V10 H326 V4 L330 0 L334 4 V10 H342 V4 L346 0 L350 4 V30Z', '#a8a090', { w: 0.7, c: '#2a2a20' })}<path d="M322 30 V18 Q326 14 330 18 V30" fill="#3a3a30"/>${pennant(330, 0, '#c0392b')}${pennant(346, 0, '#2a6ab0', 'a-pennant n2')}</g>
    <path d="M300 64 C320 96 336 140 360 160" stroke="url(#${k}rv)" stroke-width="7" fill="none" stroke-linecap="round"/><path d="M300 64 C320 96 336 140 360 160" stroke="#c8e8f0" stroke-width="1" fill="none" stroke-dasharray="6 8" opacity=".6"/>
    <path d="M60 300 C70 260 80 240 80 220 M190 140 C200 170 200 230 210 300 M0 200 C40 210 60 214 80 220 M190 140 C140 130 80 120 0 110 M285 70 C300 60 330 50 360 50" stroke="#c8b890" stroke-width="12" fill="none" stroke-linecap="round" opacity=".8"/>
    <path d="${path}" stroke="#c8b890" stroke-width="12" fill="none" stroke-linecap="round" opacity=".8"/>
    ${tent(26, 74, 26, '#e8d8b8', '#c0392b')}${tent(56, 60, 22, '#f0e0c8', '#2a6ab0')}${tent(16, 44, 18, '#e8d8b8', '#e8b030')}
    <g>${ink('M342 210 V150 L348 140 L354 150 V210Z', '#b8a88a', { w: 0.7, c: '#2a2a20' })}${ink('M338 150 L348 128 L358 150Z', '#6a5a6a', { w: 0.6, c: '#2a1a20' })}<circle cx="348" cy="160" r="4" fill="#f4ecd8" stroke="#2a2a20" stroke-width=".6"/><path d="M348 160 v-3 M348 160 h2" stroke="#2a2a20" stroke-width=".6"/></g>
    ${tree(100, 62, 1.2)}${tree(150, 70, 1)}${tree(20, 120, 1.1, '#3e6a32')}${tree(320, 280, 1.2)}${tree(20, 280, 1.1, '#3e6a32')}${tree(230, 290, 1, '#5a8a40')}${tree(158, 204, 0.9)}${tree(300, 196, 0.9, '#3e6a32')}
    ${houses}
    ${smokeAt(157, 224)}${smokeAt(300, 226)}${smokeAt(250, 160)}
    <path d="${path}" stroke="#3a2410" stroke-width="2.4" fill="none" stroke-dasharray="5 5" stroke-linecap="round"/><path d="${path}" stroke="#f2b544" stroke-width="1.4" fill="none" stroke-dasharray="5 5" stroke-linecap="round" transform="translate(-.4 -.6)"/>
    ${house(80, 210, 50, 26, '#7a3a24', '#e8d0a8', { lit: true })}${smokeAt(89, 160)}
    <path d="M108 194 h8 v4" stroke="#3a2410" stroke-width="1.2" fill="none"/>${bone('a-pend', 116, 198, '<path d="M116 198 v2" stroke="#3a2410" stroke-width=".8"/><rect x="111" y="200" width="10" height="8" rx="1" fill="#c89a5a" stroke="#3a2410" stroke-width=".6"/><path d="M114 202 h4 v4 h-4Z M118 203 q2 0 2 2 q0 1 -2 1" fill="none" stroke="#6a3a1a" stroke-width=".7"/>')}
    ${house(190, 128, 48, 26, '#3a6a5a', '#f0e0c8', { lit: true, timber: false })}${smokeAt(198, 80)}
    <path d="M166 112 h48 l-4 8 h-40Z" fill="#c0392b" stroke="#3a1208" stroke-width=".6"/><path d="M172 112 l-2 8 M182 112 v8 M194 112 v8 M206 112 l2 8" stroke="#f0e8d8" stroke-width="3" opacity=".9"/>
    <g fill="#e8c050">${[[172, 124], [176, 122], [206, 124]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.4"/>`).join('')}</g>
    <g transform="translate(0 -14)">${ink('M264 62 H306 V84 H264Z', '#8a8a7a', { w: 0.8, c: '#1a1a14' })}<ellipse cx="285" cy="73" rx="14" ry="7" fill="#2a2e2a" stroke="#0a0c0a" stroke-width="1"/><path d="${[275, 280, 285, 290, 295].map((x) => `M${x} 67.4 V78.6`).join(' ')}" stroke="#0a0c0a" stroke-width="1.4"/>${gl('M273 69 q6 -3 14 -2.6', 0.8, 0.5)}</g>
    ${bone('a-shimmer', 298, 80, '<path d="M296 82 h8" stroke="#c8e8f0" stroke-width=".8" opacity=".6"/>')}
    ${vignette(k, 0.5).replace('width="360" height="200"', 'width="360" height="300"')}
  </svg>`;
}

// ---------- Katalog-Cover ----------

/** Holzwürfel in Schrägansicht: Vorderseite, Deckel und rechte Seite. (x, y) unten Mitte, s: Kantenlänge, a: Drehung. */
function bigDie(k, x, y, s, a = 0) {
  const h = s / 2, d = s * 0.32;
  const dot = (cx, cy, r) => `<circle cx="${f1(cx)}" cy="${f1(cy)}" r="${f1(r)}" fill="#2a170b"/><circle cx="${f1(cx - r * 0.3)}" cy="${f1(cy - r * 0.35)}" r="${f1(r * 0.3)}" fill="#fff" opacity=".3"/>`;
  const front = [[-0.27, -0.27], [0.27, -0.27], [0, 0], [-0.27, 0.27], [0.27, 0.27]].map(([u, v]) => dot(u * s, -h + v * s, s * 0.09)).join('');
  const top = [[-0.2, 0.5], [0.2, 0.5]].map(([u, v]) => `<ellipse cx="${f1(u * s + d * v)}" cy="${f1(-s - d * v * 0.9)}" rx="${f1(s * 0.07)}" ry="${f1(s * 0.035)}" fill="#2a170b"/>`).join('');
  const side = `<ellipse cx="${f1(h + d * 0.5)}" cy="${f1(-h - d * 0.45)}" rx="${f1(s * 0.035)}" ry="${f1(s * 0.08)}" fill="#2a170b"/>`;
  return `<defs>${lin(`${k}df`, 0, 0, 1, 1, [[0, '#f6d8a0'], [0.6, '#e2b070'], [1, '#b07a40']])}${lin(`${k}dt`, 0, 0, 1, 0, [[0, '#fff0c8'], [1, '#e8c088']])}${lin(`${k}ds`, 0, 0, 1, 0, [[0, '#b07a40'], [1, '#7a4a22']])}</defs>
    ${shadow(x + d * 0.5, y + 1, s * 0.75, s * 0.12, 0.6)}
    <g transform="translate(${x} ${y}) rotate(${a})">
      ${ink(`M${-h} ${-s} L${f1(-h + d)} ${f1(-s - d * 0.9)} L${f1(h + d)} ${f1(-s - d * 0.9)} L${h} ${-s}Z`, `url(#${k}dt)`, { w: 0.9, c: '#1a0e06' })}
      ${ink(`M${h} 0 L${h} ${-s} L${f1(h + d)} ${f1(-s - d * 0.9)} L${f1(h + d)} ${f1(-d * 0.9)}Z`, `url(#${k}ds)`, { w: 0.9, c: '#1a0e06' })}
      ${ink(`M${-h + 3} 0 Q${-h} 0 ${-h} -3 L${-h} ${3 - s} Q${-h} ${-s} ${-h + 3} ${-s} L${h - 3} ${-s} Q${h} ${-s} ${h} ${3 - s} L${h} -3 Q${h} 0 ${h - 3} 0Z`, `url(#${k}df)`, { w: 0.9, c: '#1a0e06' })}
      <path d="M${f1(-h + 3)} ${f1(-s * 0.18)} Q${f1(-h + s * 0.2)} ${f1(-s * 0.3)} ${f1(-h + 4)} ${f1(-s * 0.55)} M${f1(h - 4)} ${f1(-s * 0.7)} Q${f1(h - s * 0.2)} ${f1(-s * 0.55)} ${f1(h - 3)} ${f1(-s * 0.4)}" stroke="#a8743e" stroke-width=".8" fill="none" opacity=".55"/>
      ${gl(`M${f1(-h + 3)} ${f1(-s + 1.6)} H${f1(h - 4)}`, 1.4, 0.6, '#fff4d8')}
      ${front}${top}${side}
    </g>`;
}

/** Wimpelkette quer über die Gasse, die Wimpel schaukeln. */
function bunting(x0, y0, x1, y1, sag, colors) {
  const n = colors.length, pt = (t) => [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + sag * 4 * t * (1 - t)];
  let out = `<path d="M${x0} ${y0} Q${f1((x0 + x1) / 2)} ${f1((y0 + y1) / 2 + sag * 2)} ${x1} ${y1}" stroke="#2a1a10" stroke-width=".8" fill="none"/>`;
  colors.forEach((c, i) => {
    const [x, y] = pt((i + 0.5) / n).map(f1);
    out += bone(`a-pennant${i % 2 ? ' n2' : ''}`, x, y, ink(`M${f1(x - 4)} ${y} L${f1(x + 4)} ${y} L${x} ${f1(y + 9)}Z`, c, { w: 0.4, c: '#2a1208', dx: 0.3, dy: 0.4 }));
  });
  return out;
}

/** Bild für den Katalog, 16:9: Pip zieht mit dem Würfel durch die Gasse, in der Seitengasse lauert ein Wächter. Kein Text. */
export function cover() {
  const k = uid('cv');
  const path = 'M-4 196 C40 190 70 186 110 188 S190 182 230 176 C262 172 284 168 304 164';
  return `<svg class="cover-art" viewBox="0 0 360 202.5" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
    <defs>${lin(`${k}sky`, 0, 0, 0, 1, [[0, '#1e2448'], [0.45, '#7a4466'], [0.8, '#e08a52'], [1, '#f6c070']])}${rad(`${k}win`, 0.5, 0.5, 0.6, [[0, '#fff0b0'], [1, '#e89a3a']])}${lin(`${k}al`, 0, 0, 0, 1, [[0, '#0c0810'], [1, '#22161a']])}${rad(`${k}ey`, 0.5, 0.5, 0.5, [[0, '#fff9a0'], [0.6, '#d8e040'], [1, '#7a9a10']])}${rad(`${k}eg`, 0.5, 0.5, 0.5, [[0, '#e8f070', 0.45], [1, '#e8f070', 0]])}${lin(`${k}aw`, 0, 0, 0, 1, [[0, '#d8483a'], [1, '#9a2a20']])}</defs>
    <rect width="360" height="203" fill="url(#${k}sky)"/>
    ${twinkle(30, 12, 1.8, 'a-twinkle')}${twinkle(96, 6, 1.4, 'a-twinkle t2')}${twinkle(214, 10, 1.6, 'a-twinkle t3')}${twinkle(330, 6, 1.4, 'a-twinkle')}
    <circle cx="282" cy="22" r="10" fill="#fff4d0" opacity=".9"/><circle cx="286" cy="19" r="9" fill="#5a3a5a" opacity=".35"/>
    ${bone('a-cloud', 70, 34, '<path d="M50 38 q4 -8 14 -6 q6 -8 16 -2 q10 -2 10 6 q-20 4 -40 2Z" fill="#c87a8a" opacity=".5"/>')}${bone('a-cloud c2', 240, 40, '<path d="M220 44 q5 -7 14 -5 q8 -7 18 0 q8 0 8 6 q-20 3 -40 -1Z" fill="#c87a8a" opacity=".45"/>')}
    <path d="M0 70 L14 52 L30 52 L42 66 L52 44 L70 44 L80 60 V70 M100 70 L120 40 L140 70 M196 66 L206 30 V20 H214 V30 L222 66 M226 70 L250 46 L276 46 L298 70 M300 70 L320 50 L346 50 L360 64 V70Z" fill="#3e2a42"/>
    <path d="M0 70 H360 V100 H0Z" fill="#3e2a42"/>
    <g fill="#ffd27a" opacity=".85">${[[20, 62], [60, 56], [118, 58], [244, 60], [262, 60], [330, 62]].map(([x, y]) => `<rect x="${x}" y="${y}" width="4" height="5"/>`).join('')}</g>
    


    ${ink('M-4 152 V40 L58 14 L124 40 V152Z', '#e2ccaa', { w: 1, c: '#1a0e06' })}${tex(k, 'plaster', -4, 14, 128, 138, 0.28)}
    <path d="M-4 40 H124 M-4 96 H124 M20 40 V152 M60 22 V152 M100 40 V152 M-4 96 L20 40 M100 40 L124 96 M20 96 L60 40 M60 40 L100 96" stroke="#5a3a22" stroke-width="2.2" fill="none"/>
    ${ink('M-8 42 L58 10 L128 42 L124 46 L58 16 L-4 46Z', '#7a3a24', { w: 0.8, c: '#1a0806' })}
    ${ink('M28 52 H52 V84 H28Z', `url(#${k}win)`, { w: 1, c: '#140a04' })}<path d="M40 52 V84 M28 68 H52" stroke="#3a2410" stroke-width="1.6"/>
    ${ink('M68 52 H92 V84 H68Z', `url(#${k}win)`, { w: 1, c: '#140a04' })}<path d="M80 52 V84 M68 68 H92" stroke="#3a2410" stroke-width="1.6"/>
    ${ink('M30 152 V116 Q42 104 54 116 V152Z', '#4a2a16', { w: 1, c: '#140a04' })}<path d="M36 114 V152 M42 110 V152 M48 114 V152" stroke="#2a160a" stroke-width=".8"/><circle cx="50" cy="134" r="1.4" fill="#d8a848"/>
    ${lightPool(`${k}l1`, 60, 70, 60, '#ffc46a', 0.35)}
    <path d="M124 52 H146 V56" stroke="#2a1a10" stroke-width="2" fill="none"/><path d="M124 58 L136 52" stroke="#2a1a10" stroke-width="1.4"/>
    ${bone('a-pend', 140, 56, `<path d="M136 56 v4 M144 56 v4" stroke="#2a1a10" stroke-width=".8"/>${ink('M130 60 H150 V76 H130Z', '#c89a5a', { w: 0.8, c: '#2a1a0a' })}<path d="M135 63 h7 v9 h-7Z M142 65 q4 0 4 3 q0 3 -4 3" fill="#f0e0c0" stroke="#6a3a1a" stroke-width="1"/><path d="M135 63 q3.5 -3 7 0" fill="#fff" stroke="#6a3a1a" stroke-width=".8"/>`)}


    <path d="M124 152 V44 H176 V152Z" fill="url(#${k}al)"/>
    <path d="M128 152 V60 H172 V152" stroke="#3a2a30" stroke-width="1" fill="none" opacity=".6"/>
    <path d="M128 150 C126 116 134 92 150 90 C166 92 174 116 172 150Z M136 96 L131 74 L147 88Z M164 96 L169 74 L153 88Z" fill="#06040a" opacity=".92"/><path d="M134 140 C132 118 138 100 150 98" stroke="#3a3040" stroke-width="1" fill="none" opacity=".7"/>
    ${bone('a-glowpulse', 150, 104, `<ellipse cx="150" cy="104" rx="22" ry="12" fill="url(#${k}eg)" opacity="1"/>`)}
    ${bone('a-blink', 150, 104, `<path d="M138 104 Q142.5 98 147 104 Q142.5 107.6 138 104Z M153 104 Q157.5 98 162 104 Q157.5 107.6 153 104Z" fill="url(#${k}ey)"/><path d="M142.5 100.6 v6.6 M157.5 100.6 v6.6" stroke="#140804" stroke-width="1.4"/>`)}
    <path d="M140 114 q-8 -1 -14 1 M140 116 q-8 1 -13 4 M160 114 q8 -1 14 1 M160 116 q8 1 13 4" stroke="#8a7a80" stroke-width=".5" fill="none" opacity=".6"/>


    ${bricks(k, 176, 30, 362, 152, { seed: 63, h: 11, w: 24, tones: ['#8a5a44', '#7a4a3a', '#9a6a4e', '#6a4232'], mortar: '#2a1a14' })}
    ${ink('M172 26 H364 V34 H172Z', '#6a4a3a', { w: 0.8, c: '#1a0e06' })}
    ${ink('M232 86 H340 V140 H232Z', `url(#${k}win)`, { w: 1.2, c: '#140a04' })}
    <g>${[[244, 132, '#c0392b'], [262, 132, '#3a7a5a'], [282, 132, '#2a6ab0'], [302, 132, '#e8b030'], [322, 132, '#8a3a7a']].map(([x, y, c]) => `${ink(`M${x - 6} ${y} V${y - 14} Q${x - 6} ${y - 18} ${x - 3} ${y - 18} H${x + 3} Q${x + 6} ${y - 18} ${x + 6} ${y - 14} V${y}Z`, c, { w: 0.6, c: '#1a0e06' })}<rect x="${x - 4}" y="${y - 21}" width="8" height="3" fill="#a8743e" stroke="#1a0e06" stroke-width=".5"/>${gl(`M${x - 4} ${y - 14} v10`, 1.2, 0.5)}`).join('')}</g>
    <path d="M232 112 H340" stroke="#5a3a22" stroke-width="2.4"/><path d="M286 86 V140" stroke="#3a2410" stroke-width="2"/>
    <g>${[[244, 108, '#e8c050'], [256, 108, '#c0392b'], [298, 108, '#e8d8b8'], [314, 108, '#7fb069'], [328, 108, '#e8c050']].map(([x, y, c]) => `<circle cx="${x}" cy="${y - 4}" r="4" fill="${c}" stroke="#1a0e06" stroke-width=".6"/><circle cx="${x - 1}" cy="${y - 5}" r="1" fill="#1a0e06" opacity=".5"/>`).join('')}</g>
    ${lightPool(`${k}l2`, 286, 120, 70, '#ffc46a', 0.35)}
    ${ink('M226 70 H346 L352 84 H220Z', `url(#${k}aw)`, { w: 0.9, c: '#2a0806' })}
    <path d="${[232, 252, 272, 292, 312, 332].map((x) => `M${x} 70 L${x - 1} 84`).join(' ')}" stroke="#f6ead6" stroke-width="7" opacity=".9"/>
    ${bone('a-sway s2', 286, 84, `<path d="${[226, 238, 250, 262, 274, 286, 298, 310, 322, 334, 346].map((x) => `M${x - 6} 84 Q${x} 92 ${x + 6} 84`).join(' ')}" fill="#c0392b" stroke="#2a0806" stroke-width=".6"/>`)}
    ${ink('M188 92 H220 V152 H188Z', '#3a6a5a', { w: 1, c: '#0a1a14' })}<path d="M192 96 H216 V120 H192Z" fill="#ffd27a" opacity=".8"/><path d="M204 96 V120" stroke="#2a4a3a" stroke-width="1.4"/><circle cx="214" cy="132" r="1.4" fill="#d8a848"/>


    <path d="M178 152 V48" stroke="#1a1410" stroke-width="3"/><path d="M178 152 V48" stroke="#4a4038" stroke-width="1.4"/>
    ${lightPool(`${k}l3`, 178, 48, 46, '#ffd88a', 0.45, 'a-glow')}
    ${ink('M171 38 L185 38 L183 54 L173 54Z', '#ffe8a0', { w: 0.9, c: '#1a1410' })}<path d="M169 38 L178 30 L187 38Z" fill="#2a2420" stroke="#1a1410" stroke-width=".8"/><path d="M178 38 V54" stroke="#1a1410" stroke-width=".8"/>
    ${bunting(-4, 20, 176, 30, 10, ['#c0392b', '#e8b030', '#2a6ab0', '#7fb069', '#c0392b', '#e8b030', '#2a6ab0', '#e8d8b8'])}
    ${bunting(178, 30, 364, 22, 8, ['#e8b030', '#c0392b', '#7fb069', '#2a6ab0', '#e8b030', '#c0392b', '#7fb069'])}


    <rect y="190" width="360" height="13" fill="#1e1c1a"/>${cobbles(k, 150)}
    <path d="M-2 151 H362" stroke="#8a8078" stroke-width="2.4"/><path d="M-2 150 H362" stroke="#d8d0c0" stroke-width=".6" opacity=".4"/>
    <g>${ink('M286 160 H322 Q328 164 322 168 H286 Q280 164 286 160Z', '#6a6a60', { w: 0.8, c: '#141410' })}<ellipse cx="304" cy="164" rx="14" ry="2.6" fill="#141614"/><path d="${[294, 299, 304, 309, 314].map((x) => `M${x} 161.8 V166.2`).join(' ')}" stroke="#6a6a60" stroke-width="1.4"/></g>
    ${bone('a-shimmer', 304, 164, '<path d="M298 164 h10" stroke="#c8e8f0" stroke-width=".7" opacity=".5"/>')}
    <path d="${path}" stroke="#3a2410" stroke-width="2.6" fill="none" stroke-dasharray="5 5" stroke-linecap="round"/><path d="${path}" stroke="#f2b544" stroke-width="1.5" fill="none" stroke-dasharray="5 5" stroke-linecap="round" transform="translate(-.4 -.6)"/>
    ${lightPool(`${k}l4`, 120, 184, 80, '#ffc46a', 0.3)}
    ${pipAt(88, 192, 1.6, 'nadelfechter', { flip: true })}
    <path d="M168 174 q-10 -2 -18 2 M170 180 q-12 0 -20 4 M166 168 q-8 -3 -14 -1" stroke="#f6ead6" stroke-width="1" fill="none" opacity=".55" stroke-linecap="round"/>
    ${bigDie(k, 190, 190, 30, 12)}
    ${bone('a-smoke', 176, 188, '<circle cx="176" cy="188" r="3" fill="#d8ccb8" opacity=".5"/>')}
    ${motes(8, 40, 60, 280, 110, 33, '#ffd8b0')}
    ${vignette(k, 0.55).replace('height="200"', 'height="203"')}
    ${foreground(k, '<path d="M-8 206 C0 186 26 184 46 194 L52 206Z" fill="#120c08"/><path d="M318 206 C326 186 350 180 370 186 V206Z" fill="#120c08"/><path d="M20 196 q2 -8 4 -10 M26 196 q0 -6 3 -9 M330 194 q1 -6 4 -8" stroke="#2a3a1a" stroke-width="1.6" fill="none" stroke-linecap="round"/>')}
  </svg>`;
}
