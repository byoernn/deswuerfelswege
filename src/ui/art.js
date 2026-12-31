// Grafik von Des Würfels Wege: Pip, Gegner, Lager, Würfel und Symbole.
// Stil: Bilderbuch bei Kerzenlicht. Inline-SVG ohne Text und ohne style-Attribute (CSP).
// Figuren sind Skelette aus verschachtelten Gruppen (Bones). Jedes Gelenk dreht um den
// Ursprung seiner Gruppe. Die Animationen stehen in public/styles.css, Block „Animationen der Grafik“.

const svg = (viewBox, body, cls = '') => `<svg class="${cls}" viewBox="${viewBox}" aria-hidden="true" focusable="false">${body}</svg>`;

// ---------- Hilfsfunktionen für alle Grafiken ----------

let seq = 0;
/** Eindeutiger Präfix für IDs von Verläufen, pro Grafik und Instanz. */
export const uid = (p) => `${p}_${(++seq).toString(36)}_`;

/** Gelenk: Gruppe mit Drehpunkt (x, y). Der Inhalt bleibt in den Koordinaten der Eltern. */
export const bone = (cls, x, y, body) => `<g transform="translate(${x} ${y})"><g class="bn ${cls}"><g transform="translate(${-x} ${-y})">${body}</g></g></g>`;

const stops = (s) => s.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a == null ? '' : ` stop-opacity="${a}"`}/>`).join('');
export const lin = (id, x1, y1, x2, y2, s) => `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops(s)}</linearGradient>`;
export const rad = (id, cx, cy, r, s, more = '') => `<radialGradient id="${id}" cx="${cx}" cy="${cy}" r="${r}"${more}>${stops(s)}</radialGradient>`;

/** Fester Zufall, damit jede Grafik bei jedem Aufruf gleich aussieht. */
export const rnd = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const f1 = (n) => Math.round(n * 10) / 10;

/** Weicher Schatten am Boden. */
export const shadow = (cx, cy, rx, ry, o = 0.45) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#000" opacity="${f1(o * 0.4)}"/><ellipse cx="${cx}" cy="${cy}" rx="${f1(rx * 0.75)}" ry="${f1(ry * 0.7)}" fill="#000" opacity="${f1(o * 0.45)}"/><ellipse cx="${cx}" cy="${cy}" rx="${f1(rx * 0.45)}" ry="${f1(ry * 0.45)}" fill="#000" opacity="${f1(o * 0.5)}"/>`;

/** Kleiner Glanzstern, funkelt. */
export const twinkle = (x, y, r = 4, cls = 'a-twinkle', color = '#fff6d8') => bone(cls, x, y, `<path d="M${x} ${y - r} Q${f1(x + r * 0.18)} ${f1(y - r * 0.18)} ${x + r} ${y} Q${f1(x + r * 0.18)} ${f1(y + r * 0.18)} ${x} ${y + r} Q${f1(x - r * 0.18)} ${f1(y + r * 0.18)} ${x - r} ${y} Q${f1(x - r * 0.18)} ${f1(y - r * 0.18)} ${x} ${y - r}Z" fill="${color}"/>`);

// ---------- Stil-Baukasten ----------
// Cartoon im Bilderbuch-Stil: Tinte mit wechselnder Strichstärke, Fell aus Strähnen,
// Texturen über Filter (nur auf ruhigen Flächen), Umgebungsschatten und Lichtkanten.

/** Farbe zwischen a und b mischen, t von 0 bis 1. */
export function mix(a, b, t) {
  const p = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const [x, y] = [p(a), p(b)];
  return `#${x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')}`;
}

// Texturen: [Frequenz, Oktaven, Stärke dunkel, Stärke hell]. Rauschen als ruhige Überlagerung,
// nie auf animierten Gruppen. Ein Filter pro Art und Szene, mehrfach verwendbar.
const TEX = {
  woodv: ['.35 .012', 3, 0.42, 0.14],
  woodh: ['.012 .3', 3, 0.5, 0.18],
  stone: ['.11', 4, 0.5, 0.22],
  plaster: ['.03', 4, 0.4, 0.2],
  cloth: ['.8', 2, 0.35, 0.15],
};
let LITE = false;
/** Leichte Fassung ohne Texturfilter (Kampf-Hintergrund). */
export const setLite = (b) => { LITE = b; };
export const isLite = () => LITE;
/** Untere Kante des Bodens. Szenen enden bei 200, die Arena zieht ihren Boden weiter nach vorn. */
let DEPTH = 200;
export const setDepth = (y) => { DEPTH = y; };
export const depth = () => DEPTH;

/** Filter für Texturen einer Szene. kinds: Liste aus TEX. */
export function texDefs(k, kinds, seed = 3) {
  if (LITE) return '';
  return `<defs>${kinds.map((kind) => {
    const [freq, oct, gd, gl] = TEX[kind];
    return `<filter id="${k}x${kind}" x="0" y="0" width="100%" height="100%" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="${freq}" numOctaves="${oct}" seed="${seed}" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 .05 0 0 0 0 .03 0 0 0 0 .01 ${f1(gd * 6)} 0 0 0 ${f1(-gd * 3)}" result="d"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 1 0 0 0 0 .92 0 0 0 0 .78 ${f1(-gl * 6)} 0 0 0 ${f1(gl * 2.4)}" result="l"/><feMerge><feMergeNode in="d"/><feMergeNode in="l"/></feMerge></filter>`;
  }).join('')}</defs>`;
}

const texSeen = new Set();
/** Textur-Rechteck über einer Fläche. Legt den Filter beim ersten Gebrauch pro Szene an. clip: optionale clipPath-ID. */
export function tex(k, kind, x, y, w, h, o = 1, clip = '') {
  if (LITE) return '';
  const id = `${k}x${kind}`, first = !texSeen.has(id);
  if (first) { texSeen.add(id); if (texSeen.size > 400) texSeen.clear(); }
  return `${first ? texDefs(k, [kind]) : ''}<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#000" filter="url(#${id})" opacity="${o}"${clip ? ` clip-path="url(#${clip})"` : ''}/>`;
}

/** Fläche mit Tinte: dunkle Kopie leicht versetzt, dadurch unten rechts kräftiger, oben links fein. */
export const ink = (d, fill, { w = 0.7, dx = 0.7, dy = 0.9, c = '#1c0f08', more = '' } = {}) => `<path d="${d}" fill="${c}" transform="translate(${dx} ${dy})"/><path d="${d}" fill="${fill}" stroke="${c}" stroke-width="${w}" stroke-linejoin="round"${more}/>`;

/** Strich wie von Hand: zwei Lagen, die dickere versetzt und halb transparent. */
export const pen = (d, c = '#1c0f08', w = 1) => `<path d="${d}" stroke="${c}" stroke-width="${f1(w * 1.6)}" fill="none" stroke-linecap="round" opacity=".35" transform="translate(.3 .4)"/><path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round"/>`;

const cub = (p, t) => { const u = 1 - t; return [u * u * u * p[0] + 3 * u * u * t * p[2] + 3 * u * t * t * p[4] + t * t * t * p[6], u * u * u * p[1] + 3 * u * u * t * p[3] + 3 * u * t * t * p[5] + t * t * t * p[7]]; };
const cubD = (p, t) => { const u = 1 - t; return [3 * u * u * (p[2] - p[0]) + 6 * u * t * (p[4] - p[2]) + 3 * t * t * (p[6] - p[4]), 3 * u * u * (p[3] - p[1]) + 6 * u * t * (p[5] - p[3]) + 3 * t * t * (p[7] - p[5])]; };

/**
 * Fell an einer Kante: viele kurze, leicht gebogene Strähnen in mehreren Tönen.
 * segs: Bézier-Kurven [x0, y0, c1x, c1y, c2x, c2y, x1, y1]. side: 1 oder -1 (Seite der Strähnen).
 */
export function hair(segs, { n = 24, len = 3, tones = ['#5a5048', '#9a8e82', '#d8ccbd'], side = 1, seed = 7, w = 0.7, lean = 1.5, inset = 0.55, o = 1 } = {}) {
  const r = rnd(seed);
  const d = tones.map(() => '');
  for (let i = 0; i < n; i++) {
    const p = segs[Math.floor(r() * segs.length)], t = r();
    const [x, y] = cub(p, t);
    let [ux, uy] = cubD(p, t);
    const m = Math.hypot(ux, uy) || 1; ux /= m; uy /= m;
    const nx = -uy * side, ny = ux * side, L = len * (0.6 + r() * 0.7), le = lean * (0.4 + r());
    let dx = nx + ux * le, dy = ny + uy * le;
    const q = Math.hypot(dx, dy); dx /= q; dy /= q;
    const sx = x - nx * L * inset, sy = y - ny * L * inset, ex = sx + dx * L, ey = sy + dy * L, bend = (r() - 0.3) * L * 0.35;
    d[Math.floor(r() * tones.length)] += `M${f1(sx)} ${f1(sy)}Q${f1((sx + ex) / 2 - dy * bend)} ${f1((sy + ey) / 2 + dx * bend)} ${f1(ex)} ${f1(ey)}`;
  }
  return `<g fill="none" stroke-linecap="round" stroke-width="${w}"${o < 1 ? ` opacity="${o}"` : ''}>${d.map((s, j) => (s ? `<path d="${s}" stroke="${tones[j]}"/>` : '')).join('')}</g>`;
}

/**
 * Fellbüschel als Teil der Silhouette: gefüllte, gebogene Zacken mit Kontur.
 * Vor (also unter) der Körperfläche zeichnen, dann verdeckt der Körper die Ansätze.
 */
export function tufts(segs, { n = 10, len = 3, fill = '#888', c = '#1c0f08', side = 1, seed = 5, lean = 0.9, w = 0.6, t0 = 0.05, t1 = 0.95 } = {}) {
  const r = rnd(seed);
  let d = '';
  for (let i = 0; i < n; i++) {
    const p = segs[i % segs.length], t = t0 + ((Math.floor(i / segs.length) + 0.5 + (r() - 0.5) * 0.6) / Math.ceil(n / segs.length)) * (t1 - t0);
    const [x, y] = cub(p, t);
    let [ux, uy] = cubD(p, t);
    const m = Math.hypot(ux, uy) || 1; ux /= m; uy /= m;
    const nx = -uy * side, ny = ux * side, L = len * (0.5 + r() * 0.8), b = L * (0.8 + r() * 0.5);
    const tx2 = x + nx * L + ux * L * lean, ty2 = y + ny * L + uy * L * lean;
    d += `M${f1(x - ux * b - nx)} ${f1(y - uy * b - ny)}Q${f1(x + nx * L * 0.7)} ${f1(y + ny * L * 0.7)} ${f1(tx2)} ${f1(ty2)}Q${f1(x + ux * b * 0.4 + nx * L * 0.3)} ${f1(y + uy * b * 0.4 + ny * L * 0.3)} ${f1(x + ux * b - nx)} ${f1(y + uy * b - ny)}Z`;
  }
  return `<path d="${d}" fill="${fill}" stroke="${c}" stroke-width="${w}" stroke-linejoin="round"/>`;
}

/** Fellstruktur innerhalb einer Ellipse: kurze Strähnen in Wuchsrichtung (Grad, 90 = nach unten). */
export function furFill(cx, cy, rx, ry, { n = 30, len = 2.4, angle = 100, spread = 25, tones = ['#5a5048', '#d8ccbd'], seed = 3, w = 0.55, o = 0.5 } = {}) {
  const r = rnd(seed);
  const d = tones.map(() => '');
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2, q = Math.sqrt(r());
    const x = cx + Math.cos(a) * rx * q, y = cy + Math.sin(a) * ry * q;
    const an = ((angle + (r() - 0.5) * 2 * spread) * Math.PI) / 180, L = len * (0.6 + r() * 0.8);
    const ex = x + Math.cos(an) * L, ey = y + Math.sin(an) * L, b = (r() - 0.5) * L * 0.5;
    d[Math.floor(r() * tones.length)] += `M${f1(x)} ${f1(y)}Q${f1((x + ex) / 2 - Math.sin(an) * b)} ${f1((y + ey) / 2 + Math.cos(an) * b)} ${f1(ex)} ${f1(ey)}`;
  }
  return `<g fill="none" stroke-linecap="round" stroke-width="${w}" opacity="${o}">${d.map((s, j) => (s ? `<path d="${s}" stroke="${tones[j]}"/>` : '')).join('')}</g>`;
}

/** Nasses Cartoon-Auge: dunkle Iris mit hellem Ring unten, großer und kleiner Glanzpunkt, Lidschatten. */
export const eye = (x, y, rx, ry, cls = 'a-blink', iris = '#140b07', ring = '#6a4632') => bone(cls, x, y, `<ellipse cx="${x}" cy="${y}" rx="${f1(rx + 0.45)}" ry="${f1(ry + 0.45)}" fill="#080402"/><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${iris}"/><path d="M${f1(x - rx * 0.8)} ${f1(y + ry * 0.25)} Q${x} ${f1(y + ry * 1.05)} ${f1(x + rx * 0.8)} ${f1(y + ry * 0.25)} Q${x} ${f1(y + ry * 0.7)} ${f1(x - rx * 0.8)} ${f1(y + ry * 0.25)}Z" fill="${ring}" opacity=".8"/><ellipse cx="${f1(x - rx * 0.3)}" cy="${f1(y - ry * 0.38)}" rx="${f1(rx * 0.42)}" ry="${f1(ry * 0.36)}" fill="#fff"/><circle cx="${f1(x + rx * 0.4)}" cy="${f1(y + ry * 0.38)}" r="${f1(Math.max(rx, ry) * 0.14)}" fill="#fff" opacity=".85"/><path d="M${f1(x - rx * 1.05)} ${f1(y - ry * 0.35)} Q${x} ${f1(y - ry * 1.45)} ${f1(x + rx * 1.05)} ${f1(y - ry * 0.35)}" stroke="#000" stroke-width="${f1(Math.max(0.4, rx * 0.22))}" fill="none" opacity=".35"/>`);

/** Ohr mit durchscheinender Innenseite und Äderung. (cx, cy) Mitte, r Radius. */
export function ear(k, cx, cy, r, { furC = `url(#${k}h)`, rot = 0 } = {}) {
  const v = (a, l) => `M${cx} ${f1(cy + r * 0.45)} q${f1(Math.cos(a) * r * l * 0.4)} ${f1(Math.sin(a) * r * l * 0.6)} ${f1(Math.cos(a) * r * l)} ${f1(Math.sin(a) * r * l)}`;
  return `<g transform="rotate(${rot} ${cx} ${cy})">${ink(`M${cx - r} ${cy} A${r} ${r * 1.02} 0 1 1 ${f1(cx + r * 0.2)} ${f1(cy + r * 0.98)} Q${f1(cx - r * 0.7)} ${f1(cy + r * 0.8)} ${cx - r} ${cy}Z`, furC, { w: 0.55, dx: 0.4, dy: 0.6 })}
    <ellipse cx="${f1(cx + r * 0.06)}" cy="${f1(cy + r * 0.04)}" rx="${f1(r * 0.72)}" ry="${f1(r * 0.74)}" fill="url(#${k}ei)"/>
    <path d="${v(-1.9, 0.55)} ${v(-1.3, 0.6)} ${v(-0.7, 0.5)}" stroke="#c86a70" stroke-width="${f1(r * 0.035)}" fill="none" opacity=".22" stroke-linecap="round"/>
    <path d="M${f1(cx - r * 0.95)} ${f1(cy - r * 0.2)} A${r} ${r} 0 0 1 ${f1(cx + r * 0.1)} ${f1(cy - r * 0.98)}" stroke="#fff0d8" stroke-width="${f1(r * 0.11)}" fill="none" opacity=".55" stroke-linecap="round"/></g>`;
}

/** Pfote mit vier Fingern und Krallen. (x, y) Handballen, a Richtung in Grad (0 = nach links). */
export function paw(x, y, a = 0, s = 1, skin = '#e3a596', claw = '#fff4ea') {
  const f = [[-2.6, -1.6, 1.1], [-3.1, -0.3, 1.15], [-2.9, 1.1, 1.05], [-2.1, 2.2, 0.9]];
  return `<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})">
    ${ink('M-1.6 -1.6 C-2.4 -0.6 -2.4 1.4 -1.4 2 C0 2.6 1.4 1.4 1.4 0 C1.4 -1.6 -0.4 -2.4 -1.6 -1.6Z', skin, { w: 0.35, dx: 0.25, dy: 0.35, c: '#6e3a30' })}
    ${f.map(([fx, fy, r]) => `<ellipse cx="${fx}" cy="${fy}" rx="${f1(r * 0.85)}" ry="${f1(r * 0.6)}" fill="${skin}" stroke="#6e3a30" stroke-width=".25"/><path d="M${f1(fx - r * 0.7)} ${fy} l${f1(-r * 0.7)} ${f1(r * 0.15)}" stroke="${claw}" stroke-width=".35" stroke-linecap="round"/>`).join('')}
    <ellipse cx="-.2" cy="0" rx=".8" ry="1" fill="#f6c4b6" opacity=".6"/></g>`;
}

/** Kerze mit Halter, flackernder Flamme und Lichthof. (x, y) ist der Fuß. */
export function candle(...a) { return inkify(candle0(...a), 0.6, '#2a170b', true); }
function candle0(x, y, s = 1, { halo = 60, stub = false } = {}) {
  const k = uid('cd');
  const h = stub ? 14 : 30;
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <defs>${lin(`${k}w`, 0, 0, 1, 0, [[0, '#fff4dc'], [0.55, '#f0dcb2'], [1, '#b8946a']])}${rad(`${k}g`, 0.5, 0.5, 0.5, [[0, '#ffd98a', 0.55], [0.35, '#ffb04a', 0.18], [1, '#ff9a3a', 0]])}${rad(`${k}f`, 0.5, 0.75, 0.6, [[0, '#fffbe8'], [0.35, '#ffe27a'], [0.8, '#ff9a2e'], [1, '#e0601e']])}</defs>
    ${bone('a-glow', 0, -h - 8, `<circle cx="0" cy="${-h - 8}" r="${halo}" fill="url(#${k}g)" opacity="1"/>`)}
    <ellipse cx="0" cy="1" rx="13" ry="3.2" fill="#3a2410"/>
    <path d="M-13 0 C-13 3 13 3 13 0 L11 -2 C11 0 -11 0 -11 -2Z" fill="#b8863a"/><path d="M-11 -2 C-11 0 11 0 11 -2" stroke="#f2cf7a" stroke-width=".8" fill="none" opacity=".7"/>
    <path d="M11 -1 C18 -2 19 -8 14 -9" stroke="#b8863a" stroke-width="2" fill="none"/>
    <path d="M-6 -2 V${-h} C-6 ${-h - 2} 6 ${-h - 2} 6 ${-h} V-2 C6 0 -6 0 -6 -2Z" fill="url(#${k}w)"/>
    <path d="M-6 ${-h + 1} C-7 ${-h + 6} -4 ${-h + 8} -5 ${-h + 13} C-4 ${-h + 15} -2 ${-h + 13} -3 ${-h + 8} M3 ${-h + 1} C4 ${-h + 5} 6 ${-h + 6} 5 ${-h + 9}" stroke="#fff8e6" stroke-width="2" fill="none" stroke-linecap="round" opacity=".8"/>
    <path d="M0 ${-h - 1} V${-h - 5}" stroke="#2a170b" stroke-width="1.2"/>
    ${bone('a-flame', 0, -h - 3, `<path d="M0 ${-h - 20} C5 ${-h - 12} 5 ${-h - 6} 0 ${-h - 2} C-5 ${-h - 6} -5 ${-h - 12} 0 ${-h - 20}Z" fill="url(#${k}f)"/><ellipse cx="0" cy="${-h - 5}" rx="1.6" ry="2.4" fill="#8ab4ff" opacity=".55"/>`)}
  </g>`;
}

/** Stehendes Fass. (x, y) ist die Mitte unten. */
export function barrel(x, y, w, h, o = {}) {
  return inkify(barrel0(x, y, w, h, o), f1(Math.min(1.2, 0.4 + w * 0.01)));
}
function barrel0(x, y, w, h, { dark = 0 } = {}) {
  const k = uid('br');
  const r = w / 2, t = y - h, b = w * 0.06, ry = w * 0.12;
  const staves = [-0.62, -0.3, 0, 0.3, 0.62].map((q) => `M${f1(x + q * r)} ${f1(t + ry)} Q${f1(x + q * r * 1.14)} ${f1(y - h / 2)} ${f1(x + q * r)} ${y}`).join(' ');
  const hoop = (yy) => `<path d="M${f1(x - r - b * 0.6)} ${f1(yy)} Q${x} ${f1(yy + ry * 1.2)} ${f1(x + r + b * 0.6)} ${f1(yy)}" stroke="#2c2622" stroke-width="${f1(w * 0.07)}" fill="none"/><path d="M${f1(x - r - b * 0.4)} ${f1(yy - w * 0.02)} Q${x} ${f1(yy + ry * 1.2 - w * 0.02)} ${f1(x + r * 0.4)} ${f1(yy + ry * 0.5)}" stroke="#8c8278" stroke-width="${f1(w * 0.015)}" fill="none" opacity=".8"/>`;
  return `<g>
    <defs>${lin(`${k}b`, 0, 0, 1, 0, [[0, '#3a2210'], [0.28, '#a8703c'], [0.45, '#b97f46'], [0.8, '#6e4321'], [1, '#2e1a0c']])}${lin(`${k}t`, 0, 0, 0, 1, [[0, '#8a5a2e'], [1, '#5a391c']])}</defs>
    <path d="M${f1(x - r)} ${f1(t + ry)} C${f1(x - r - b)} ${f1(t + h * 0.4)} ${f1(x - r - b)} ${f1(y - h * 0.3)} ${f1(x - r)} ${y} Q${x} ${f1(y + ry)} ${f1(x + r)} ${y} C${f1(x + r + b)} ${f1(y - h * 0.3)} ${f1(x + r + b)} ${f1(t + h * 0.4)} ${f1(x + r)} ${f1(t + ry)}Z" fill="url(#${k}b)"/>
    <path d="${staves}" stroke="#2a170b" stroke-width="${f1(w * 0.012 + 0.4)}" fill="none" opacity=".55"/>
    ${hoop(t + h * 0.24)}${hoop(y - h * 0.22)}
    <ellipse cx="${x}" cy="${f1(t + ry)}" rx="${r}" ry="${f1(ry)}" fill="url(#${k}t)" stroke="#2c2622" stroke-width="${f1(w * 0.05)}"/>
    <path d="M${f1(x - r * 0.6)} ${f1(t + ry * 0.4)} L${f1(x - r * 0.6)} ${f1(t + ry * 1.6)} M${f1(x + r * 0.1)} ${f1(t + ry * 0.05)} V${f1(t + ry * 1.95)}" stroke="#3a2412" stroke-width=".8" opacity=".6"/>
    <path d="M${f1(x - r * 0.72)} ${f1(t + h * 0.35)} Q${f1(x - r * 0.8)} ${f1(y - h * 0.45)} ${f1(x - r * 0.7)} ${f1(y - h * 0.3)}" stroke="#ffd9a0" stroke-width="${f1(w * 0.025)}" fill="none" opacity=".35" stroke-linecap="round"/>
    ${dark ? `<path d="M${f1(x - r)} ${f1(t + ry)} C${f1(x - r - b)} ${f1(t + h * 0.4)} ${f1(x - r - b)} ${f1(y - h * 0.3)} ${f1(x - r)} ${y} Q${x} ${f1(y + ry)} ${f1(x + r)} ${y} C${f1(x + r + b)} ${f1(y - h * 0.3)} ${f1(x + r + b)} ${f1(t + h * 0.4)} ${f1(x + r)} ${f1(t + ry)}Z" fill="#140a05" opacity="${dark}"/>` : ''}
  </g>`;
}

/** Sack aus Leinen mit Falten und Bindfaden. (x, y) ist die Mitte unten. */
export function sack(x, y, w, h, o = {}) {
  return inkify(sack0(x, y, w, h, o), f1(Math.min(1.2, 0.4 + w * 0.01)));
}
function sack0(x, y, w, h, { tone = 0 } = {}) {
  const k = uid('sk');
  const r = w / 2, t = y - h;
  const c = tone ? ['#e8d4a8', '#b8996a', '#6e5636'] : ['#dcc79a', '#a88a5c', '#5e4a2e'];
  return `<g>
    <defs>${rad(`${k}s`, 0.35, 0.35, 0.8, [[0, c[0]], [0.55, c[1]], [1, c[2]]])}</defs>
    <path d="M${f1(x - r)} ${y} C${f1(x - r * 1.15)} ${f1(y - h * 0.5)} ${f1(x - r * 0.7)} ${f1(t + h * 0.22)} ${f1(x - r * 0.25)} ${f1(t + h * 0.12)} L${f1(x - r * 0.3)} ${f1(t - h * 0.02)} Q${x} ${f1(t + h * 0.05)} ${f1(x + r * 0.32)} ${f1(t - h * 0.04)} L${f1(x + r * 0.25)} ${f1(t + h * 0.12)} C${f1(x + r * 0.75)} ${f1(t + h * 0.22)} ${f1(x + r * 1.18)} ${f1(y - h * 0.5)} ${f1(x + r)} ${y} Q${x} ${f1(y + h * 0.06)} ${f1(x - r)} ${y}Z" fill="url(#${k}s)"/>
    <path d="M${f1(x - r * 0.3)} ${f1(t + h * 0.12)} Q${x} ${f1(t + h * 0.2)} ${f1(x + r * 0.28)} ${f1(t + h * 0.12)}" stroke="#7a2e1e" stroke-width="${f1(w * 0.04)}" fill="none"/>
    <g stroke="${c[2]}" fill="none" stroke-linecap="round" opacity=".55" stroke-width="${f1(w * 0.02 + 0.3)}">
      <path d="M${f1(x - r * 0.15)} ${f1(t + h * 0.22)} Q${f1(x - r * 0.45)} ${f1(t + h * 0.5)} ${f1(x - r * 0.6)} ${f1(y - h * 0.1)}"/>
      <path d="M${f1(x + r * 0.2)} ${f1(t + h * 0.25)} Q${f1(x + r * 0.3)} ${f1(t + h * 0.45)} ${f1(x + r * 0.1)} ${f1(t + h * 0.62)}"/>
      <path d="M${f1(x + r * 0.55)} ${f1(t + h * 0.45)} Q${f1(x + r * 0.7)} ${f1(y - h * 0.3)} ${f1(x + r * 0.5)} ${f1(y - h * 0.05)}"/>
    </g>
    <path d="M${f1(x - r * 0.85)} ${f1(y - h * 0.55)} Q${f1(x - r * 0.75)} ${f1(t + h * 0.3)} ${f1(x - r * 0.35)} ${f1(t + h * 0.2)}" stroke="#fff2cc" stroke-width="${f1(w * 0.03)}" fill="none" opacity=".45" stroke-linecap="round"/>
    <g fill="${c[2]}" opacity=".5">${[0.2, -0.35, 0.5].map((q, i) => `<circle cx="${f1(x + q * r)}" cy="${f1(y - h * (0.3 + i * 0.12))}" r="${f1(w * 0.012 + 0.2)}"/>`).join('')}</g>
  </g>`;
}

/** Schwebende Staubkörner im Lichtkegel. */
export function motes(n, x, y, w, h, seed = 7, color = '#ffe8b0') {
  const r = rnd(seed);
  let out = '';
  for (let i = 0; i < n; i++) {
    const px = f1(x + r() * w), py = f1(y + r() * h);
    out += bone(`a-mote m${i % 5}`, px, py, `<circle cx="${px}" cy="${py}" r="${f1(0.6 + r() * 0.9)}" fill="${color}"/>`);
  }
  return `<g opacity=".8">${out}</g>`;
}

// ---------- Pip ----------

const GEAR_FRONT = {
  // Krummer, rostiger Nagel als Knüppel.
  wasserratte: () => `<path d="M-13 1 L-22 -18" stroke="#2a1a10" stroke-width="3" stroke-linecap="round"/><path d="M-13 1 L-22 -18" stroke="#8a5a3a" stroke-width="1.8" stroke-linecap="round"/><path d="M-25 -19 L-19 -17" stroke="#2a1a10" stroke-width="2.4" stroke-linecap="round"/><path d="M-17 -8 l-1.6 -3" stroke="#d8a070" stroke-width=".6" opacity=".7"/>`,
  hilde: () => '<path d="M-14 -4 L-18 18" stroke="#7a5228" stroke-width="2" stroke-linecap="round"/><path d="M-14 -4 Q-15 -8 -11 -8" stroke="#7a5228" stroke-width="2" fill="none" stroke-linecap="round"/>',
  // Nadel als Degen, Griff mit rotem Faden umwickelt, Faden hängt aus dem Öhr.
  nadelfechter: () => `
    ${bone('a-sway s2', -8, 6, '<path d="M-8 6 Q-5 12 1 12 Q5 12 6 16" stroke="#c0392b" stroke-width=".9" fill="none" stroke-linecap="round"/>')}
    <path d="M-8 6 L-36 -22" stroke="#59626a" stroke-width="2.2" stroke-linecap="round"/>
    <path d="M-8.6 5 L-35.6 -22" stroke="#eef3f6" stroke-width=".8" stroke-linecap="round"/>
    <ellipse cx="-7.4" cy="6.6" rx="1.8" ry=".9" transform="rotate(45 -7.4 6.6)" fill="#2a2420"/>
    <path d="M-10 4 l-2 -2 M-11 5 l-2.4 -2.4 M-12.2 3 l-1.6 -1.6" stroke="#c0392b" stroke-width="1.6" stroke-linecap="round"/>
    ${twinkle(-36, -22, 3.2)}`,
  // Hosenknopf aus Horn als Schild, Faden durch die vier Löcher.
  knopftraeger: (k) => `
    <defs>${rad(`${k}k`, 0.35, 0.3, 0.8, [[0, '#e0a070'], [0.5, '#b0623a'], [1, '#5e2c14']])}</defs>
    <circle cx="-15" cy="1" r="11" fill="#000" opacity=".25"/>
    <circle cx="-16" cy="0" r="11" fill="url(#${k}k)"/>
    <circle cx="-16" cy="0" r="8" fill="none" stroke="#6e3418" stroke-width="1.4"/>
    <circle cx="-16" cy="0" r="7.2" fill="none" stroke="#f0b886" stroke-width=".6" opacity=".6"/>
    <g fill="#3a1808"><circle cx="-18.5" cy="-2.5" r="1.5"/><circle cx="-13.5" cy="-2.5" r="1.5"/><circle cx="-18.5" cy="2.5" r="1.5"/><circle cx="-13.5" cy="2.5" r="1.5"/></g>
    <path d="M-18.5 -2.5 L-13.5 2.5 M-13.5 -2.5 L-18.5 2.5" stroke="#efe2c4" stroke-width="1" stroke-linecap="round"/>
    <path d="M-24 -4 A9 9 0 0 1 -19 -8.5" stroke="#fff1d8" stroke-width="1.4" fill="none" stroke-linecap="round" opacity=".8"/>`,
  huscher: () => '',
  kraeuterkundler: () => `
    ${bone('a-sway s3', -13, 1, `<path d="M-13 1 Q-18 0 -24 -3" stroke="#4a7a3a" stroke-width=".9" fill="none" stroke-linecap="round"/>
    <path d="M-17 0.4 C-18 -4 -14 -5 -15.6 -0.6Z M-21 -1.4 C-21.4 -5.6 -17.4 -5.6 -19.4 -1.2Z M-19 -0.6 C-20 3 -16 3.4 -17 -0.2Z M-24 -3 C-26.4 -6 -22.6 -7 -22.6 -3.4Z" fill="#7fb069"/>
    <path d="M-15.6 -0.6 l.6 -2.8 M-19.4 -1.2 l.4 -2.8" stroke="#4a7a3a" stroke-width=".4"/>`)}`,
};

const GEAR_BODY = {
  wasserratte: () => '<path d="M-6 -8 Q4 -4 14 -10 L16 -6 Q4 0 -6 -4Z" fill="#3a6a5a" stroke="#14201a" stroke-width=".5"/><path d="M14 -9 l5 4 l-3 1" fill="#3a6a5a" stroke="#14201a" stroke-width=".5"/>',
  // Hilde, die alte Maus: gestricktes Schultertuch.
  hilde: () => `<path d="M-10 -12 C-4 -6 6 -6 10 -13 C16 -8 18 2 12 8 C4 4 -6 4 -11 -2Z" fill="#8a3a5a"/><path d="M-9 -9 C-3 -4 6 -4 10 -10 M-9 -5 C-3 0 6 0 12 -5" stroke="#c0628a" stroke-width="1" fill="none" stroke-dasharray="1.4 1"/><path d="M12 8 l-1 4 M9 7 l-1.6 3.6 M6 6 l-1.6 3.2" stroke="#8a3a5a" stroke-width=".9"/>`,
  nadelfechter: () => '',
  knopftraeger: () => '',
  // Blaues Halstuch mit flatternden Zipfeln.
  huscher: (k) => `
    <defs>${lin(`${k}t`, 0, 0, 0, 1, [[0, '#5fa2b6'], [1, '#2b5a6a']])}</defs>
    ${bone('a-flutter', 4, -12, `<path d="M3 -14 C10 -16 15 -11 22 -14 L19 -9 L24 -7 C17 -5 10 -9 3 -9Z" fill="url(#${k}t)"/><path d="M8 -12 C12 -12 16 -10 20 -11 M8 -10 C12 -9 15 -8 19 -8" stroke="#1e4250" stroke-width=".6" fill="none" opacity=".7"/>`)}
    <path d="M-9 -12 C-6 -8 2 -8 5 -12 L5 -7 C1 -3 -6 -3 -10 -7Z" fill="url(#${k}t)"/>
    <path d="M-8 -9 C-4 -6 1 -6 4 -9" stroke="#9fd2e0" stroke-width=".7" fill="none" opacity=".7"/>
    <circle cx="4" cy="-10" r="2.4" fill="#2f6676"/><g fill="#d8eef4" opacity=".8"><circle cx="-5" cy="-6" r=".6"/><circle cx="-1" cy="-5.6" r=".6"/><circle cx="-7.6" cy="-8.4" r=".6"/></g>`,
  // Kräuterbeutel aus Leder am Riemen.
  kraeuterkundler: (k) => `
    <defs>${rad(`${k}p`, 0.35, 0.3, 0.8, [[0, '#c49a5e'], [0.6, '#8a6a3e'], [1, '#4e3a1e']])}</defs>
    <path d="M1 -13.4 Q10 -6 17 5" stroke="#5a3e22" stroke-width="1.8" fill="none" stroke-linecap="round"/><path d="M1.4 -14 Q10.4 -6.6 17.6 4.4" stroke="#a07a4a" stroke-width=".5" fill="none"/>
    ${bone('a-sway s1', 17, 5, `
      <path d="M20 5 Q21 -1 24 -4 M22 5 Q24 0 27 -1" stroke="#4a7a3a" stroke-width=".8" fill="none"/>
      <path d="M24 -4 C22 -8 26.4 -8.6 25.6 -4.4Z M27 -1 C27 -5 30.6 -4 28.6 -0.6Z" fill="#7fb069"/>
      <path d="M12 5 C10.6 12 13 17 18.4 17 C23.6 17 26 12 24.4 5Z" fill="url(#${k}p)"/>
      <path d="M11.6 4.6 C14.6 7.6 21.6 7.6 24.8 4.6 L23.6 8.6 C21 10.2 15.6 10.2 13 8.6Z" fill="#6e5030"/>
      <path d="M13.6 12.6 Q18.4 15.4 23 12.6" stroke="#e8d4a8" stroke-width=".55" fill="none" stroke-dasharray="1 1"/><circle cx="18.2" cy="8.4" r="1.1" fill="#d9a441"/>
      <path d="M13 6.4 C12.6 9 12.8 12 14 14" stroke="#e0b880" stroke-width=".6" fill="none" opacity=".6"/>`)}`,
};

/** Haarsträhnen: [x, y, Winkel, Länge]. Die Strähne zeigt bei Winkel 0 nach unten. */
const strands = (pts, color, w = 1, o = 0.85) => `<g opacity="${o}">${pts.map(([x, y, a, l]) => `<path transform="translate(${x} ${y}) rotate(${a})" d="M${-w} 0 Q${f1(-w * 0.5)} ${f1(l * 0.6)} 0 ${l} Q${f1(w * 0.4)} ${f1(l * 0.5)} ${w} 0Z" fill="${color}"/>`).join('')}</g>`;

// Gemeinsame Verläufe einer Ratte: Körper, Kopf, Haut, Ohr innen.
const ratDefs = (k, fur) => `<defs>${rad(`${k}f`, 0.3, 0.2, 0.95, [[0, fur[0]], [0.42, fur[1]], [1, fur[2]]])}${rad(`${k}h`, 0.4, 0.25, 0.85, [[0, fur[0]], [0.5, fur[1]], [1, fur[2]]])}${rad(`${k}e`, 0.4, 0.35, 0.7, [[0, '#ffc8bc'], [1, '#c06c60']])}${rad(`${k}ei`, 0.45, 0.6, 0.7, [[0, '#f0a098'], [0.65, '#e88c86'], [1, '#ffd6c8']])}</defs>`;

// Schwanz-Segment mit Tinte, Haut, Lichtkante und Ringen.
const tailSeg = (d, w, rings = '', pass = 1) => pass === 0 ? `<path d="${d}" stroke="#5a2a22" stroke-width="${f1(w + 1.1)}" fill="none" stroke-linecap="round" transform="translate(.3 .5)"/>` : `<path d="${d}" stroke="#dc9a8b" stroke-width="${w}" fill="none" stroke-linecap="round"/><path d="${d}" stroke="#ffd0c4" stroke-width="${f1(w * 0.25)}" fill="none" stroke-linecap="round" transform="translate(-.2 -.5)" opacity=".7"/>${rings}`;

/**
 * Pip als Skelett in eigenen Koordinaten: schaut nach links, Boden bei y = 18.
 * Bones: Körper (atmet) > Kopf > Ohren, Auge, Schnurrhaare; Oberarm > Unterarm > Pfote und Zubehör;
 * Schwanz in 3 Segmenten.
 * o.up: Kopf und Vorderpfote gehoben, Blick nach oben (Arena).
 * o.sleep: Augen zu. o.bandage: Verband. o.happy: fröhliche Augen. o.curl: eingerollt schlafend.
 * o.glasses: Brille. o.fur: drei Felltöne [hell, mittel, dunkel]. o.cap: Nussschalen-Kappe. o.grin: freches Grinsen.
 */
export function pipRig(gear = 'nadelfechter', o = {}) {
  if (o.curl) return pipCurl(o);
  const k = uid('pp');
  const fur = o.fur || ['#ddd1c2', '#988d82', '#4c433c'];
  const tones = [fur[2], fur[1], fur[0]];
  const skin = '#dc9a8b', skinD = '#a8665a';
  const B = 'M-9 6 C-11 -4 -7 -13 1 -14 C11 -15 19 -6 21 4 C23 13 18 18 9 18 L-3 18 C-9 18 -9 12 -9 6Z';
  const H = 'M5 -22 C5 -33 -5 -37.5 -13 -32.5 C-18 -29 -22 -25.5 -28 -20.5 C-30.6 -18.4 -29.8 -14.2 -25.8 -12.8 C-20 -10.8 -11 -9.6 -4 -10.6 C3 -11.6 5 -16 5 -22Z';
  const eyeOpen = eye(-14.4, -23.6, 3, 3.5, 'a-blink');
  const eyeClosed = pen('M-17.6 -23 Q-14.4 -20.6 -11.2 -23', '#1a0f08', 1);
  const eyeHappy = pen('M-17.6 -22.4 Q-14.4 -26.4 -11.2 -22.4', '#1a0f08', 1.1);
  const eyes = o.sleep ? eyeClosed : o.happy ? eyeHappy : eyeOpen;
  const bandage = o.bandage ? `<path d="M-8 -34 L4 -15" stroke="#f3efe6" stroke-width="4.4" stroke-linecap="round"/><path d="M-8 -34 L4 -15" stroke="#cfc6b6" stroke-width="4.4" stroke-dasharray=".6 2.4" opacity=".7"/><path d="M-3.6 -27 l3 2 M-2 -29 l1 3" stroke="#c0392b" stroke-width=".8" opacity=".7"/>` : '';
  const glasses = o.glasses ? '<circle cx="-14.4" cy="-23.4" r="4.6" fill="#cfe6f0" opacity=".25" stroke="#c9a040" stroke-width="1"/><path d="M-9.8 -24 Q-6 -26.4 -2.4 -24.6" stroke="#c9a040" stroke-width=".8" fill="none"/><path d="M-16.6 -26 l2.4 -.8" stroke="#fff" stroke-width=".9" opacity=".9"/>' : '';
  const cap = o.cap ? `<g transform="rotate(-14 -4 -33)">${ink('M-16 -31 C-15 -41 6 -42 8 -31 C2 -29 -10 -29 -16 -31Z', '#8a5a2e', { w: 0.6 })}<path d="M-12 -36 Q-4 -40 4 -36 M-14 -33 Q-4 -37 6 -33" stroke="#5a3a1c" stroke-width=".7" fill="none"/><path d="M-11 -38 Q-6 -40.6 0 -40" stroke="#d9a868" stroke-width="1.2" fill="none" opacity=".7" stroke-linecap="round"/><path d="M-2 -41 q1 -3 3 -3" stroke="#5a3a1c" stroke-width="1.2" fill="none"/></g>` : '';
  const teeth = o.grin ? '<path d="M-25 -13.4 Q-21 -10.4 -17 -13" stroke="#3a1a10" stroke-width=".7" fill="#5a2a22"/><path d="M-23.2 -12.8 h1.4 v1.8 h-1.4Z M-21.6 -12.6 h1.4 v1.8 h-1.4Z" fill="#fff8e6" stroke="#3a1a10" stroke-width=".3"/>' : '<path d="M-25.2 -13.6 Q-22.6 -11.8 -19.8 -13.2" stroke="#5a3a30" stroke-width=".6" fill="none" stroke-linecap="round"/><path d="M-24.2 -13.2 h1.3 v1.3 h-1.3Z" fill="#fff8e6" stroke="#5a3a30" stroke-width=".25"/>';
  const tailP = (q) => bone('a-tail s1', 16, 15, `
    ${tailSeg('M16 15 Q24 18.5 31 15.5', 4.2, `<path d="M21 15.6 l.5 2.2 M25 16.2 l.4 2.1 M28.5 15.8 l.3 1.9" stroke="${skinD}" stroke-width=".45" opacity=".7"/>`, q)}
    ${bone('a-tail s2', 31, 15.5, `
      ${tailSeg('M31 15.5 Q38 13 41 7', 3.1, `<path d="M34 14.8 l.2 1.7 M37.6 12.6 l.6 1.4" stroke="${skinD}" stroke-width=".4" opacity=".7"/>`, q)}
      ${bone('a-tail s3', 41, 7, tailSeg('M41 7 Q44 1 41.5 -5', 2.1, '', q))}`)}`);
  const tail = tailP(0) + tailP(1);
  const head = bone('a-head', -3, -11, `
    ${bone('a-ear e2', -5, -29, ear(k, -7, -34.5, 5.2, { furC: fur[2], rot: -20 }))}
    ${tufts([[5, -22, 5, -33, -5, -37.5, -13, -32.5]], { n: 5, len: 2.6, fill: fur[1], side: 1, seed: 11, t0: 0.15, t1: 0.75 })}
    ${tufts([[-25.8, -12.8, -20, -10.8, -11, -9.6, -4, -10.6]], { n: 4, len: 2.2, fill: fur[0], side: 1, seed: 12, lean: 1.3, t0: 0.3 })}
    ${ink(H, `url(#${k}h)`, { w: 0.7 })}
    ${furFill(-6, -22, 8, 7, { n: 26, len: 2.2, angle: 200, spread: 20, tones: [fur[2], fur[1]], seed: 4, w: 0.45, o: 0.3 })}
    <path d="M-28 -18 C-24 -16 -16 -14 -8 -15 C-12 -12 -20 -11.4 -25.6 -12.8 C-28.6 -13.8 -29.4 -16 -28 -18Z" fill="${fur[0]}" opacity=".75"/>
    <path d="M-2 -32.6 C-9 -34 -15 -30 -20 -25.6" stroke="#ffe2b0" stroke-width="1" fill="none" opacity=".5" stroke-linecap="round"/>
    ${pen('M-18.4 -28.4 Q-14.6 -30.6 -10.6 -28', '#3a302a', 0.8)}
    ${eyes}${glasses}
    <ellipse cx="-17" cy="-16.4" rx="2.8" ry="1.6" fill="#f08a8a" opacity=".35"/>
    ${ink('M-30.8 -18 C-31 -20 -28.6 -20.6 -27.4 -19.6 C-26.2 -18.4 -27 -16 -28.8 -15.8 C-30 -15.8 -30.8 -16.8 -30.8 -18Z', `url(#${k}e)`, { w: 0.4, dx: 0.3, dy: 0.4, c: '#5a2a22' })}
    <ellipse cx="-29.4" cy="-18.8" rx=".8" ry=".5" fill="#fff" opacity=".9"/>
    ${teeth}
    ${bone('a-whisk', -24, -16, '<path d="M-24 -16.4 Q-30 -19.6 -37 -19.4 M-24 -15.8 Q-31 -16 -38 -14.4 M-23.6 -15.2 Q-29 -13 -34.6 -9.6 M-24.2 -16.8 Q-28 -21.6 -33 -23" stroke="#f6eee2" stroke-width=".45" fill="none" opacity=".9" stroke-linecap="round"/>')}
    ${bandage}${cap}
    ${bone('a-ear e1', 0, -28, `${ear(k, 2.6, -35.6, 8.2, { rot: 14 })}`)}`);
  const front = (GEAR_FRONT[gear] || GEAR_FRONT.nadelfechter)(k);
  const shield = gear === 'knopftraeger';
  const hand = paw(-13.6, 0.9, -15, 0.95, skin);
  const arm = bone(gear === 'nadelfechter' ? 'a-guard' : 'a-sway s4', -3, -8, `
    ${tufts([[0, -10.6, -4.6, -11, -8.6, -8, -10.4, -3.4]], { n: 3, len: 2, fill: fur[1], side: 1, seed: 21, lean: 1.4, t0: 0.3 })}
    ${ink('M0 -10.6 C-4.6 -11 -8.6 -8 -10.4 -3.4 C-11 -1.6 -8.6 -0.2 -7.4 -1.6 C-6 -3.8 -3.4 -5 0.4 -5Z', `url(#${k}f)`, { w: 0.5, dx: 0.4, dy: 0.5 })}
    ${bone('a-sway s2', -9, -2.6, `
      ${ink('M-10.6 -3.8 C-12.8 -3 -14.4 -1.6 -14.6 -0.2 L-11.2 1.6 C-10.6 0.2 -9 -0.6 -7.4 -1Z', fur[1], { w: 0.45, dx: 0.3, dy: 0.4 })}
      ${shield ? `${hand}${front}` : `${front}${hand}`}`)}`);
  const raise = (deg, x, y, body) => (o.up ? `<g transform="rotate(${deg} ${x} ${y})">${body}</g>` : body);
  return `<g>
    ${ratDefs(k, fur)}
    ${shadow(6, 18.5, 30, 4.4)}
    ${tail}
    ${bone('a-breathe', 6, 18, `
      ${tufts([[1, -14, 11, -15, 19, -6, 21, 4], [21, 4, 23, 13, 18, 18, 9, 18]], { n: 13, len: 2.8, fill: fur[1], side: -1, seed: 6, t1: 0.8, lean: 1.2 })}
      ${tufts([[-9, 6, -11, -4, -7, -13, 1, -14]], { n: 4, len: 2.6, fill: fur[0], side: -1, seed: 8, lean: 1.3 })}
      ${ink(B, `url(#${k}f)`, { w: 0.75 })}
      ${furFill(8, 2, 10, 11, { n: 46, len: 2.6, angle: 115, spread: 25, tones: [fur[2], fur[1]], seed: 5, w: 0.5, o: 0.3 })}
      <path d="M-7.6 5 C-8.4 -3 -5 -9 -1 -9.4 C0 -2 0 10 -3 17 C-7 16 -7.6 11 -7.6 5Z" fill="${fur[0]}" opacity=".7"/>
      <path d="M2 -14 C11 -15 18 -8 20.4 1" stroke="#ffe2b0" stroke-width="1.2" fill="none" opacity=".35" stroke-linecap="round"/>
      ${pen('M7 16 C6 10 10 6 15 5.4', fur[2], 0.7)}
      ${ink('M-5 18 C-7 15.4 2 14 9 15.6 L9.6 18Z', skin, { w: 0.45, dx: 0.3, dy: 0.4, c: '#6e3a30' })}
      <g fill="${skin}" stroke="#6e3a30" stroke-width=".25"><ellipse cx="-5.6" cy="17.2" rx="1.2" ry=".8"/><ellipse cx="-5" cy="15.9" rx="1.1" ry=".7"/></g><path d="M-6.8 17.3 l-1 .2 M-6.1 15.9 l-.9 -.1" stroke="#fff4ea" stroke-width=".35" stroke-linecap="round"/>
      ${(GEAR_BODY[gear] || GEAR_BODY.nadelfechter)(k)}
      ${raise(26, 0, -13, head)}
      ${raise(20, -1, -8, arm)}`)}
  </g>`;
}

/**
 * Pip eingerollt und schlafend, Boden bei y = 18, Kopf links auf den Pfoten.
 * Bones: Körper (atmet langsam) > Kopf > Ohr; Schwanz in 2 Segmenten um den Körper.
 * o.bandage: Verband um den Kopf und ein Pflaster am Schwanz.
 */
function pipCurl(o = {}) {
  const k = uid('pc');
  const fur = o.fur || ['#ddd1c2', '#988d82', '#4c433c'];
  const tones = [fur[2], fur[1], fur[0]];
  const skin = '#dc9a8b', skinD = '#a8665a';
  const back = 'M-12 16 C-18 4 -8 -9 7 -9 C21 -9 30 1 28 11 C27 17 20 18 8 18 L-6 18 C-10 18 -12 17.4 -12 16Z';
  return `<g>
    ${ratDefs(k, fur)}
    ${shadow(4, 18.6, 34, 4.4)}
    ${bone('a-breathe slow', 6, 18, `
      ${tufts([[-12, 16, -18, 4, -8, -9, 7, -9], [7, -9, 21, -9, 30, 1, 28, 11]], { n: 14, len: 2.8, fill: fur[1], side: -1, seed: 16, t0: 0.25, lean: 1.2 })}
      ${ink(back, `url(#${k}f)`, { w: 0.75 })}
      ${furFill(9, 5, 14, 8, { n: 46, len: 2.6, angle: 160, spread: 25, tones: [fur[2], fur[1]], seed: 15, w: 0.5, o: 0.3 })}
      <path d="M2 -8.6 C12 -10 22 -5 26.6 3" stroke="#ffe2b0" stroke-width="1.3" fill="none" opacity=".5" stroke-linecap="round"/>
      ${pen('M10 16 C8 8 13 2 20 2.6', fur[2], 0.8)}
      ${o.bandage ? '<path d="M15 -6 l6 4 M15 -2 l6 -4" stroke="#f3efe6" stroke-width="2.6" stroke-linecap="round"/><path d="M15 -6 l6 4 M15 -2 l6 -4" stroke="#cfc6b6" stroke-width="2.6" stroke-dasharray=".5 1.5"/>' : ''}
      ${bone('a-head slow', -6, 8, `
        ${ear(k, -2, -0.4, 4.6, { furC: fur[2], rot: -60 })}
        ${tufts([[-2, 6, -2, -2, -10, -4, -16, 0]], { n: 4, len: 2.4, fill: fur[1], side: 1, seed: 17, t0: 0.2 })}
        ${ink('M-2 6 C-2 -2 -10 -4 -16 0 C-20 3 -25 7 -28 11.4 C-28 14.6 -23 16 -18 16 C-10 17 -2 14 -2 6Z', `url(#${k}h)`, { w: 0.7 })}
        <path d="M-18 13 C-12 15 -6 14 -3 11" stroke="${fur[0]}" stroke-width="2" fill="none" opacity=".7" stroke-linecap="round"/>
        ${pen('M-17.4 6.6 Q-14.6 8.8 -11.8 6.8', '#1a0f08', 1)}
        ${pen('M-17 4 Q-14.4 2.8 -12 4.2', '#4f4640', 0.6)}
        <ellipse cx="-17" cy="10" rx="2.6" ry="1.5" fill="#f08a8a" opacity=".35"/>
        ${ink('M-29.8 11.6 C-29.8 10 -27.6 9.6 -26.8 10.6 C-26 11.8 -26.8 13.4 -28.2 13.4 C-29.2 13.4 -29.8 12.6 -29.8 11.6Z', `url(#${k}e)`, { w: 0.4, dx: 0.3, dy: 0.4, c: '#5a2a22' })}
        <ellipse cx="-28.6" cy="10.8" rx=".7" ry=".45" fill="#fff" opacity=".9"/>
        <path d="M-26 12.4 Q-31 10 -36 9.6 M-26 13 Q-31 13 -36.4 13.6 M-25.6 13.6 Q-30 15 -34 17" stroke="#f4ece0" stroke-width=".45" fill="none" opacity=".85" stroke-linecap="round"/>
        ${o.bandage ? '<path d="M-9 -3 C-6 4 -6 10 -9 16" stroke="#f3efe6" stroke-width="3.6" fill="none" stroke-linecap="round"/><path d="M-9 -3 C-6 4 -6 10 -9 16" stroke="#cfc6b6" stroke-width="3.6" fill="none" stroke-dasharray=".6 2.2"/><path d="M-7.6 2 l1.6 1.4 M-7.2 6 l1.8 .6" stroke="#c0392b" stroke-width=".7" opacity=".6"/>' : ''}
        ${bone('a-ear e2', 0, -1, ear(k, 4.4, -1.6, 6.4, { rot: -75 }))}`)}
      ${paw(-19.6, 16.4, -90, 0.85, skin)}${paw(-13, 16.8, -90, 0.8, skin)}`)}
    ${[0, 1].map((q) => bone('a-tail s1', 26, 13, `
      ${tailSeg('M26 13 C24 20 10 21.4 -2 20.4', 3.4, `<path d="M20 18.6 l-.4 2 M14 19.8 l-.2 2 M8 20.4 l0 1.8" stroke="${skinD}" stroke-width=".45" opacity=".7"/>`, q)}
      ${q && o.bandage ? '<rect x="15" y="18" width="4.4" height="4.6" rx="1" fill="#f0e2c8" stroke="#a8946a" stroke-width=".3" transform="rotate(-8 17 20)"/>' : ''}
      ${bone('a-tail s3', -2, 20.4, `${tailSeg('M-2 20.4 C-12 20 -22 21 -30 18', 2.4, '', q)}${tailSeg('M-30 18 C-33 17 -34 15 -33 13', 1.6, '', q)}`)}`)).join('')}
  </g>`;
}

// Alle Motive eines Bogens teilen sich dieselbe WebP-Datei. Negative
// Offsets verschieben genau eine Zelle in das sichtbare SVG-Fenster.
function printSprite(file, n, cell, cls) {
  const x = -(cell % n)*100, y = -Math.floor(cell / n)*100;
  return svg('0 0 100 100', `<image href="./${file}.webp" x="${x}" y="${y}" width="${n*100}" height="${n*100}"/>`, cls+' print');
}
const prints = [
  ['pip',3,'kakerlake kellerspinne mausefalle',3],
  ['tiere',4,'holzwurm weinfliegen alte-kellerspinne fassspinne gans mauz motte silberfischchen aufziehsoldat wollknaeuel schlagfalle zinnritter hofhahn wiegegewicht wachhund egel',0],
  ['wasser',3,'flusskrebs schlammaal wasserratte schnecke panzerschnecke krebs aalknoten kroete',0],
];
const portraits = new Map(prints.flatMap(([file,n,names,start]) =>
  names.split(' ').map((name,i) => [name,[file,n,i+start]])));

export function fieldArt(name) {
  return printSprite('pip',3,6+['atk','def','trick'].indexOf(name),'icon');
}

/** Pip als Bild. gear: Rolle (Zubehör), Standard Nadelfechter. o wie bei pipRig. */
export function pip(gear = 'nadelfechter', o = {}) {
  const role = ['nadelfechter','knopftraeger','huscher','kraeuterkundler'].indexOf(gear);
  if (role >= 0) return o.curl ? printSprite('pip',3,1,'pip') : printSprite('rollen',2,role,'pip');
  return svg(o.up ? '-46 -56 94 78' : '-50 -48 102 70', pipRig(gear, o), 'pip');
}

// ---------- Gegner ----------

// Bein aus zwei Segmenten mit Gelenk an der Hüfte (Bone).
const leg2 = (cls, ax, ay, kx, ky, fx, fy, w, color, hi) => bone(cls, ax, ay, `<path d="M${ax} ${ay} L${kx} ${ky} L${fx} ${fy}" stroke="${color}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>${hi ? `<path d="M${ax} ${ay} L${kx} ${ky}" stroke="${hi}" stroke-width="${f1(w * 0.3)}" fill="none" stroke-linecap="round" opacity=".6"/>` : ''}<circle cx="${kx}" cy="${ky}" r="${f1(w * 0.55)}" fill="${color}"/>`);

function kakerlake() {
  const k = uid('kk');
  const legs = [[-8, -2, -22, -14, -32, -6], [-10, 7, -27, 4, -36, 18], [-9, 14, -22, 22, -30, 31]];
  const L = legs.map(([ax, ay, kx, ky, fx, fy], i) => leg2(`a-sway s${i + 1}`, ax, ay, kx, ky, fx, fy, 3, '#6a3818', '#c88a50')
    + leg2(`a-sway s${i + 3}`, -ax, ay, -kx, ky, -fx, fy, 3, '#6a3818', '#c88a50')).join('');
  return `<defs>${lin(`${k}w`, 0, 0, 1, 1, [[0, '#c0703a'], [0.5, '#7a3a16'], [1, '#3e1a08']])}${lin(`${k}v`, 1, 0, 0, 1, [[0, '#c0703a'], [0.5, '#7a3a16'], [1, '#3e1a08']])}${rad(`${k}p`, 0.5, 0.25, 0.85, [[0, '#d0884a'], [0.45, '#8a4a20'], [1, '#3a1606']])}</defs>
    ${shadow(0, 28, 32, 5)}
    ${L}
    ${bone('a-breathe', 0, 28, `
      <path d="M0 -4 C-14 -4 -17 10 -15 20 C-13 27 -6 31 0 31Z" fill="url(#${k}w)"/>
      <path d="M0 -4 C14 -4 17 10 15 20 C13 27 6 31 0 31Z" fill="url(#${k}v)"/>
      <path d="M0 -3 V31" stroke="#2a1006" stroke-width="1.2"/>
      <path d="M-10 0 C-13 8 -12.5 16 -9.5 23" stroke="#ffe6c0" stroke-width="2.2" fill="none" opacity=".45" stroke-linecap="round"/>
      <path d="M8 2 C10 8 10 12 9 16" stroke="#ffe6c0" stroke-width="1.2" fill="none" opacity=".3" stroke-linecap="round"/>
      <path d="M-14 24 Q-7 27 -1 26 M1 26 Q7 27 14 24" stroke="#2a1006" stroke-width=".8" fill="none" opacity=".7"/>
      <path d="M-16.4 -1 C-17.6 -13 -9 -21 0 -21 C9 -21 17.6 -13 16.4 -1 C10 2.4 -10 2.4 -16.4 -1Z" fill="url(#${k}p)"/>
      <path d="M-16.4 -1 C-17.6 -13 -9 -21 0 -21 C9 -21 17.6 -13 16.4 -1" stroke="#d8a466" stroke-width="1.2" fill="none" opacity=".75"/>
      <g fill="#24100a" opacity=".85"><path d="M-2 -18 C-9 -17 -11 -9 -7 -4 C-4 -6 -2 -11 -2 -18Z"/><path d="M2 -18 C9 -17 11 -9 7 -4 C4 -6 2 -11 2 -18Z"/></g>
      <path d="M0 -20 V0" stroke="#3a1a0a" stroke-width=".8" opacity=".7"/>
      <path d="M-11 -12 Q-7 -17.6 -1 -18.6" stroke="#ffe6c0" stroke-width="1.5" fill="none" opacity=".55" stroke-linecap="round"/>
      <path d="M-14 -3 Q0 0.6 14 -3" stroke="#000" stroke-width="1.2" fill="none" opacity=".35"/>
      ${bone('a-sway s2', 0, -20, `
        ${bone('a-sway s4', -3, -24, '<path d="M-3 -24 C-10 -34 -22 -42 -38 -40" stroke="#8a5530" stroke-width="1.4" fill="none" stroke-linecap="round"/>')}
        ${bone('a-sway s5', 3, -24, '<path d="M3 -24 C10 -34 22 -42 38 -40" stroke="#8a5530" stroke-width="1.4" fill="none" stroke-linecap="round"/>')}
        <ellipse cx="0" cy="-22" rx="6.4" ry="4.6" fill="#3a1a0a"/>
        <path d="M-2.4 -26.4 l-1.4 -2 M2.4 -26.4 l1.4 -2" stroke="#2a1006" stroke-width="1.2" stroke-linecap="round"/>
        ${eye(-4, -22.6, 1.9, 2.2, 'a-blink b2')}${eye(4, -22.6, 1.9, 2.2, 'a-blink b2')}
        <path d="M-6.4 -25.6 L-2 -24.4 M6.4 -25.6 L2 -24.4" stroke="#c99a5e" stroke-width=".9" stroke-linecap="round"/>
        <path d="M-3 -19 Q0 -16.6 3 -19.2" stroke="#e8c090" stroke-width=".8" fill="none" stroke-linecap="round"/><path d="M1.6 -18.6 l.4 1.2 l.8 -1.3" fill="#fff4e0"/>`)}
      <g fill="#e8a868" opacity=".5">${[[-9, 6, 0.9], [-6, 14, 0.7], [-11, 18, 0.6], [8, 8, 0.8], [10, 16, 0.6], [5, 21, 0.7]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>
      <path d="M-12 4 Q-14 12 -11 19" stroke="#fff" stroke-width=".8" fill="none" opacity=".55" stroke-linecap="round"/>`)}`;
}

function kellerspinne() {
  const k = uid('ks');
  const legs = [[-18, -32, -40, -14], [-22, -24, -44, 2], [-20, -13, -38, 18], [-14, -4, -26, 27]];
  const L = legs.map(([kx, ky, fx, fy], i) => leg2(`a-sway s${i + 1}`, -3, -12, kx, ky, fx, fy, 2.2, '#9a8268', '#e6d4b4') + leg2(`a-sway s${5 - i}`, 3, -12, -kx, ky, -fx, fy, 2.2, '#9a8268', '#e6d4b4')).join('');
  return `<defs>${rad(`${k}a`, 0.35, 0.3, 0.8, [[0, '#e6d4b4'], [0.55, '#b0946e'], [1, '#5e4630']])}${rad(`${k}c`, 0.4, 0.3, 0.8, [[0, '#cbb18c'], [1, '#6e5438']])}</defs>
    ${shadow(0, 29, 26, 3.5, 0.3)}
    ${bone('a-pend', 0, -60, `
      <path d="M0 -70 V-16" stroke="#efe6d6" stroke-width=".8" opacity=".8"/>
      ${L}
      <ellipse cx="0" cy="5" rx="9.6" ry="13.4" fill="url(#${k}a)"/>
      <path d="M-4 -2 L0 1 L4 -2 M-4.4 3 L0 6 L4.4 3 M-3.6 8 L0 10.6 L3.6 8" stroke="#6e5438" stroke-width="1" fill="none" opacity=".7"/>
      <path d="M-5 -2 Q-6.4 4 -4 10" stroke="#fff3dc" stroke-width="1.2" fill="none" opacity=".5" stroke-linecap="round"/>
      <ellipse cx="0" cy="-11" rx="7" ry="6" fill="url(#${k}c)"/>
      ${eye(-2.6, -12, 1.8, 2, 'a-blink b3')}${eye(2.6, -12, 1.8, 2, 'a-blink b3')}
      <circle cx="0" cy="-14.6" r=".8" fill="#140b07"/>
      <path d="M-3.6 -14.4 L-1 -13.6 M3.6 -14.4 L1 -13.6" stroke="#3b2c2a" stroke-width=".8" stroke-linecap="round"/>
      <path d="M-2 -8.4 Q0 -6.8 2 -8.4" stroke="#3b2c2a" stroke-width=".7" fill="none" stroke-linecap="round"/><g fill="#5e4630">${[[-1.4, -7.6], [1.4, -7.6]].map(([x, y]) => `<path d="M${x} ${y} l-.4 1.6 l.8 0Z"/>`).join('')}</g>
      ${hair([[-9.6, 5, -9.6, -4, -6, -8, 0, -8.4], [0, -8.4, 6, -8, 9.6, -4, 9.6, 5], [-9.6, 5, -9, 14, -4, 18, 0, 18.4], [0, 18.4, 4, 18, 9, 14, 9.6, 5]], { n: 30, len: 1.6, tones: ['#e6d4b4', '#8a6e50'], side: 1, seed: 3, w: 0.45, lean: 0.8, inset: 0.3 })}`)}`;
}

function bigSpider(k, { hang = true, y = 0 } = {}) {
  const legs = [[-11, -14, -26, -32, -42, -16], [-12, -10, -32, -16, -46, 6], [-12, -6, -30, 0, -42, 24], [-10, -2, -22, 10, -30, 30]];
  const L = legs.map(([ax, ay, kx, ky, fx, fy], i) => {
    const one = (s, cls) => bone(cls, s * ax, ay + y, `<path d="M${s * ax} ${ay + y} L${s * kx} ${ky + y} L${s * fx} ${fy + y}" stroke="#2a1a20" stroke-width="4.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M${s * ax} ${ay + y} L${s * kx} ${ky + y} L${s * fx} ${fy + y}" stroke="#7a6a70" stroke-width="6" fill="none" stroke-dasharray=".7 2.3" opacity=".7"/><path d="M${s * ax} ${ay + y} L${s * kx} ${ky + y}" stroke="#9a8a90" stroke-width="1" fill="none" opacity=".6"/><circle cx="${s * kx}" cy="${ky + y}" r="2.8" fill="#4a3a40"/>`);
    return one(-1, `a-sway s${i + 1}`) + one(1, `a-sway s${5 - i}`);
  }).join('');
  return `${hang ? `<path d="M0 -80 V${-18 + y}" stroke="#d8dde2" stroke-width="1.1" opacity=".8"/>` : ''}
    ${L}
    ${bone('a-breathe', 0, 20 + y, `
      <ellipse cx="0" cy="${6 + y}" rx="17" ry="16" fill="url(#${k}a)"/>
      <ellipse cx="0" cy="${6 + y}" rx="17" ry="16" fill="none" stroke="#8c7a82" stroke-width="3" stroke-dasharray=".6 2" opacity=".8"/>
      <path d="M-7 ${2 + y} L0 ${6 + y} L7 ${2 + y} M-8 ${9 + y} L0 ${13 + y} L8 ${9 + y} M-6 ${15 + y} L0 ${18 + y} L6 ${15 + y}" stroke="#d8c8b8" stroke-width="1.6" fill="none" opacity=".55" stroke-linecap="round"/>
      <path d="M6 ${-4 + y} l5 6" stroke="#2a1a20" stroke-width="1.2" opacity=".8"/>
      <path d="M-11 ${-2 + y} Q-14 ${6 + y} -10 ${14 + y}" stroke="#fff" stroke-width="1.6" fill="none" opacity=".2" stroke-linecap="round"/>`)}
    <ellipse cx="0" cy="${-13 + y}" rx="12" ry="9.4" fill="url(#${k}c)"/>
    <path d="M-12 ${-11 + y} Q0 ${-4 + y} 12 ${-11 + y}" stroke="#2a1a20" stroke-width="1" fill="none" opacity=".5"/>
    <path d="M-4 ${-4 + y} q-2 4 -4 5 M4 ${-4 + y} q2 4 4 5" stroke="#1a0e12" stroke-width="2.4" stroke-linecap="round" fill="none"/>
    ${bone('a-glowpulse', 0, -15 + y, `<circle cx="-4.6" cy="${-15 + y}" r="5" fill="#ffc94a" opacity=".25"/><circle cx="4.6" cy="${-15 + y}" r="5" fill="#ffc94a" opacity=".25"/>`)}
    ${eye(-4.6, -15 + y, 2.8, 3, 'a-blink b4', '#f0b030')}${eye(4.6, -15 + y, 2.8, 3, 'a-blink b4', '#f0b030')}
    <circle cx="-4.6" cy="${-14.6 + y}" r="1.2" fill="#1a0e08"/><circle cx="4.6" cy="${-14.6 + y}" r="1.2" fill="#1a0e08"/>
    <g fill="#ffd27a"><circle cx="-9" cy="${-19 + y}" r="1.4"/><circle cx="9" cy="${-19 + y}" r="1.4"/><circle cx="-2.4" cy="${-20.6 + y}" r="1.2"/><circle cx="2.4" cy="${-20.6 + y}" r="1.2"/></g>
    <path d="M-10 ${-20 + y} L-3 ${-17.6 + y} M10 ${-20 + y} L3 ${-17.6 + y}" stroke="#1a0e12" stroke-width="1.4" stroke-linecap="round"/>`;
}

function alteKellerspinne() {
  const k = uid('ak');
  return `<defs>${rad(`${k}a`, 0.35, 0.3, 0.8, [[0, '#8c7c84'], [0.55, '#5b4a52'], [1, '#2a1e24']])}${rad(`${k}c`, 0.4, 0.3, 0.8, [[0, '#8a7880'], [1, '#3a2c32']])}</defs>
    <g stroke="#d8dde2" stroke-width=".6" fill="none" opacity=".35"><path d="M-48 -46 L-20 -46 M-48 -46 L-48 -22 M-48 -46 L-26 -26 M-40 -46 Q-44 -40 -48 -38 M-32 -46 Q-38 -34 -48 -30 M-26 -40 L-30 -34"/></g>
    ${shadow(0, 31, 30, 4, 0.35)}
    ${bone('a-pend slow', 0, -60, bigSpider(k, { y: 2 }))}`;
}

/** Mausefalle (Gegner und Requisite). Boden bei y = 27. */
export function mausefalle() {
  const k = uid('mf');
  return `<defs>${lin(`${k}t`, 0, 0, 0, 1, [[0, '#d9a868'], [1, '#a87440']])}${lin(`${k}f`, 0, 0, 0, 1, [[0, '#8a5a2e'], [1, '#4e3018']])}${lin(`${k}m`, 0, 0, 1, 1, [[0, '#f4f7f9'], [0.4, '#a9b1b8'], [1, '#4e565d']])}${rad(`${k}c`, 0.4, 0.3, 0.8, [[0, '#ffe58a'], [1, '#d9a032']])}</defs>
    ${shadow(0, 27, 42, 5)}
    <path d="M-40 10 L-30 -4 H34 L42 10Z" fill="url(#${k}t)"/>
    <path d="M-40 10 H42 V24 H-40Z" fill="url(#${k}f)"/>
    <g stroke="#8a5a2e" stroke-width=".7" fill="none" opacity=".7"><path d="M-30 -1 Q-6 2 18 -1 T40 6 M-35 5 Q-10 3 10 6 T38 8 M-26 2 q8 1 12 0"/></g>
    <g stroke="#3a2010" stroke-width=".6" fill="none" opacity=".5"><path d="M-40 15 Q-10 13 20 16 T42 15 M-40 20 Q0 19 42 21"/></g>
    <path d="M-40 10 H42" stroke="#f2d098" stroke-width=".8" opacity=".7"/>
    <ellipse cx="-17" cy="13" rx="2" ry="1.2" fill="#3a2010" opacity=".5"/>
    <path d="M8 4 L20 -6 L30 2 L22 6Z" fill="url(#${k}c)"/><path d="M8 4 L22 6 L22 8 L8 6Z" fill="#c08a2a"/><g fill="#c08a2a"><circle cx="18" cy="-1" r="1.6"/><circle cx="23" cy="2" r="1.1"/><circle cx="14" cy="2" r=".9"/></g>
    ${bone('a-rise r1', 20, -8, '<path d="M20 -8 q-3 -5 0 -10 q3 -5 0 -10" stroke="#ffe58a" stroke-width="1" fill="none" opacity=".45"/>')}
    <path d="M-22 4 Q-26 2 -22 0 Q-18 -2 -22 -4 M-14 4 Q-18 2 -14 0 Q-10 -2 -14 -4" stroke="#9aa1a7" stroke-width="1.8" fill="none"/>
    ${bone('a-trap', -18, 2, `<path d="M-18 2 C-18 -28 26 -28 26 -2" stroke="#2a2a2e" stroke-width="4.4" fill="none" stroke-linecap="round"/><path d="M-18 2 C-18 -28 26 -28 26 -2" stroke="url(#${k}m)" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M-14 -14 Q-6 -23 6 -22" stroke="#fff" stroke-width="1" fill="none" opacity=".8" stroke-linecap="round"/>${twinkle(-12, -17, 3.6)}`)}
    <path d="M-8 -1 L24 -2" stroke="#6e767d" stroke-width="1.6" stroke-linecap="round"/>
    <circle cx="-18" cy="2" r="2.6" fill="#6e767d"/><circle cx="26" cy="-1" r="2.2" fill="#6e767d"/><circle cx="-18.6" cy="1.4" r=".9" fill="#e8eef2"/>`;
}

function holzwurm() {
  const k = uid('hw');
  const seg = (x, y, r, cls, inner) => bone(cls, x, y, `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#${k}g)"/><path d="M${f1(x - r * 0.7)} ${f1(y - r * 0.7)} Q${f1(x - r * 1.05)} ${y} ${f1(x - r * 0.7)} ${f1(y + r * 0.7)}" stroke="#b89868" stroke-width=".8" fill="none" opacity=".7"/>${inner}`);
  const head = `<circle cx="-14" cy="-18" r="8" fill="#7a4a24"/><circle cx="-14" cy="-18" r="8" fill="url(#${k}h)"/>
    <path d="M-20 -13 l-4 3 l3 -.4 M-17 -11.4 l-2 4 l2 -1.6" stroke="#2a1408" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
    ${eye(-17.4, -20, 1.6, 1.8, 'a-blink b2')}${eye(-11.6, -21, 1.6, 1.8, 'a-blink b2')}
    <path d="M-18 -15.4 q2 1.2 4 0" stroke="#2a1408" stroke-width=".8" fill="none"/>`;
  const chain = seg(4, 2, 10, 'a-sway s1', seg(-3, -7, 9, 'a-sway s2', seg(-9, -13, 8.4, 'a-sway s3', bone('a-sway s4', -13, -17, head))));
  return `<defs>${lin(`${k}b`, 0, 0, 0, 1, [[0, '#b98a52'], [1, '#6e4624']])}${rad(`${k}e`, 0.5, 0.5, 0.5, [[0, '#d9b07a'], [0.7, '#a8783e'], [1, '#6e4624']])}${rad(`${k}g`, 0.35, 0.3, 0.8, [[0, '#fff6e0'], [0.6, '#ead7ae'], [1, '#b8996a']])}${rad(`${k}h`, 0.35, 0.3, 0.7, [[0, '#c08a5a', 0.9], [1, '#3a1a08', 0.2]])}</defs>
    ${shadow(0, 28, 40, 5)}
    <path d="M-38 6 L-30 -2 H40 V26 H-38Z" fill="url(#${k}b)"/>
    <ellipse cx="-34" cy="16" rx="6" ry="11" fill="url(#${k}e)"/>
    <g stroke="#6e4624" stroke-width=".6" fill="none"><ellipse cx="-34" cy="16" rx="3.6" ry="7"/><ellipse cx="-34" cy="16" rx="1.6" ry="3.4"/></g>
    <g stroke="#4e3018" stroke-width=".8" fill="none" opacity=".6"><path d="M-28 6 Q0 4 38 8 M-28 14 Q4 12 38 16 M-26 21 Q10 20 38 23"/></g>
    <path d="M-30 -2 H40" stroke="#e0b47a" stroke-width="1" opacity=".7"/>
    <g fill="#2a1408"><circle cx="24" cy="12" r="1.8"/><circle cx="30" cy="19" r="1.4"/><circle cx="16" cy="20" r="1.2"/></g>
    <ellipse cx="8" cy="4" rx="11" ry="5" fill="#1a0c04"/>
    ${chain}
    <path d="M-1 4 Q8 9 18 4" stroke="#b98a52" stroke-width="2.2" fill="none"/>
    ${[[24, -10, 0], [30, -2, 1], [18, -20, 2], [34, -14, 3]].map(([x, y, i]) => bone(`a-fall f${i}`, x, y, `<rect x="${x}" y="${y}" width="2" height="1.4" rx=".4" fill="#d9b07a"/>`)).join('')}`;
}

function weinfliegen() {
  const k = uid('wf');
  return `<defs>${rad(`${k}p`, 0.5, 0.4, 0.6, [[0, '#b0303a'], [1, '#4a0e18']])}</defs>
    <ellipse cx="2" cy="26" rx="26" ry="4.4" fill="url(#${k}p)"/><ellipse cx="-6" cy="25" rx="6" ry="1.2" fill="#ff8a8a" opacity=".45"/>
    ${bone('a-drip', 6, -4, '<path d="M6 -8 C9 -3 9 0 6 0 C3 0 3 -3 6 -8Z" fill="#9a1e2c"/><circle cx="5" cy="-2" r=".8" fill="#ffb0b0"/>')}
    <g stroke="#d9e6f2" stroke-width=".6" fill="none" opacity=".25" stroke-dasharray="1.5 2"><path d="M-30 -20 q14 -12 26 0 t26 -4"/><path d="M-26 10 q10 10 22 0"/></g>
    ${fly(-20, -14, 1.15, 0)}${fly(16, -22, 1, 1)}${fly(2, 4, 1.25, 2)}${fly(-28, 12, 0.9, 3)}${fly(26, 4, 0.95, 4)}${fly(-6, -30, 0.8, 5)}`;
}

/** Weinfliege mit roten Augen und schwirrenden Flügeln. */
export const fly = (x, y, s, i) => inkify(fly0(x, y, s, i), 0.5, '#1a0d08', true);
const fly0 = (x, y, s, i) => bone(`a-buzz z${i}`, x, y, `<g transform="translate(${x} ${y}) scale(${s})">
      ${bone('a-wing', 0, -2, '<ellipse cx="-4" cy="-6" rx="3.4" ry="6" transform="rotate(-25 -4 -6)" fill="#e8f2fa" opacity=".55"/><ellipse cx="4" cy="-6" rx="3.4" ry="6" transform="rotate(25 4 -6)" fill="#e8f2fa" opacity=".55"/><path d="M-1 -2 L-6 -10 M1 -2 L6 -10" stroke="#9ab4c8" stroke-width=".4"/>')}
      <ellipse cx="0" cy="3" rx="3.2" ry="4.4" fill="#5a3a24"/><ellipse cx="-1" cy="1.6" rx="1.2" ry="2" fill="#b8844a" opacity=".6"/><path d="M-3 3 H3 M-2.8 5 H2.8" stroke="#2a1a14" stroke-width=".9"/>
      <circle cx="0" cy="-2.6" r="3" fill="#8a5a2e"/>
      <circle cx="-2.4" cy="-3.4" r="2.2" fill="#d32f2f"/><circle cx="2.4" cy="-3.4" r="2.2" fill="#d32f2f"/>
      <circle cx="-3" cy="-4" r=".7" fill="#fff"/><circle cx="1.8" cy="-4" r=".7" fill="#fff"/>
    </g>`);

function fassspinne() {
  const k = uid('fs');
  const web = (() => {
    const cx = 0, cy = -34;
    const spokes = [-160, -130, -100, -70, -40, -10, 20, 160, 190].map((a) => { const r = (a * Math.PI) / 180; return [f1(cx + Math.cos(r) * 90), f1(cy + Math.sin(r) * 70)]; });
    let d = spokes.map(([x, y]) => `M${cx} ${cy} L${x} ${y}`).join(' ');
    for (const q of [0.18, 0.34, 0.52, 0.72]) d += ` M${spokes.map(([x, y]) => `${f1(cx + (x - cx) * q)} ${f1(cy + (y - cy) * q)}`).join(' L')}`;
    return `<path d="${d}" stroke="#efe6d6" stroke-width=".7" fill="none" opacity=".4"/><g fill="#fff">${[[-30, -44], [22, -50], [40, -30], [-44, -28]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".9" opacity=".8"/>`).join('')}</g>`;
  })();
  const legs = [[-12, -18, -26, -40, -36, -30], [-13, -14, -34, -24, -40, -8], [-13, -10, -32, -6, -38, 4], [-11, -6, -24, 4, -28, 8]];
  const L = legs.map(([ax, ay, kx, ky, fx, fy], i) => {
    const one = (s, cls) => bone(cls, s * ax, ay, `<path d="M${s * ax} ${ay} L${s * kx} ${ky} L${s * fx} ${fy}" stroke="#1e1218" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M${s * ax} ${ay} L${s * kx} ${ky} L${s * fx} ${fy}" stroke="#c9a46a" stroke-width="5" fill="none" stroke-dasharray="2 5" opacity=".55"/><path d="M${s * ax} ${ay} L${s * kx} ${ky}" stroke="#7a6070" stroke-width="1.2" opacity=".7"/>`);
    return one(-1, i === 0 ? 'a-raise' : `a-sway s${i + 1}`) + one(1, i === 0 ? 'a-raise r2' : `a-sway s${4 - i}`);
  }).join('');
  return `<defs>${rad(`${k}a`, 0.35, 0.3, 0.8, [[0, '#8a6a7a'], [0.55, '#4d3752'], [1, '#1e1222']])}${rad(`${k}c`, 0.4, 0.3, 0.8, [[0, '#6e5a70'], [1, '#2a1a2e']])}</defs>
    ${bone('a-web', 0, -56, web)}
    ${shadow(0, 31, 66, 7)}
    ${barrel(0, 32, 84, 40)}
    <ellipse cx="0" cy="-2" rx="30" ry="5" fill="#000" opacity=".35"/>
    ${L}
    ${bone('a-breathe', 0, -8, `
      <ellipse cx="0" cy="-26" rx="19" ry="16" fill="url(#${k}a)"/>
      <path d="M0 -38 V-16 M-8 -28 H8" stroke="#f2e2c4" stroke-width="2.2" stroke-linecap="round" opacity=".85"/>
      <g fill="#f2e2c4" opacity=".75"><circle cx="-7" cy="-34" r="1.6"/><circle cx="7" cy="-34" r="1.6"/><circle cx="-10" cy="-21" r="1.4"/><circle cx="10" cy="-21" r="1.4"/></g>
      <path d="M-14 -34 Q-17 -26 -13 -18" stroke="#fff" stroke-width="2" fill="none" opacity=".18" stroke-linecap="round"/>`)}
    <ellipse cx="0" cy="-9" rx="11" ry="8.6" fill="url(#${k}c)"/>
    <path d="M-4 -2 q-2 4 -5 5 M4 -2 q2 4 5 5" stroke="#140a10" stroke-width="2.6" stroke-linecap="round" fill="none"/>
    ${eye(-4, -10.6, 2.6, 2.8, 'a-blink b3', '#0e0608')}${eye(4, -10.6, 2.6, 2.8, 'a-blink b3', '#0e0608')}
    <g fill="#0e0608"><circle cx="-8.4" cy="-14" r="1.3"/><circle cx="8.4" cy="-14" r="1.3"/><circle cx="-2.6" cy="-15.6" r="1.1"/><circle cx="2.6" cy="-15.6" r="1.1"/></g>
    <path d="M-9 -14.4 L-1.6 -13 M9 -14.4 L1.6 -13" stroke="#140a10" stroke-width="1.4" stroke-linecap="round"/>`;
}

function gans() {
  const k = uid('gn');
  const W = '#fbf8f1', inkG = '#2a2018';
  const scal = (pts, c = '#c4baa8', w = 0.9) => `<path d="${pts.map(([x, y, r]) => `M${x - r} ${y} Q${x} ${y + r * 1.1} ${x + r} ${y}`).join(' ')}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round"/>`;
  const N1 = 'M-30.4 11 C-37.4 -3 -36 -14 -33.6 -21 L-22.4 -21 C-22 -12 -18 -4 -10 4Z';
  const N2 = 'M-33.6 -19 C-36 -30 -41 -38 -41 -43 L-30 -47 C-28 -38 -24 -28 -22.4 -19Z';
  const neck = (q) => bone('a-neck', -22, 0, `
      ${q ? `<path d="${N1}" fill="url(#${k}n)" opacity="1"/><circle cx="-28" cy="-21" r="5.6" fill="${W}"/>
        <path d="M-33 -14 q2 1 4 0 M-34 -8 q2 1 4 0 M-33.6 -2 q2 1 4 0 M-31 4 q2 1 4 0 M-28 -16 q2 1 4 0 M-27 -9 q2 1 4 0" stroke="#d4ccbe" stroke-width=".8" fill="none"/>
        <path d="M-24 -24 Q-22 -10 -15 -1" stroke="#fff" stroke-width="1.6" fill="none" opacity=".9"/>`
        : `<path d="${N1}" fill="${inkG}" stroke="${inkG}" stroke-width="2.2" stroke-linejoin="round"/><circle cx="-28" cy="-21" r="5.6" fill="${inkG}" stroke="${inkG}" stroke-width="2.2"/>`}
      ${bone('a-neck n2', -28, -21, `
        ${q ? `<path d="${N2}" fill="url(#${k}n)" opacity="1"/>
          <path d="M-38 -36 q2 1 4 0 M-36.4 -30 q2 1 4 0 M-34.6 -24 q2 1 4 0 M-32 -38 q2 1 4 0" stroke="#d4ccbe" stroke-width=".8" fill="none"/>`
          : `<path d="${N2}" fill="${inkG}" stroke="${inkG}" stroke-width="2.2" stroke-linejoin="round"/>`}
        ${bone('a-hiss', -35, -44, q ? `
          <ellipse cx="-38" cy="-47" rx="9.6" ry="7.6" fill="url(#${k}hd)"/>
          <path d="M-46 -51 C-44 -55 -36 -56 -31 -52" stroke="#fff" stroke-width="1.6" fill="none" opacity=".95" stroke-linecap="round"/>
          ${ink('M-44 -51.4 C-50 -52.6 -58 -50.6 -64 -47.6 C-58 -47 -51 -46.6 -46 -45.6Z', `url(#${k}k)`, { w: 0.7, c: '#6a2a08' })}
          ${ink('M-45.6 -44.8 C-51 -43.6 -56 -42 -60.6 -40 C-55 -40.6 -50 -41 -46 -41.8Z', '#d9701a', { w: 0.6, c: '#6a2a08' })}
          <path d="M-47 -45 Q-53 -44.4 -57.4 -43" stroke="#e8707e" stroke-width="2" stroke-linecap="round"/>
          <path d="M-50 -47.2 l.8 1.2 l.8 -1.2 l.8 1.2 l.8 -1.2 l.8 1 M-51 -43.6 l.8 -1 l.8 1 l.8 -1" stroke="#fff4e0" stroke-width=".5" fill="none"/>
          <path d="M-61.6 -48.6 Q-64.6 -48 -64 -47.4 L-61 -46.8Z" fill="#3a2010"/>
          <ellipse cx="-51" cy="-50" rx="1.4" ry=".6" fill="#7a3a0a"/>
          <path d="M-53 -51 Q-49 -53.4 -45 -51.6" stroke="#ffd08a" stroke-width=".9" fill="none" opacity=".8"/>
          ${ink('M-46 -51 C-45.4 -55.6 -40.6 -56 -40.6 -52.6 C-42 -51.4 -44 -51 -46 -51Z', '#f08a2a', { w: 0.6, c: '#6a2a08' })}
          ${eye(-38.4, -49.4, 2, 2.3, 'a-blink b2', '#140b07', '#4a6a8a')}
          ${pen('M-42.6 -53.4 L-34.6 -51.2', inkG, 1.6)}
          <ellipse cx="-37" cy="-44.4" rx="3" ry="1.6" fill="#f0a0a0" opacity=".3"/>`
          : `<ellipse cx="-38" cy="-47" rx="9.6" ry="7.6" fill="${inkG}" stroke="${inkG}" stroke-width="2.2" transform="translate(.4 .5)"/>`)}`)}`);
  return `<defs>${lin(`${k}b`, 0, 0, 0, 1, [[0, '#ffffff'], [0.55, '#efe9de'], [1, '#b4aa98']])}${lin(`${k}w`, 0, 0, 1, 1, [[0, '#fbf8f2'], [0.6, '#ddd5c6'], [1, '#a29886']])}${lin(`${k}k`, 0, 0, 0, 1, [[0, '#ffbe5a'], [1, '#e0781e']])}${lin(`${k}n`, 0, 0, 1, 0, [[0, '#d8d0c2'], [0.35, '#fbf8f1'], [1, '#ffffff']])}${rad(`${k}hd`, 0.6, 0.3, 0.8, [[0, '#ffffff'], [0.7, '#f4efe6'], [1, '#d0c8b8']])}</defs>
    <g transform="translate(4 3) scale(.94)">
    ${shadow(4, 33, 58, 6)}
    <g stroke="${inkG}" stroke-width="5" stroke-linecap="round" fill="none"><path d="M-6 22 L-8 32 M10 22 L12 32"/></g>
    <g stroke="url(#${k}k)" stroke-width="3.2" stroke-linecap="round" fill="none"><path d="M-6 22 L-8 32 M10 22 L12 32"/></g>
    ${ink('M-19 34.6 C-16 31 -10 30 -7 31 C-4 31 -1 33 0 34.6Z M2 34.6 C5 31 11 30 13 31 C16 31 19 33 21 34.6Z', '#ee8a30', { w: 0.7, c: '#6a2a08' })}
    <path d="M-13 34 l2 -2.6 M-8 34 l0 -3 M7 34 l2 -2.6 M13 34 l0 -3" stroke="#b8561a" stroke-width=".7"/>
    ${bone('a-sway s3', 44, -10, `${ink('M42 -8 C48 -14 54 -22 60 -28 C59 -22 57 -19 56 -16 C59 -18 62 -20 65 -20 C62 -15 59 -11 56 -8 C59 -8 61 -7 62 -6 C57 -3 52 -1 48 0Z', `url(#${k}w)`, { w: 0.8, c: inkG })}<path d="M46 -8 L58 -24 M49 -5 L62 -18 M50 -3 L60 -6" stroke="#a8a092" stroke-width=".7"/>`)}
    ${neck(0)}${neck(1)}
    ${bone('a-breathe', 8, 30, `
      ${ink('M-30 4 C-34 -10 -16 -18 4 -16 C24 -14 40 -12 50 -18 C54 -8 52 2 44 12 C34 24 10 28 -8 26 C-24 24 -32 16 -30 4Z', `url(#${k}b)`, { w: 1, c: inkG })}
      <path d="M-30.6 4 C-30 -4 -27 -9 -21 -12 C-20 -4 -23 4 -27 10Z" fill="${W}"/>
      ${scal([[-20, 12, 4], [-12, 16, 4], [-4, 18, 4], [4, 19, 4], [12, 19, 4], [-24, 6, 3.4], [-16, 9, 3.6], [20, 18, 3.6], [-6, 23, 3.6], [4, 24, 3.6], [14, 23, 3.4]])}
      <path d="M-26 14 C-14 24 10 26 30 18" stroke="#a8a092" stroke-width="1.2" fill="none" opacity=".6"/>
      <path d="M-14 -12 C-4 -16 10 -16 26 -13" stroke="#fff" stroke-width="2.2" fill="none" opacity=".9" stroke-linecap="round"/>
      ${bone('a-flap', -4, -10, `
        ${ink('M-6 -10 C10 -18 32 -16 46 -8 C47 -4 46 -1 44 1 C49 0 51 -2 52 -4 C50 4 40 10 30 12 C20 14 8 13 2 11 C-6 8 -8 2 -6 -10Z', `url(#${k}w)`, { w: 0.9, c: inkG })}
        ${scal([[2, -4, 4], [10, -6, 4], [18, -6.4, 4], [26, -5.6, 4], [34, -3.6, 3.6], [4, 3, 4], [12, 2, 4], [20, 2.4, 4], [28, 3.4, 3.6]], '#b8ae9c', 1)}
        ${[[16, 11, 46, -3], [22, 10.4, 50, -2.6], [28, 9, 53, -4]].map(([a, b, c, d]) => `${ink(`M${a} ${b - 1.6} Q${(a + c) / 2} ${(b + d) / 2 + 1} ${c} ${d} Q${(a + c) / 2 + 2} ${(b + d) / 2 + 5} ${a} ${b + 1.6}Z`, '#9a907e', { w: 0.6, c: inkG, dx: 0.3, dy: 0.4 })}<path d="M${a} ${b} Q${(a + c) / 2 + 1} ${(b + d) / 2 + 3} ${c} ${d}" stroke="#e6dfd2" stroke-width=".5" fill="none"/>`).join('')}
        <path d="M-4 -9 C10 -16 28 -15 40 -9" stroke="#fff" stroke-width="1.4" fill="none" opacity=".95" stroke-linecap="round"/>`)}`)}
    </g>`;
}

/** Spitz zulaufender Streifen (Fellzeichnung), Ansatz bei (x, y), Winkel a in Grad (0 = nach unten). */
const stripe = (x, y, a, l, w, c = '#9a4a1a', o = 0.85) => `<path transform="translate(${x} ${y}) rotate(${a})" d="M${-w / 2} 0 Q${f1(-w * 0.4)} ${f1(l * 0.5)} 0 ${l} Q${f1(w * 0.4)} ${f1(l * 0.5)} ${w / 2} 0Z" fill="${c}" opacity="${o}"/>`;

/** Mauz, die orange Schankkatze, liegt wie ein Brotlaib. o.oneEye: nur ein Auge offen. */
export function mauzRig({ oneEye = false } = {}) {
  const k = uid('mz');
  const F = `url(#${k}f)`, Hd = `url(#${k}h)`, C = `url(#${k}c)`, ink0 = '#3a1606';
  const catEye = (x, cls, open, s) => open ? bone(cls, x, -24, `
      ${ink(`M${x - 10} -23 Q${x - 2} -33 ${x + 10} -25.4 Q${x + 2} -15 ${x - 10} -23Z`, `url(#${k}e)`, { w: 0.9, c: ink0 })}
      <ellipse cx="${x + s}" cy="-24" rx="2.2" ry="7" fill="#140804"/>
      <ellipse cx="${x - 3}" cy="-27" rx="2.4" ry="1.8" fill="#fff"/><circle cx="${x + 3.6}" cy="-20.6" r=".9" fill="#fff" opacity=".85"/>
      <path d="M${x - 11} -22.6 Q${x - 2} -34.6 ${x + 11} -25.4" stroke="${ink0}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
      <path d="M${x - 9} -26 Q${x} -31 ${x + 9} -26.6 L${x + 9} -25 Q${x} -29 ${x - 9} -24Z" fill="#c8641e" opacity=".9"/>`)
    : pen(`M${x - 9} -23 Q${x} -18.4 ${x + 9} -23`, ink0, 1.8);
  const earP = (s, cls, notch) => bone(cls, s * 24, -40, `
    ${ink(`M${s * 40} -32 C${s * 40} -44 ${s * 37} -54 ${s * 33} -60 C${s * 26} -56 ${s * 17} -51 ${s * 11} -44 ${notch ? `L${s * 15} -48 L${s * 18} -49.6 L${s * 17} -46` : ''}Z`, F, { w: 1, c: ink0 })}
    <path d="M${s * 35} -35 C${s * 35} -44 ${s * 33.6} -50 ${s * 32} -54 C${s * 26} -51 ${s * 20} -47 ${s * 17} -43Z" fill="url(#${k}i)"/>
    <path d="M${s * 30} -42 q${s * -2} -3 ${s * -1} -7 M${s * 27} -43 q${s * -2} -2 ${s * -2} -5" stroke="#c06a68" stroke-width=".5" fill="none" opacity=".5"/>
    ${hair([[s * 35, -33, s * 34, -38, s * 30, -40, s * 24, -42]], { n: 14, len: 5, tones: ['#fff4e4', '#ffd8b8'], side: s, seed: 9 + s, w: 0.7, lean: 0.4, inset: 0.2 })}
    <path d="M${s * 33} -59 C${s * 26} -55 ${s * 18} -50 ${s * 12} -44" stroke="#ffd2a0" stroke-width="1.2" fill="none" opacity=".6" stroke-linecap="round"/>`);
  const whisk = (s, cls) => bone(cls, s * 12, -6, `<path d="M${s * 14} -8 Q${s * 40} -16 ${s * 64} -14 M${s * 15} -6 Q${s * 42} -8 ${s * 68} -4 M${s * 14} -4 Q${s * 38} 0 ${s * 60} 8" stroke="#fffaf0" stroke-width=".9" fill="none" opacity=".9" stroke-linecap="round"/>`);
  const tailSegC = (d, w, q) => q ? `<path d="${d}" stroke="${F}" stroke-width="${w}" fill="none" stroke-linecap="round"/><path d="${d}" stroke="#9a4a1a" stroke-width="${w}" fill="none" stroke-dasharray="2.6 5" opacity=".75"/><path d="${d}" stroke="#ffd2a0" stroke-width="1.4" fill="none" opacity=".45" transform="translate(-1.6 -1.6)" stroke-linecap="round"/>` : `<path d="${d}" stroke="${ink0}" stroke-width="${w + 2.2}" fill="none" stroke-linecap="round" transform="translate(.6 .8)"/>`;
  const tail = (q) => bone('a-tail s2', 56, 26, `
      ${tailSegC('M56 26 C68 30 78 26 82 16', 12, q)}
      ${bone('a-tail s3', 82, 16, `
        ${tailSegC('M82 16 C86 6 84 -4 78 -8', 10, q)}
        ${bone('a-tail s1', 78, -8, `${tailSegC('M78 -8 C74 -13 69 -12 67 -7', 8.4, q)}${q ? '<circle cx="67" cy="-7" r="3.4" fill="#9a4a1a" opacity=".8"/>' : ''}`)}`)}`);
  const pawF = (x) => `${tufts([[x - 15, 30, x - 14, 24, x - 6, 23, x, 23.6]], { n: 3, len: 2.6, fill: '#fff2e0', c: ink0, side: -1, seed: 3 })}
    ${ink(`M${x - 16} 34 C${x - 17} 26 ${x - 8} 23 ${x} 23.4 C${x + 9} 23 ${x + 17} 26 ${x + 16} 34 C${x + 8} 37 ${x - 8} 37 ${x - 16} 34Z`, C, { w: 1, c: ink0 })}
    <path d="M${x - 6} 35 v-4.6 M${x} 35.6 v-5 M${x + 6} 35 v-4.6" stroke="#a88a68" stroke-width="1" stroke-linecap="round"/>
    <path d="M${x - 11} 26.6 Q${x - 4} 23.6 ${x + 4} 24.6" stroke="#fff" stroke-width="1.4" fill="none" opacity=".8" stroke-linecap="round"/>`;
  const body = 'M-74 34 C-84 6 -58 -16 -26 -16 L26 -16 C60 -16 84 6 76 34Z';
  const head = 'M-40 -16 C-44 -38 -24 -50 0 -50 C24 -50 44 -38 40 -16 L48 -12 L41 -9 L46 -4 L38 -3 C32 4 18 8 0 8 C-18 8 -32 4 -38 -3 L-46 -4 L-41 -9 L-48 -12Z';
  return `<defs>${lin(`${k}f`, 0, 0, 0, 1, [[0, '#ffbd78'], [0.5, '#e8873e'], [1, '#a04c18']])}${rad(`${k}h`, 0.45, 0.3, 0.78, [[0, '#ffcf8e'], [0.55, '#ec8e46'], [1, '#a85420']])}${rad(`${k}e`, 0.5, 0.55, 0.6, [[0, '#fff9a0'], [0.55, '#d8e040'], [1, '#7a9a10']])}${lin(`${k}c`, 0, 0, 0, 1, [[0, '#fffaf2'], [1, '#e2c8a6']])}${rad(`${k}i`, 0.6, 0.7, 0.8, [[0, '#ffc0b0'], [1, '#d07870']])}${rad(`${k}ao`, 0.5, 0.5, 0.5, [[0, '#6a2a08', 0.38], [1, '#6a2a08', 0]])}</defs>
    ${shadow(4, 37, 92, 7)}
    ${tail(0)}${tail(1)}
    ${bone('a-breathe', 0, 34, `
      ${tufts([[-74, 34, -84, 6, -58, -16, -26, -16], [26, -16, 60, -16, 84, 6, 76, 34]], { n: 16, len: 3.2, fill: '#d0783a', c: ink0, side: -1, seed: 21, w: 1, lean: 1.8, t0: 0.1, t1: 0.9 })}
      ${ink(body, F, { w: 1.2, c: ink0, dx: 1, dy: 1.2 })}
      ${[[-66, 4, -40, 18], [-57, -5, -34, 20], [-46, -11, -26, 16], [64, 6, 40, 18], [54, -4, 34, 20], [43, -11, 26, 16], [72, 16, 50, 12]].map(([x, y, a, l]) => stripe(x, y, a, l, 4, '#9a4a1a', 0.6)).join('')}
      ${furFill(-50, 14, 18, 12, { n: 36, len: 3, angle: 100, tones: ['#a04c18', '#ffd2a0'], seed: 22, w: 0.7, o: 0.4 })}${furFill(50, 14, 18, 12, { n: 36, len: 3, angle: 80, tones: ['#a04c18', '#ffd2a0'], seed: 23, w: 0.7, o: 0.4 })}
      <path d="M-68 10 C-60 -6 -42 -13 -24 -14" stroke="#ffe0b0" stroke-width="2.4" fill="none" opacity=".55" stroke-linecap="round"/>
      <ellipse cx="0" cy="8" rx="44" ry="20" fill="url(#${k}ao)" opacity="1"/>
      ${tufts([[-26, 30, -28, 14, -16, 4, 0, 4], [0, 4, 16, 4, 28, 14, 26, 30]], { n: 12, len: 3.6, fill: '#fff4e4', c: '#b89a78', side: -1, seed: 24, w: 0.7 })}
      ${ink('M-28 34 C-32 14 -18 4 0 4 C18 4 32 14 28 34Z', C, { w: 0.8, c: '#8a6a4a' })}
      ${furFill(0, 20, 20, 10, { n: 30, len: 3, angle: 90, spread: 30, tones: ['#c8aa86', '#ffffff'], seed: 25, w: 0.7, o: 0.6 })}
      ${pawF(-22)}${pawF(22)}
      ${bone('a-head slow', 0, -4, `
        ${earP(-1, 'a-ear e2', true)}${earP(1, 'a-ear e1', false)}
        ${tufts([[-40, -16, -44, -38, -24, -50, 0, -50], [0, -50, 24, -50, 44, -38, 40, -16]], { n: 12, len: 3, fill: '#e08442', c: ink0, side: 1, seed: 26, w: 1, lean: 1.6, t0: 0.15, t1: 0.85 })}
        ${ink(head, Hd, { w: 1.2, c: ink0, dx: 1, dy: 1.2 })}
        ${[[0, -50, 0, 12, 5], [-8, -49, -12, 10, 4], [8, -49, 12, 10, 4], [-41, -20, -80, 11, 4], [-42, -13, -80, 9, 3.4], [41, -20, 80, 11, 4], [42, -13, 80, 9, 3.4]].map(([x, y, a, l, w]) => stripe(x, y, a, l, w)).join('')}
        ${furFill(0, -32, 26, 12, { n: 40, len: 2.6, angle: 270, spread: 30, tones: ['#a85420', '#ffe0b0'], seed: 27, w: 0.6, o: 0.35 })}
        <path d="M-31 -38 Q-20 -47 -6 -48.6" stroke="#ffe8c0" stroke-width="1.6" fill="none" opacity=".45" stroke-linecap="round"/>
        <ellipse cx="-27" cy="-10" rx="7" ry="3.6" fill="#ff7a6a" opacity=".25"/><ellipse cx="27" cy="-10" rx="7" ry="3.6" fill="#ff7a6a" opacity=".25"/>
        ${catEye(-17, 'a-blink b5', !oneEye, 0.6)}${catEye(17, 'a-blink b4', true, -0.6)}
        ${ink('M-17 -4 C-20 -12 -10 -16 0 -12 C10 -16 20 -12 17 -4 C14 3 -14 3 -17 -4Z', C, { w: 0.6, c: '#8a6a4a' })}
        <g fill="#8a6a4a"><circle cx="-10" cy="-7" r=".8"/><circle cx="-7" cy="-4.6" r=".8"/><circle cx="-12" cy="-4" r=".8"/><circle cx="10" cy="-7" r=".8"/><circle cx="7" cy="-4.6" r=".8"/><circle cx="12" cy="-4" r=".8"/></g>
        ${ink('M-4.6 -13 C-4.6 -15 4.6 -15 4.6 -13 C4.6 -10.6 1.6 -8.4 0 -8 C-1.6 -8.4 -4.6 -10.6 -4.6 -13Z', '#e07a74', { w: 0.6, c: '#6a2418' })}
        <ellipse cx="-1.6" cy="-13" rx="1.6" ry=".8" fill="#fff" opacity=".75"/>
        ${pen('M0 -8 V-5 M0 -5 Q-3.6 -1 -7.6 -3.6 M0 -5 Q3.6 -1 7.6 -3.6', '#6a3418', 1.1)}
        <path d="M-4 -1.6 Q0 1 4 -1.6" stroke="#c89a80" stroke-width=".8" fill="none"/>
        ${whisk(-1, 'a-whisk')}${whisk(1, 'a-whisk w2')}`)}`)}`;
}

// ---------- Kapitel 2: Krämerladen ----------

/** Glanzlicht als weicher Bogen. */
const gleam = (d, w = 1.2, o = 0.6, c = '#fff') => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" opacity="${o}" stroke-linecap="round"/>`;
/** Böse oder freche Braue. */
const brow = (x1, y1, x2, y2, w = 1.2) => pen(`M${x1} ${y1} L${x2} ${y2}`, '#1a0d08', w);
/** Aufziehschlüssel, dreht sich (a-key). (x, y) Ansatz im Rücken. */
const windKey = (x, y, s = 1) => `<path d="M${x} ${y} h${4 * s}" stroke="#6a5a3a" stroke-width="${2 * s}"/>${bone('a-key', x + 4 * s, y, `<g transform="translate(${x + 4 * s} ${y}) scale(${s})">${ink('M0 -1.4 L3 -1.4 C4 -7 12 -9 13 -3 C13.6 0 13.6 0 13 3 C12 9 4 7 3 1.4 L0 1.4Z', '#d8b04a', { w: 0.6, c: '#4a3410' })}<circle cx="9" cy="-3" r="1.6" fill="#4a3410"/><circle cx="9" cy="3" r="1.6" fill="#4a3410"/>${gleam('M5 -3 Q7 -6.6 11 -6.4', 0.8, 0.8, '#fff6c0')}</g>`)}`;

function motte() {
  const k = uid('mo');
  const wing = (s, cls, big) => bone(cls, s * 3, -6, `
    ${ink(big ? `M${s * 3} -8 C${s * 14} -30 ${s * 40} -34 ${s * 42} -18 C${s * 44} -6 ${s * 26} -2 ${s * 4} -2Z` : `M${s * 3} -2 C${s * 18} 0 ${s * 34} 6 ${s * 30} 18 C${s * 26} 26 ${s * 10} 16 ${s * 3} 4Z`, `url(#${k}w)`, { w: 0.7, c: '#3a2a1a' })}
    ${big ? `<path d="M${s * 6} -6 C${s * 18} -14 ${s * 30} -20 ${s * 40} -20 M${s * 8} -4 C${s * 20} -6 ${s * 32} -8 ${s * 40} -12" stroke="#8a765a" stroke-width=".6" fill="none" opacity=".7"/>
      <circle cx="${s * 28}" cy="-18" r="5.4" fill="#6a5238" opacity=".8"/><circle cx="${s * 28}" cy="-18" r="3.2" fill="#e8d8b0"/><circle cx="${s * 28}" cy="-18" r="1.6" fill="#3a2a1a"/>
      <path d="M${s * 40} -24 q${s * 3} 4 ${s * 1} 8 M${s * 36} -29 q${s * 3} 3 ${s * 2} 6" stroke="#5a4630" stroke-width="1" fill="none" opacity=".6"/>
      ${gleam(`M${s * 10} -16 Q${s * 20} -27 ${s * 34} -28`, 1, 0.5, '#fff8e8')}`
    : `<path d="M${s * 8} 2 C${s * 16} 6 ${s * 24} 10 ${s * 26} 16" stroke="#8a765a" stroke-width=".6" fill="none" opacity=".7"/><circle cx="${s * 22}" cy="10" r="3" fill="#6a5238" opacity=".7"/>`}`);
  const ant = (s, cls) => bone(cls, s * 2, -18, `<path d="M${s * 2} -18 Q${s * 6} -30 ${s * 14} -34" stroke="#5a4630" stroke-width="1" fill="none"/>${[0.3, 0.5, 0.7, 0.9].map((t) => { const x = s * (2 + 12 * t), y = -18 - 16 * t; return `<path d="M${f1(x)} ${f1(y)} l${s * 3} 1.6 M${f1(x)} ${f1(y)} l${s * -1} -3" stroke="#7a6448" stroke-width=".7"/>`; }).join('')}`);
  return `<defs>${lin(`${k}w`, 0, 0, 1, 1, [[0, '#e8dcc0'], [0.5, '#bba88a'], [1, '#7a6648']])}${rad(`${k}b`, 0.4, 0.3, 0.8, [[0, '#f0e4c8'], [1, '#8a7456']])}</defs>
    ${shadow(0, 30, 22, 3, 0.3)}
    ${bone('a-hover', 0, 0, `
      ${wing(-1, 'a-mflap', true)}${wing(1, 'a-mflap', true)}${wing(-1, 'a-mflap m2', false)}${wing(1, 'a-mflap m2', false)}
      ${tufts([[-5, 14, -7, 4, -6, -10, 0, -12], [0, -12, 6, -10, 7, 4, 5, 14]], { n: 12, len: 2.4, fill: '#c8b490', c: '#3a2a1a', side: 1, seed: 4, lean: 0.6 })}
      ${ink('M0 -12 C7 -12 8 4 5 14 C3 20 -3 20 -5 14 C-8 4 -7 -12 0 -12Z', `url(#${k}b)`, { w: 0.7, c: '#3a2a1a' })}
      <path d="M-5 4 Q0 6 5 4 M-5 9 Q0 11 5 9" stroke="#8a7456" stroke-width=".8" fill="none"/>
      ${ant(-1, 'a-sway s2')}${ant(1, 'a-sway s4')}
      ${tufts([[-7, -16, -6, -22, 6, -22, 7, -16]], { n: 7, len: 2.6, fill: '#f4ead4', c: '#3a2a1a', side: -1, seed: 5, lean: 0.3 })}
      ${ink('M-7 -15 C-8 -23 8 -23 7 -15 C6 -10 -6 -10 -7 -15Z', '#e8dcc0', { w: 0.6, c: '#3a2a1a' })}
      ${eye(-3.4, -16.4, 2.4, 2.6, 'a-blink b3')}${eye(3.4, -16.4, 2.4, 2.6, 'a-blink b3')}
      <path d="M-1.6 -11.8 Q0 -10.8 1.6 -11.8" stroke="#3a2a1a" stroke-width=".7" fill="none"/>`)}`;
}

function silberfischchen() {
  const k = uid('sf');
  const segs = [[0, -16, 9], [0, -8, 10], [0, 0, 9.6], [0, 8, 8.6], [0, 15, 7], [0, 21, 5.4], [0, 26, 3.8]];
  const legs = [-10, -4, 2].map((y, i) => leg2(`a-sway s${i + 1}`, -7, y, -16, y - 3, -22, y + 6, 1.6, '#6a7680', '#dfe8ee') + leg2(`a-sway s${i + 3}`, 7, y, 16, y - 3, 22, y + 6, 1.6, '#6a7680', '#dfe8ee')).join('');
  return `<defs>${lin(`${k}s`, 0, 0, 1, 0, [[0, '#5a6670'], [0.35, '#e8f0f6'], [0.55, '#b8c6d0'], [1, '#4a5660']])}</defs>
    ${shadow(0, 30, 18, 3, 0.35)}
    ${bone('a-scurry', 0, 0, `
      ${legs}
      ${bone('a-sway s3', 0, 26, `<path d="M0 27 Q-6 32 -14 31 M0 27 Q0 32 1 34 M0 27 Q6 32 14 31" stroke="#aab8c2" stroke-width=".9" fill="none" stroke-linecap="round"/>`)}
      ${ink('M0 -24 C10 -24 11 -12 10 0 C9 14 5 26 0 29 C-5 26 -9 14 -10 0 C-11 -12 -10 -24 0 -24Z', `url(#${k}s)`, { w: 0.7, c: '#22282e' })}
      <path d="${segs.map(([x, y, w]) => `M${-w} ${y} Q0 ${y + 2.4} ${w} ${y}`).join(' ')}" stroke="#4a5660" stroke-width=".8" fill="none"/>
      ${gleam('M-4 -20 Q-6 -4 -3 18', 1.6, 0.7)}${twinkle(-4, -10, 3, 'a-twinkle t2')}
      ${bone('a-sway s1', -3, -22, '<path d="M-3 -22 Q-12 -34 -26 -38" stroke="#8a98a2" stroke-width=".9" fill="none"/>')}${bone('a-sway s5', 3, -22, '<path d="M3 -22 Q12 -34 26 -38" stroke="#8a98a2" stroke-width=".9" fill="none"/>')}
      ${eye(-4, -18, 2, 2.2, 'a-blink b2')}${eye(4, -18, 2, 2.2, 'a-blink b2')}
      ${brow(-6.6, -22, -2.4, -20.6, 0.9)}${brow(6.6, -22, 2.4, -20.6, 0.9)}
      <path d="M-2.4 -14 Q0 -12 2.6 -14.6" stroke="#22282e" stroke-width=".8" fill="none"/>`)}`;
}

/** Aufzieh-Figur aus Blech. o.knight: Ritter mit Helm, Schild und Lanze. */
function tinFigure(k, knight) {
  const mc = knight ? ['#e8eef2', '#9aa6ae', '#4e5860'] : ['#d84a3a', '#a82a22', '#5a1410'];
  const coat = `url(#${k}c)`, metal = `url(#${k}m)`;
  const legs = knight ? '#8a969e' : '#2a3e7a';
  const helmet = knight
    ? `${bone('a-sway s5', 0, -38, `<path d="M0 -38 C-4 -48 -12 -52 -18 -50 C-12 -48 -8 -44 -6 -38Z" fill="#c0392b" stroke="#4a1410" stroke-width=".6"/><path d="M-3 -40 C-7 -46 -12 -48 -15 -48" stroke="#ff8a7a" stroke-width=".8" fill="none"/>`)}
      ${ink('M-9 -22 C-10 -34 -6 -40 0 -40 C6 -40 10 -34 9 -22 C6 -20 -6 -20 -9 -22Z', metal, { w: 0.8, c: '#22282e' })}
      <path d="M-8 -29 H8" stroke="#22282e" stroke-width="2.2"/><path d="M-7 -29 H7" stroke="#0c0e10" stroke-width="1.2"/>
      ${bone('a-blink b3', 0, -29, '<circle cx="-3" cy="-29" r=".9" fill="#ffd040"/><circle cx="3" cy="-29" r=".9" fill="#ffd040"/>')}
      <g fill="#4e5860"><circle cx="-6" cy="-24" r=".7"/><circle cx="6" cy="-24" r=".7"/><circle cx="0" cy="-37" r=".7"/></g>${gleam('M-6 -34 Q-4 -38 0 -38.6', 1.2, 0.8)}`
    : `${ink('M-8 -26 C-9 -33 -5 -36 0 -36 C5 -36 9 -33 8 -26 C7 -20 -7 -20 -8 -26Z', '#f4d8b8', { w: 0.7, c: '#4a2a1a' })}
      <ellipse cx="-5" cy="-24.6" rx="2" ry="1.3" fill="#e86a5a" opacity=".7"/><ellipse cx="5" cy="-24.6" rx="2" ry="1.3" fill="#e86a5a" opacity=".7"/>
      ${bone('a-blink b4', 0, -28, '<circle cx="-3" cy="-28" r="1.2" fill="#1a1008"/><circle cx="3" cy="-28" r="1.2" fill="#1a1008"/><circle cx="-3.3" cy="-28.4" r=".4" fill="#fff"/><circle cx="2.7" cy="-28.4" r=".4" fill="#fff"/>')}
      <path d="M-4 -24 Q-2 -22 0 -24 Q2 -22 4 -24" stroke="#3a2010" stroke-width="1.2" fill="none" stroke-linecap="round"/>
      ${ink('M-8 -34 L-7 -48 C-3 -50 3 -50 7 -48 L8 -34Z', '#1a1a2a', { w: 0.7, c: '#000' })}<path d="M-8 -36 H8" stroke="#d8b04a" stroke-width="1.6"/><circle cx="0" cy="-42" r="1.8" fill="#d8b04a"/>
      ${bone('a-sway s4', 0, -48, '<path d="M0 -48 C-2 -54 0 -58 3 -58 C4 -54 2 -51 0 -48Z" fill="#f4f0e8" stroke="#6a6a6a" stroke-width=".5"/>')}${gleam('M-5 -46 V-38', 1, 0.4)}`;
  const arm = knight
    ? bone('a-guard', -8, -14, `<path d="M-8 -14 L-14 -4" stroke="${mc[1]}" stroke-width="4" stroke-linecap="round"/>
        <path d="M-6 2 L-40 -30" stroke="#22282e" stroke-width="3.4" stroke-linecap="round"/><path d="M-6 2 L-40 -30" stroke="#c8a060" stroke-width="2" stroke-linecap="round"/><path d="M-40 -30 L-46 -38 L-36 -32Z" fill="#dfe6ea" stroke="#22282e" stroke-width=".6"/>
        ${ink('M-12 -10 L-20 -18 L-17 -6Z', '#9aa6ae', { w: 0.6, c: '#22282e' })}<circle cx="-14" cy="-4" r="2.4" fill="${mc[0]}" stroke="#22282e" stroke-width=".6"/>`)
    : bone('a-march', -8, -14, `<path d="M-8 -14 L-12 -2" stroke="#22282e" stroke-width="5" stroke-linecap="round"/><path d="M-8 -14 L-12 -2" stroke="${mc[1]}" stroke-width="3.4" stroke-linecap="round"/><circle cx="-12" cy="-1" r="2" fill="#f4d8b8" stroke="#4a2a1a" stroke-width=".5"/>
        <path d="M-12 -1 L-14 -30" stroke="#22282e" stroke-width="2.6" stroke-linecap="round"/><path d="M-12 -1 L-14 -30" stroke="#9aa6ae" stroke-width="1.4" stroke-linecap="round"/><path d="M-14 -30 L-14.6 -36" stroke="#dfe6ea" stroke-width="1"/>`);
  return `${shadow(0, 30, 20, 3.4)}
    ${ink('M-14 30 C-14 25 14 25 14 30 C14 33 -14 33 -14 30Z', '#5a8a3a', { w: 0.7, c: '#1a2a10' })}${gleam('M-10 27.6 Q0 26.4 10 27.6', 0.8, 0.5)}
    ${bone('a-march', 0, 28, `
      ${windKey(8, -6, knight ? 1.2 : 1)}
      <path d="M-4 0 V27 M4 0 V27" stroke="#22282e" stroke-width="5.4"/><path d="M-4 0 V27 M4 0 V27" stroke="${legs}" stroke-width="4"/>${knight ? '' : '<path d="M-4 0 V27" stroke="#fff" stroke-width=".8" opacity=".5"/>'}
      <path d="M-7 27 h6 M1 27 h6" stroke="#1a1a1a" stroke-width="3" stroke-linecap="round"/>
      ${ink('M-9 -18 C-11 -8 -10 0 -9 2 H9 C10 0 11 -8 9 -18 C6 -21 -6 -21 -9 -18Z', coat, { w: 0.8, c: '#22182a' })}
      ${knight ? '<path d="M-9 -8 H9 M-9 -2 H9" stroke="#4e5860" stroke-width=".8"/><g fill="#4e5860">' + [-6, 0, 6].map((x) => `<circle cx="${x}" cy="-13" r=".8"/>`).join('') + '</g>'
        : '<path d="M-8 -18 L8 0 M8 -18 L-8 0" stroke="#f4f0e8" stroke-width="1.6"/><g fill="#e8c050" stroke="#7a5a10" stroke-width=".3">' + [-12, -6, 0].map((y) => `<circle cx="0" cy="${y}" r="1"/>`).join('') + '</g><path d="M-9 0 H9" stroke="#1a1a1a" stroke-width="2"/>'}
      ${gleam('M-7 -16 Q-8.6 -8 -7.6 -1', 1.2, 0.5)}
      ${helmet}
      ${knight ? `${ink('M6 -16 C14 -16 17 -14 17 -6 C17 2 12 6 8 8 C6 4 6 -8 6 -16Z', '#2a4a8a', { w: 0.8, c: '#101a2a' })}<path d="M8 -10 L15 -10 M11.5 -15 V4" stroke="#e8c050" stroke-width="1.6"/>${gleam('M9 -14 Q14 -14 15.4 -10', 0.8, 0.5)}` : ''}
      ${arm}`)}`;
}
function aufziehsoldat() { const k = uid('as'); return `<defs>${lin(`${k}c`, 0, 0, 1, 0, [[0, '#8a1e18'], [0.4, '#e05040'], [1, '#6a1410']])}</defs><g transform="translate(0 6) scale(.84)">${tinFigure(k, false)}</g>`; }
function zinnritter() { const k = uid('zr'); return `<defs>${lin(`${k}c`, 0, 0, 1, 0, [[0, '#6a767e'], [0.35, '#eef4f6'], [0.6, '#aab6be'], [1, '#4e5860']])}${lin(`${k}m`, 0, 0, 1, 1, [[0, '#ffffff'], [0.4, '#b8c4cc'], [1, '#4e5860']])}</defs><g transform="translate(4 5) scale(.92)">${tinFigure(k, true)}</g>`; }

function wollknaeuel() {
  const k = uid('wk');
  const r = rnd(12);
  const wraps = Array.from({ length: 11 }, (_, i) => { const a = i * 33 + r() * 20; return `<ellipse cx="0" cy="0" rx="${f1(17 - (i % 3) * 2)}" ry="${f1(6 + r() * 6)}" transform="rotate(${f1(a)})" fill="none" stroke="${i % 2 ? '#e86a8a' : '#b83a5a'}" stroke-width="1.3"/>`; }).join('');
  return `<defs>${rad(`${k}b`, 0.38, 0.32, 0.8, [[0, '#ff9ab4'], [0.6, '#d84a72'], [1, '#7a1a3a']])}<clipPath id="${k}cl"><circle cx="0" cy="0" r="18"/></clipPath>${rad(`${k}sh`, 0.35, 0.3, 0.8, [[0, '#fff', 0.35], [0.5, '#fff', 0], [1, '#000', 0.35]])}</defs>
    ${shadow(0, 28, 22, 3.6)}
    <path d="M14 18 C24 26 30 18 38 24 C42 27 40 30 44 30" stroke="#3a0a1a" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M14 18 C24 26 30 18 38 24 C42 27 40 30 44 30" stroke="#e86a8a" stroke-width="1.4" fill="none" stroke-linecap="round"/>
    ${bone('a-hop', 0, 28, `
      <g transform="translate(0 8)">
      <circle r="19" fill="#3a0a1a" transform="translate(.8 1)"/><circle r="18.4" fill="url(#${k}b)" stroke="#3a0a1a" stroke-width=".8"/>
      ${bone('a-roll', 0, 0, `<g clip-path="url(#${k}cl)">${wraps}</g>`)}
      <circle r="18.4" fill="url(#${k}sh)" opacity="1"/>
      ${hair([[-17, -4, -14, -14, -4, -19, 6, -17]], { n: 14, len: 2, tones: ['#ffc0d0', '#b83a5a'], side: -1, seed: 3, w: 0.6, lean: 0.2, inset: 0.3 })}
      ${ink('M-9 -4 C-9 -9 -3 -9 -3 -4 C-3 0 -9 0 -9 -4Z M3 -4 C3 -9 9 -9 9 -4 C9 0 3 0 3 -4Z', '#fff8f0', { w: 0.6, c: '#3a0a1a' })}
      ${eye(-5.6, -3.6, 1.8, 2.2, 'a-blink b4')}${eye(5.4, -3.6, 1.8, 2.2, 'a-blink b4')}
      ${brow(-10, -10, -3, -8, 1.2)}${brow(10, -10, 3, -8, 1.2)}
      <path d="M-4 5 Q0 3 4 5" stroke="#3a0a1a" stroke-width="1" fill="none" stroke-linecap="round"/></g>`)}
    <path d="M-12 -8 L-22 -18" stroke="#b9c4cc" stroke-width="1.4" stroke-linecap="round"/><path d="M-11 -9 l2 -1" stroke="#b9c4cc" stroke-width="1"/>`;
}

function schlagfalle() {
  const k = uid('sl');
  const teeth = (y, dir) => `<path d="M-26 ${y} ${Array.from({ length: 13 }, (_, i) => `L${-24 + i * 4} ${y + dir * 4} L${-22 + i * 4} ${y}`).join(' ')}" fill="#dfe6ea" stroke="#2a2e32" stroke-width=".5" stroke-linejoin="round"/>`;
  return `<defs>${lin(`${k}t`, 0, 0, 0, 1, [[0, '#6a4426'], [1, '#3a2412']])}${lin(`${k}m`, 0, 0, 1, 1, [[0, '#f4f7f9'], [0.4, '#8a949c'], [1, '#2e363c']])}</defs>
    ${shadow(0, 28, 40, 5)}
    ${ink('M-36 10 L-30 -2 H32 L38 10 V24 H-36Z', `url(#${k}t)`, { w: 0.9, c: '#140a04' })}
    <path d="M-36 10 H38" stroke="#140a04" stroke-width=".9"/><path d="M-30 -1 H32" stroke="#c08a50" stroke-width=".8" opacity=".6"/>
    <path d="M-28 4 Q0 2 30 5 M-30 16 Q0 14 36 18 M-20 20 q10 -1 16 0" stroke="#1e1008" stroke-width=".6" fill="none" opacity=".7"/>
    <g fill="#2a2e32"><circle cx="-24" cy="3" r="1.4"/><circle cx="26" cy="3" r="1.4"/></g>
    ${teeth(2, -1)}
    ${ink('M-4 -1 L10 -6 L18 -1 L10 2Z', '#c86a3a', { w: 0.6, c: '#4a1a08' })}<path d="M2 -2 l10 -2 M4 0 l10 -2" stroke="#f0d0b0" stroke-width=".8"/>
    <path d="M-26 2 V-6 Q-26 -10 -22 -10 H22 Q26 -10 26 -6 V2" stroke="#1a1e22" stroke-width="3.6" fill="none"/>
    ${bone('a-trap', -26, 2, `<g>
      <path d="M-26 2 C-26 -14 -20 -26 -2 -26 C16 -26 26 -16 26 -6" stroke="#1a1e22" stroke-width="5" fill="none" stroke-linecap="round"/>
      <path d="M-26 2 C-26 -14 -20 -26 -2 -26 C16 -26 26 -16 26 -6" stroke="url(#${k}m)" stroke-width="3.2" fill="none" stroke-linecap="round"/>
      <g transform="translate(0 -25) scale(1 -1)">${teeth(0, -1)}</g>
      ${gleam('M-20 -14 Q-16 -23 -6 -24', 1, 0.9)}${twinkle(-14, -21, 3.4, 'a-twinkle t3')}</g>`)}
    <path d="M-20 -6 Q-30 -4 -32 -12 Q-30 -18 -24 -16" stroke="#2a2e32" stroke-width="1.6" fill="none"/>
    <circle cx="-26" cy="2" r="3" fill="#4e565d" stroke="#1a1e22" stroke-width=".6"/><circle cx="-26.6" cy="1.2" r="1" fill="#eef2f4"/>`;
}

function hofhahn() {
  const k = uid('hh');
  const sick = (d, c, w) => `<path d="${d}" stroke="#0a1410" stroke-width="${w + 1.6}" fill="none" stroke-linecap="round"/><path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round"/>`;
  return `<defs>${rad(`${k}b`, 0.35, 0.35, 0.8, [[0, '#ffb04a'], [0.5, '#d0601e'], [1, '#6a240a']])}${lin(`${k}t`, 0, 0, 1, 1, [[0, '#4aa080'], [0.5, '#1a4a50'], [1, '#0a1a20']])}${rad(`${k}c`, 0.4, 0.3, 0.8, [[0, '#ff6a5a'], [1, '#a81a1a']])}${lin(`${k}n`, 0, 0, 0, 1, [[0, '#ffd070'], [1, '#e08a20']])}</defs>
    ${shadow(0, 33, 52, 6)}
    <g stroke="#0e0a04" stroke-width="4.6" stroke-linecap="round" fill="none"><path d="M-6 16 L-8 31 M8 16 L10 31"/></g>
    <g stroke="#e8b030" stroke-width="3" stroke-linecap="round" fill="none"><path d="M-6 16 L-8 31 M8 16 L10 31 M-8 31 l-6 2 M-8 31 l3 2.6 M10 31 l-6 2 M10 31 l4 2.4 M-7 25 l3 1 M9 25 l3 1"/></g>
    ${bone('a-sway s5', 22, 0, `
      ${sick('M22 2 C34 -22 52 -30 62 -20 C66 -14 64 -6 58 -2', `url(#${k}t)`, 6)}
      ${sick('M22 6 C38 -10 56 -12 64 0 C66 6 62 12 56 12', `url(#${k}t)`, 5)}
      ${sick('M20 10 C36 2 50 6 54 18', '#1a3a3a', 4.4)}
      ${gleam('M30 -12 C40 -24 52 -26 58 -20', 1, 0.6, '#9af0d0')}`)}
    ${bone('a-crow', -14, -10, `
      ${tufts([[-24, 0, -28, -16, -30, -28, -20, -40], [-12, -36, -5, -30, -3, -16, -4, 0]], { n: 12, len: 3.6, fill: '#e8a040', c: '#2a1006', side: 1, seed: 9, lean: 1.4 })}
      ${ink('M-4 4 C-2 -18 -4 -32 -14 -40 C-22 -44 -30 -40 -30 -32 C-30 -24 -26 -10 -24 4Z', `url(#${k}n)`, { w: 1, c: '#2a1006' })}
      ${bone('a-sway s4', -18, -44, ink('M-28 -42 C-30 -48 -26 -50 -24 -46 C-24 -52 -18 -54 -18 -48 C-16 -54 -10 -52 -12 -46 C-8 -48 -6 -44 -10 -40 C-16 -40 -24 -40 -28 -42Z', `url(#${k}c)`, { w: 0.8, c: '#4a0808' }))}
      ${ink('M-30 -36 L-40 -33 L-30 -31Z', '#f0c040', { w: 0.7, c: '#4a3008' })}
      ${bone('a-beak', -30, -31, ink('M-30 -31 L-38 -29 L-30 -28Z', '#d89a20', { w: 0.6, c: '#4a3008' }))}
      ${bone('a-sway s2', -29, -28, ink('M-29 -28 C-32 -24 -31 -18 -27 -18 C-24 -20 -25 -26 -26 -28Z', `url(#${k}c)`, { w: 0.6, c: '#4a0808' }))}
      <ellipse cx="-21" cy="-30" rx="3.4" ry="3" fill="#e84a3a" opacity=".8"/>
      ${eye(-24, -35, 2, 2.2, 'a-blink b2', '#3a1a04', '#c08020')}
      ${brow(-28, -38.6, -20, -37.4, 1.3)}`)}
    ${bone('a-breathe', 0, 18, `
      ${tufts([[-22, -8, -26, 6, -16, 20, 4, 20], [4, 20, 20, 20, 28, 8, 24, -4]], { n: 16, len: 4, fill: '#b8501a', c: '#2a1006', side: -1, seed: 8, lean: 1.4, w: 0.8 })}
      ${ink('M-22 -8 C-26 6 -16 20 4 20 C20 20 28 8 24 -4 C20 -14 6 -16 -6 -16 C-14 -16 -20 -14 -22 -8Z', `url(#${k}b)`, { w: 1, c: '#2a1006' })}
      ${bone('a-flap', 0, -6, `${ink('M-4 -6 C6 -12 20 -8 24 2 C22 10 12 14 2 10 C-4 6 -6 0 -4 -6Z', '#8a3a12', { w: 0.8, c: '#2a1006' })}<path d="M2 2 Q12 6 22 2 M4 6 Q12 9 20 6 M8 -4 Q14 -2 18 2" stroke="#d87a3a" stroke-width=".8" fill="none"/>${gleam('M0 -6 Q10 -10 20 -4', 1, 0.6, '#ffd0a0')}`)}
      ${furFill(-10, 4, 8, 10, { n: 22, len: 3, angle: 100, tones: ['#ffd08a', '#8a3a12'], seed: 3, w: 0.7, o: 0.6 })}
      ${ink('M-25 -12 C-24 0 -14 6 -2 2 C-6 0 -6 -6 -4 -12 C-10 -8 -18 -8 -25 -12Z', `url(#${k}n)`, { w: 0.8, c: '#2a1006' })}<path d="M-20 -6 q2 6 6 7 M-14 -6 q1 5 5 6 M-9 -8 q0 5 4 6" stroke="#c87a20" stroke-width=".8" fill="none"/>`)}
`;
}

function wiegegewicht() {
  const k = uid('wg');
  return `<defs>${lin(`${k}g`, 0, 0, 1, 0, [[0, '#6a4410'], [0.3, '#f0c860'], [0.5, '#ffe6a0'], [0.75, '#c08a2a'], [1, '#5a3608']])}${lin(`${k}p`, 0, 0, 0, 1, [[0, '#ffe08a'], [1, '#a8741a']])}</defs>
    ${shadow(-38, 32, 26, 3.4, 0.35)}${shadow(16, 32, 34, 5)}
    ${bone('a-tilt', -38, 14, `
      <path d="M-38 -30 L-54 14 M-38 -30 L-22 14 M-38 -30 V14" stroke="#8a6a2a" stroke-width=".8"/>
      ${twinkle(-38, -30, 2.4)}
      ${ink('M-58 14 C-56 26 -20 26 -18 14Z', `url(#${k}p)`, { w: 0.9, c: '#3a2408' })}<ellipse cx="-38" cy="14" rx="20" ry="3" fill="#ffe8a0" stroke="#3a2408" stroke-width=".7"/>
      ${gleam('M-54 17 Q-46 22 -36 22', 1, 0.6)}
      <circle cx="-44" cy="12.6" r="2.4" fill="#c8b8a0" stroke="#3a2408" stroke-width=".5"/><circle cx="-36" cy="12.4" r="1.8" fill="#9a8870" stroke="#3a2408" stroke-width=".5"/>`)}
    ${bone('a-hop', 16, 32, `
      ${bone('a-sway s4', 16, -26, `<path d="M8 -24 C8 -36 24 -36 24 -24" stroke="#3a2408" stroke-width="5" fill="none"/><path d="M8 -24 C8 -36 24 -36 24 -24" stroke="url(#${k}p)" stroke-width="3" fill="none"/>`)}
      ${ink('M4 -24 H28 L30 -18 C44 -12 50 6 48 26 C48 32 -16 32 -16 26 C-18 6 -12 -12 2 -18Z', `url(#${k}g)`, { w: 1.2, c: '#3a2408' })}
      <path d="M-14 22 Q16 26 46 22" stroke="#7a5010" stroke-width="1" fill="none"/><path d="M-12 -4 Q16 -10 44 -4" stroke="#7a5010" stroke-width=".8" fill="none" opacity=".7"/>
      ${gleam('M-6 -4 Q-12 8 -10 22', 2.4, 0.6, '#fff8d0')}
      <g fill="#7a5010" opacity=".6"><circle cx="34" cy="16" r="1"/><circle cx="2" cy="20" r=".8"/><path d="M38 0 l3 2 l-1 1Z"/></g>
      ${ink('M4 0 C4 -6 12 -6 12 0 C12 5 4 5 4 0Z M20 0 C20 -6 28 -6 28 0 C28 5 20 5 20 0Z', '#fffaf0', { w: 0.7, c: '#3a2408' })}
      ${eye(8.6, 0.4, 2.2, 2.6, 'a-blink b5')}${eye(23.4, 0.4, 2.2, 2.6, 'a-blink b5')}
      ${brow(2, -8, 12, -4.4, 1.8)}${brow(30, -8, 20, -4.4, 1.8)}
      ${ink('M8 12 Q16 8 24 12 Q16 16 8 12Z', '#4a1a08', { w: 0.7, c: '#2a1004' })}<path d="M10 11.6 l2 1 l2 -1.4 l2 1.4 l2 -1.4 l2 1.4 l2 -1" stroke="#fff" stroke-width=".7" fill="none"/>
      <ellipse cx="0" cy="8" rx="3.4" ry="2" fill="#e8705a" opacity=".35"/><ellipse cx="32" cy="8" rx="3.4" ry="2" fill="#e8705a" opacity=".35"/>`)}
    ${bone('a-rise r2', -2, 30, '<path d="M-4 30 q-6 -2 -10 2 M36 30 q6 -2 10 2" stroke="#d8c8a8" stroke-width="1" fill="none" opacity=".6"/>')}`;
}

function wachhund() {
  const k = uid('wh');
  const tonesD = ['#5a3a20', '#a8784a', '#e0c090'];
  const earD = (s, cls) => bone(cls, s * 24, -36, `${tufts([[s * 24, -38, s * 38, -40, s * 44, -20, s * 40, -2]], { n: 9, len: 4, fill: '#6a4426', c: '#1e1006', side: s, seed: 30 + s, lean: 0.4, t0: 0.3 })}${ink(`M${s * 22} -40 C${s * 38} -44 ${s * 46} -24 ${s * 42} -4 C${s * 38} 2 ${s * 30} 0 ${s * 28} -8 C${s * 26} -18 ${s * 22} -28 ${s * 22} -40Z`, `url(#${k}e)`, { w: 1, c: '#1e1006' })}${hair([[s * 26, -36, s * 36, -36, s * 40, -20, s * 36, -6]], { n: 18, len: 5, tones: tonesD, side: -s, seed: 33 + s, w: 0.8, lean: 0.2, inset: 1 })}`);
  return `<defs>${rad(`${k}b`, 0.4, 0.3, 0.85, [[0, '#e8c48a'], [0.55, '#b8844a'], [1, '#6a4020']])}${rad(`${k}h`, 0.45, 0.3, 0.8, [[0, '#f0d09a'], [0.6, '#c08c50'], [1, '#6a4020']])}${lin(`${k}e`, 0, 0, 0, 1, [[0, '#7a4e2a'], [1, '#3a2210']])}${rad(`${k}n`, 0.35, 0.3, 0.7, [[0, '#6a5a5a'], [1, '#0e0808']])}</defs>
    ${shadow(0, 38, 90, 7)}
    ${bone('a-wag', 58, 14, `${tufts([[58, 14, 70, 6, 80, -6, 86, -18]], { n: 10, len: 4, fill: '#b8844a', c: '#1e1006', side: 1, seed: 40, lean: 0.6 })}${ink('M56 18 C70 10 80 -4 86 -18 C90 -14 88 -2 80 8 C72 16 64 22 58 24Z', `url(#${k}b)`, { w: 1, c: '#1e1006' })}`)}
    ${bone('a-breathe', 0, 36, `
      ${tufts([[-76, 36, -84, 10, -64, -12, -30, -16], [30, -16, 64, -12, 84, 10, 76, 36]], { n: 26, len: 5, fill: '#a8784a', c: '#1e1006', side: -1, seed: 41, lean: 1.2, w: 1.1, t0: 0.12, t1: 0.9 })}
      ${ink('M-76 36 C-84 10 -64 -12 -30 -16 L30 -16 C64 -12 84 10 76 36Z', `url(#${k}b)`, { w: 1.3, c: '#1e1006', dx: 1, dy: 1.3 })}
      ${furFill(-46, 14, 22, 14, { n: 50, len: 4, angle: 110, tones: tonesD, seed: 42, w: 0.8, o: 0.55 })}${furFill(46, 14, 22, 14, { n: 50, len: 4, angle: 70, tones: tonesD, seed: 43, w: 0.8, o: 0.55 })}
      ${gleam('M-70 14 C-62 -4 -46 -12 -28 -14', 2.6, 0.45, '#ffe6b8')}
      ${pen('M-62 34 C-70 20 -64 8 -50 6', '#5a3a20', 1.4)}${pen('M62 34 C70 20 64 8 50 6', '#5a3a20', 1.4)}
      ${tufts([[-26, 34, -32, 16, -24, -2, 0, -4], [0, -4, 24, -2, 32, 16, 26, 34]], { n: 14, len: 4, fill: '#e8cc98', c: '#1e1006', side: -1, seed: 48, lean: 0.9, w: 0.9 })}
      ${ink('M-26 36 C-32 16 -24 -4 0 -4 C24 -4 32 16 26 36Z', '#ecd2a0', { w: 1, c: '#1e1006' })}
      ${furFill(0, 14, 16, 14, { n: 40, len: 3.4, angle: 90, spread: 30, tones: ['#b8844a', '#fff4dc'], seed: 49, w: 0.7, o: 0.55 })}
      ${[-1, 1].map((s) => `${ink(`M${s * 16} 36 C${s * 14} 24 ${s * 16} 12 ${s * 24} 8 C${s * 34} 8 ${s * 40} 20 ${s * 40} 36Z`, `url(#${k}h)`, { w: 1, c: '#1e1006' })}${pen(`M${s * 22} 34 C${s * 21} 24 ${s * 22} 16 ${s * 26} 12`, '#8a5a30', 0.9)}`).join('')}
      ${[-1, 1].map((s) => `${tufts([[s * 40, 30, s * 40, 22, s * 26, 22, s * 20, 28]], { n: 4, len: 3, fill: '#e0c090', c: '#1e1006', side: s, seed: 44 + s })}${ink(`M${s * 18} 38 C${s * 16} 26 ${s * 42} 24 ${s * 42} 38Z`, `url(#${k}h)`, { w: 1, c: '#1e1006' })}<path d="M${s * 25} 38 v-5 M${s * 31} 38.4 v-6 M${s * 37} 38 v-5" stroke="#5a3a20" stroke-width="1.1" stroke-linecap="round"/><path d="M${s * 24} 38.4 l${s * -0.6} 1.6 M${s * 30} 38.6 l0 1.8 M${s * 36} 38.4 l${s * 0.6} 1.6" stroke="#f0e8d8" stroke-width="1"/>`).join('')}
      ${bone('a-head slow', 0, -6, `
        ${earD(-1, 'a-ear e2')}${earD(1, 'a-ear e1')}
        ${tufts([[-30, -10, -36, -34, -20, -50, 0, -50], [0, -50, 20, -50, 36, -34, 30, -10]], { n: 18, len: 4, fill: '#c89660', c: '#1e1006', side: 1, seed: 45, lean: 1.2, w: 1, t0: 0.1, t1: 0.9 })}
        ${ink('M-30 -10 C-36 -34 -20 -50 0 -50 C20 -50 36 -34 30 -10 C26 4 14 10 0 10 C-14 10 -26 4 -30 -10Z', `url(#${k}h)`, { w: 1.3, c: '#1e1006', dx: 1, dy: 1.2 })}
        ${furFill(0, -34, 22, 10, { n: 40, len: 3.4, angle: 280, spread: 35, tones: tonesD, seed: 46, w: 0.7, o: 0.5 })}
        ${ink('M-18 -6 C-22 -18 -8 -22 0 -18 C8 -22 22 -18 18 -6 C14 6 -14 6 -18 -6Z', '#f0dcb4', { w: 0.8, c: '#5a3a20' })}
        ${eye(-11, -26, 3, 3.4, 'a-blink b5', '#1a0e06', '#7a4a20')}${eye(11, -26, 3, 3.4, 'a-blink b4', '#1a0e06', '#7a4a20')}
        ${tufts([[-20, -30, -16, -34, -8, -34, -3, -31], [3, -31, 8, -34, 16, -34, 20, -30]], { n: 10, len: 4.6, fill: '#a8784a', c: '#1e1006', side: 1, seed: 47, lean: -0.2, w: 0.8 })}
        ${ink('M-8 -18 C-8 -24 8 -24 8 -18 C8 -13 3 -11 0 -11 C-3 -11 -8 -13 -8 -18Z', `url(#${k}n)`, { w: 0.8, c: '#000' })}
        <ellipse cx="-3" cy="-20" rx="2.4" ry="1.2" fill="#fff" opacity=".8"/><circle cx="-3" cy="-15" r="1" fill="#000"/><circle cx="3" cy="-15" r="1" fill="#000"/>
        ${pen('M0 -11 V-6 M0 -6 Q-6 0 -12 -4 M0 -6 Q6 0 12 -4', '#2a1408', 1.2)}
        <path d="M-9 -3 l1.4 3 l1.2 -2.6 M9 -3 l-1.4 3 l-1.2 -2.6" fill="#fff8ec" stroke="#5a3a20" stroke-width=".4"/>
        <g fill="#5a3a20"><circle cx="-12" cy="-9" r=".8"/><circle cx="-9" cy="-7" r=".8"/><circle cx="12" cy="-9" r=".8"/><circle cx="9" cy="-7" r=".8"/></g>
        ${bone('a-pend slow', 2, -3, ink('M-1 -3 C-2 2 0 6 3 6 C6 6 7 2 5 -3Z', '#e8707a', { w: 0.6, c: '#5a1a1a' }) + '<path d="M2 -1 V4" stroke="#b84a52" stroke-width=".6"/>')}
        ${ink('M-22 4 C-10 12 10 12 22 4 L22 9 C10 17 -10 17 -22 9Z', '#b8282a', { w: 0.9, c: '#3a0808' })}<g fill="#c0c8cc" stroke="#3a3a3a" stroke-width=".5">${[-16, -6, 6, 16].map((x) => `<circle cx="${x}" cy="${f1(9 + (x * x) / 120)}" r="1.4"/>`).join('')}</g>
        ${bone('a-pend', 0, 13, `${ink('M-5 13 H5 L4 22 C2 24 -2 24 -4 22Z', '#d8b04a', { w: 0.7, c: '#4a3410' })}${gleam('M-2.6 15 V20', 0.9, 0.7)}`)}`)}`)}`;
}

// ---------- Kapitel 3: Kanalisation ----------

/** Pfütze mit Glanz unter Figuren der Kanalisation. */
const puddle = (cx, cy, rx, ry) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#1a3a3a" opacity=".55"/><ellipse cx="${cx}" cy="${cy}" rx="${f1(rx * 0.8)}" ry="${f1(ry * 0.55)}" fill="#3a6a6a" opacity=".3"/>${bone('a-ripple', cx, cy, `<ellipse cx="${cx}" cy="${cy}" rx="${f1(rx * 0.5)}" ry="${f1(ry * 0.4)}" fill="none" stroke="#a8e0d8" stroke-width=".6" opacity=".6"/>`)}`;

function egel() {
  const k = uid('eg');
  const segs = [[0, 22, 9], [0, 12, 8.4], [0, 2, 7.6], [0, -8, 6.6], [0, -16, 5.6]];
  let chain = `${ink('M-6 -18 C-6 -26 6 -26 6 -18Z', `url(#${k}b)`, { w: 0.7, c: '#0e140a' })}
    <ellipse cx="0" cy="-23" rx="4.4" ry="2" fill="#3a0a0a" stroke="#0e140a" stroke-width=".6"/><path d="M-3 -23 l1 1 M0 -24 v1.4 M3 -23 l-1 1" stroke="#f0e0c8" stroke-width=".6"/>
    ${eye(-2.6, -18.4, 1.3, 1.5, 'a-blink b3', '#1a0a04', '#a08a20')}${eye(2.6, -18.4, 1.3, 1.5, 'a-blink b3', '#1a0a04', '#a08a20')}`;
  for (let i = segs.length - 1; i >= 0; i--) {
    const [x, y, r] = segs[i];
    chain = bone(`a-wiggle w${i}`, x, y + r * 0.6, `${ink(`M${-r} ${y} C${-r} ${y - r * 1.4} ${r} ${y - r * 1.4} ${r} ${y} C${r} ${y + r * 0.9} ${-r} ${y + r * 0.9} ${-r} ${y}Z`, `url(#${k}b)`, { w: 0.7, c: '#0e140a' })}<path d="M${f1(-r * 0.8)} ${f1(y - r * 0.2)} Q0 ${f1(y + r * 0.3)} ${f1(r * 0.8)} ${f1(y - r * 0.2)}" stroke="#a87a2a" stroke-width="1" fill="none" stroke-dasharray="1.4 1.6" opacity=".8"/>${gleam(`M${f1(-r * 0.6)} ${f1(y - r * 0.7)} Q${f1(-r * 0.2)} ${f1(y - r)} ${f1(r * 0.2)} ${f1(y - r)}`, 1, 0.6, '#d8f0c0')}${chain}`);
  }
  return `<defs>${rad(`${k}b`, 0.35, 0.3, 0.8, [[0, '#7a8a4a'], [0.6, '#3a4a22'], [1, '#141c0a']])}</defs>
    ${puddle(0, 29, 26, 4)}<g transform="translate(0 -6) scale(1.22)">${chain}</g>`;
}

function flusskrebs() {
  const k = uid('fk');
  const claw = (s, cls) => bone(cls, s * 8, -2, `<path d="M${s * 8} -2 L${s * 18} -10" stroke="#2a1208" stroke-width="5" stroke-linecap="round"/><path d="M${s * 8} -2 L${s * 18} -10" stroke="#8a4a22" stroke-width="3.4" stroke-linecap="round"/>
    ${ink(`M${s * 16} -10 C${s * 18} -24 ${s * 30} -28 ${s * 34} -22 C${s * 30} -20 ${s * 26} -18 ${s * 26} -14 C${s * 30} -14 ${s * 34} -12 ${s * 33} -8 C${s * 26} -4 ${s * 18} -4 ${s * 16} -10Z`, `url(#${k}c)`, { w: 0.8, c: '#2a1208' })}
    <g fill="#e8b070">${[0, 1, 2].map((i) => `<circle cx="${s * (20 + i * 3)}" cy="${-18 + i}" r=".7"/>`).join('')}</g>${gleam(`M${s * 19} -14 Q${s * 22} -22 ${s * 28} -24`, 0.9, 0.6)}`);
  const legs = [4, 8, 12].map((y, i) => leg2(`a-sway s${i + 1}`, -8, y, -18, y + 4, -22, y + 12, 1.6, '#5a2a12') + leg2(`a-sway s${i + 3}`, 8, y, 18, y + 4, 22, y + 12, 1.6, '#5a2a12')).join('');
  return `<defs>${rad(`${k}c`, 0.35, 0.3, 0.8, [[0, '#d8884a'], [0.6, '#8a4422'], [1, '#3a160a']])}</defs>
    ${puddle(0, 28, 30, 4)}
    ${legs}
    ${bone('a-sway s3', 0, 14, `${[[0, 14, 7], [0, 19, 6], [0, 23.4, 5]].map(([x, y, r]) => ink(`M${-r} ${y - 2} Q0 ${y - 4} ${r} ${y - 2} L${r - 1} ${y + 2} Q0 ${y + 3} ${-r + 1} ${y + 2}Z`, `url(#${k}c)`, { w: 0.6, c: '#2a1208' })).join('')}${ink('M-6 26 L0 31 L6 26 Z', '#a85a2a', { w: 0.6, c: '#2a1208' })}`)}
    ${bone('a-breathe', 0, 12, `${ink('M-9 12 C-12 0 -8 -12 0 -12 C8 -12 12 0 9 12 C6 15 -6 15 -9 12Z', `url(#${k}c)`, { w: 0.9, c: '#2a1208' })}
      <path d="M-8 2 Q0 5 8 2 M-6 -6 Q0 -4 6 -6" stroke="#3a160a" stroke-width=".7" fill="none"/><g fill="#f0b880" opacity=".6"><circle cx="-4" cy="6" r=".8"/><circle cx="4" cy="8" r=".8"/><circle cx="0" cy="-2" r=".7"/></g>${gleam('M-6 -6 Q-8 0 -6 8', 1.2, 0.5)}
      ${bone('a-sway s1', -3, -12, '<path d="M-3 -12 Q-14 -30 -34 -36" stroke="#5a2a12" stroke-width=".9" fill="none"/>')}${bone('a-sway s5', 3, -12, '<path d="M3 -12 Q14 -30 34 -36" stroke="#5a2a12" stroke-width=".9" fill="none"/>')}
      <path d="M-3 -11 L-5 -17 M3 -11 L5 -17" stroke="#2a1208" stroke-width="1.4"/>
      ${eye(-5, -18, 2.2, 2.4, 'a-blink b2')}${eye(5, -18, 2.2, 2.4, 'a-blink b2')}
      <path d="M-2 -8 l2 1.4 l2 -1.4" stroke="#2a1208" stroke-width=".8" fill="none"/>`)}
    ${claw(-1, 'a-raise')}${claw(1, 'a-raise r2')}`;
}

function schlammaal() {
  const k = uid('sa');
  const body = 'M-24 28 C-30 14 -14 6 -2 10 C12 14 18 2 12 -10 C8 -18 -2 -18 -6 -24 C-8 -30 0 -34 6 -32';
  return `<defs>${lin(`${k}b`, 0, 0, 1, 1, [[0, '#6a5a3a'], [0.5, '#3a3420'], [1, '#1a1a10']])}</defs>
    <ellipse cx="0" cy="28" rx="38" ry="6" fill="#2a2012"/><ellipse cx="-4" cy="27" rx="30" ry="4" fill="#4a3a22"/>
    ${bone('a-bubble', 18, 26, '<circle cx="18" cy="26" r="2" fill="#6a5a3a" stroke="#2a2012" stroke-width=".4"/>')}${bone('a-bubble u2', -28, 27, '<circle cx="-28" cy="27" r="1.6" fill="#6a5a3a" stroke="#2a2012" stroke-width=".4"/>')}
    ${bone('a-sway s1', -24, 28, `
      <path d="${body}" stroke="#0e0c06" stroke-width="13" fill="none" stroke-linecap="round"/><path d="${body}" stroke="url(#${k}b)" stroke-width="11" fill="none" stroke-linecap="round"/>
      <path d="${body}" stroke="#c8b880" stroke-width="1.6" fill="none" transform="translate(-2 -2.4)" opacity=".5" stroke-dasharray="10 6"/>
      <path d="M-14 8 q4 -6 8 -2 M10 -2 q6 -4 8 2" stroke="#8a6a3a" stroke-width="1.4" fill="none"/>
      ${bone('a-hiss', 4, -32, `
        ${ink('M-2 -32 C-2 -42 14 -44 18 -36 C20 -32 18 -28 12 -27 C6 -26 0 -27 -2 -32Z', `url(#${k}b)`, { w: 0.9, c: '#0e0c06' })}
        ${ink('M12 -31 L22 -33 L18 -28 Z', '#8a2a1a', { w: 0.6, c: '#0e0c06' })}<path d="M14 -31.6 l1 1.4 l1 -1.6 l1 1.4 l1 -1.6" stroke="#f0e8d0" stroke-width=".5" fill="none"/>
        ${eye(6, -36.6, 2.4, 2.2, 'a-blink b4', '#1a0a04', '#d8b020')}${brow(2.6, -40, 9.4, -38.6, 1.2)}
        ${gleam('M0 -37 Q4 -42 10 -42', 0.9, 0.6, '#f0e8b0')}
        <path d="M-1 -30 l-5 2 l5 1Z" fill="#5a4a2a" stroke="#0e0c06" stroke-width=".5"/>`)}`)}
    ${bone('a-drip d2', 2, 14, '<path d="M2 12 C4 16 4 18 2 18 C0 18 0 16 2 12Z" fill="#6a5a3a"/>')}`;
}

function wasserratte() {
  return `${puddle(4, 30, 34, 4)}<g transform="translate(0 12) scale(1.02)">${pipRig('wasserratte', { fur: ['#a8907a', '#5e4a3a', '#2a1e16'], cap: true, grin: true })}</g>`;
}

/** Schneckenhaus als Spirale. metal: mit Blechplatten und Nieten. */
function snailShell(k, x, y, r, metal) {
  const sp = `M${x} ${y} m-${f1(r * 0.1)} 0 a${f1(r * 0.2)} ${f1(r * 0.2)} 0 1 1 ${f1(r * 0.3)} ${f1(r * 0.1)} a${f1(r * 0.42)} ${f1(r * 0.42)} 0 1 1 ${f1(-r * 0.62)} ${f1(-r * 0.1)} a${f1(r * 0.66)} ${f1(r * 0.66)} 0 1 1 ${f1(r * 1.05)} ${f1(r * 0.2)}`;
  return `${ink(`M${x - r} ${y + r * 0.2} C${x - r} ${y - r * 1.1} ${x + r} ${y - r * 1.1} ${x + r} ${y + r * 0.1} C${x + r} ${y + r * 0.8} ${x + r * 0.3} ${y + r * 0.95} ${x - r * 0.3} ${y + r * 0.95} C${x - r * 0.8} ${y + r * 0.95} ${x - r} ${y + r * 0.6} ${x - r} ${y + r * 0.2}Z`, `url(#${k}s)`, { w: 1, c: '#1e1006' })}
    <path d="${sp}" stroke="${metal ? '#2a2e32' : '#5a2e12'}" stroke-width="${metal ? 2 : 1.4}" fill="none" stroke-linecap="round"/>
    ${metal ? `<g fill="#dfe6ea" stroke="#2a2e32" stroke-width=".5">${Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * Math.PI * 2; return `<circle cx="${f1(x + Math.cos(a) * r * 0.78)}" cy="${f1(y + Math.sin(a) * r * 0.72)}" r="1.3"/>`; }).join('')}</g><path d="M${x - r} ${y} H${x + r}" stroke="#2a2e32" stroke-width="1"/>` : `<path d="M${x - r * 0.6} ${y - r * 0.5} q${f1(r * 0.2)} ${f1(r * 0.3)} 0 ${f1(r * 0.6)} M${x + r * 0.5} ${y - r * 0.6} q${f1(r * 0.2)} ${f1(r * 0.4)} ${f1(r * 0.1)} ${f1(r * 0.8)}" stroke="#e8b880" stroke-width=".8" fill="none" opacity=".6"/>`}
    ${gleam(`M${x - r * 0.7} ${y - r * 0.3} Q${x - r * 0.5} ${y - r * 0.8} ${x} ${y - r * 0.86}`, 1.6, 0.6)}`;
}
function snail(k, metal) {
  return `${shadow(0, 30, 34, 3.6)}
    <path d="M30 29 H46" stroke="#b8e8e0" stroke-width="3" opacity=".35" stroke-linecap="round"/><path d="M32 28.4 H44" stroke="#fff" stroke-width=".7" opacity=".6"/>
    ${bone('a-crawl', -16, 29, `
      ${ink('M-26 29 C-30 20 -26 10 -22 2 C-20 -6 -10 -8 -8 2 C-6 12 0 20 30 22 C36 24 36 29 30 29Z', `url(#${k}b)`, { w: 0.9, c: '#2a1a10' })}
      <g fill="#8a6a4a" opacity=".6">${[[-18, 22], [-8, 24], [4, 25], [16, 25], [-22, 12]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r=".9"/>`).join('')}</g>
      ${gleam('M-24 20 Q-24 8 -20 2', 1.2, 0.6)}
      ${snailShell(k, 10, 2, 20, metal)}
      ${bone('a-sway s2', -16, -2, `<path d="M-16 -2 Q-20 -14 -24 -22" stroke="#2a1a10" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M-16 -2 Q-20 -14 -24 -22" stroke="#c8a888" stroke-width="2" fill="none" stroke-linecap="round"/>${eye(-24, -24, 2.6, 2.8, 'a-blink b3')}`)}
      ${bone('a-sway s4', -12, -2, `<path d="M-12 -2 Q-10 -14 -12 -22" stroke="#2a1a10" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M-12 -2 Q-10 -14 -12 -22" stroke="#c8a888" stroke-width="2" fill="none" stroke-linecap="round"/>${eye(-12, -24, 2.6, 2.8, 'a-blink b3')}`)}
      ${metal ? `${brow(-27, -29, -21, -27, 1.2)}${brow(-9, -29, -15, -27, 1.2)}` : ''}
      <path d="M-26 8 Q-22 ${metal ? 6 : 11} -18 8" stroke="#2a1a10" stroke-width=".9" fill="none" stroke-linecap="round"/>
      <ellipse cx="-20" cy="10" rx="2" ry="1.2" fill="#e88a80" opacity=".4"/>`)}`;
}
function schnecke() { const k = uid('sn'); return `<defs>${rad(`${k}b`, 0.35, 0.3, 0.8, [[0, '#e8d0b0'], [0.6, '#b8987a'], [1, '#6a4e3a']])}${rad(`${k}s`, 0.35, 0.3, 0.85, [[0, '#f0a860'], [0.55, '#b0602a'], [1, '#4a200a']])}</defs>${snail(k, false)}`; }
function panzerschnecke() { const k = uid('ps'); return `<defs>${rad(`${k}b`, 0.35, 0.3, 0.8, [[0, '#c8c0a0'], [0.6, '#8a826a'], [1, '#4a4436']])}${rad(`${k}s`, 0.35, 0.3, 0.85, [[0, '#f4f8fa'], [0.45, '#9aa6ae'], [1, '#2e363c']])}</defs>${snail(k, true)}`; }

function krebs() {
  const k = uid('kb');
  const claw = (s, cls) => bone(cls, s * 22, -4, `
    <path d="M${s * 22} -4 L${s * 36} -16 L${s * 42} -30" stroke="#2a0a04" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M${s * 22} -4 L${s * 36} -16 L${s * 42} -30" stroke="#c84a2a" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    ${ink(`M${s * 38} -28 C${s * 30} -40 ${s * 36} -54 ${s * 50} -54 C${s * 60} -54 ${s * 66} -44 ${s * 64} -34 C${s * 62} -28 ${s * 52} -24 ${s * 44} -24Z`, `url(#${k}c)`, { w: 1, c: '#2a0a04' })}
    ${bone(`a-pinch${s > 0 ? ' p2' : ''}`, s * 52, -40, ink(`M${s * 52} -40 C${s * 58} -48 ${s * 68} -50 ${s * 70} -42 C${s * 66} -42 ${s * 62} -40 ${s * 58} -36Z`, `url(#${k}c)`, { w: 0.9, c: '#2a0a04' }))}
    <g fill="#ffd0a0" opacity=".8">${[[44, -46], [48, -50], [54, -48], [42, -38]].map(([x, y]) => `<circle cx="${s * x}" cy="${y}" r="1.2"/>`).join('')}</g>${gleam(`M${s * 40} -36 Q${s * 40} -48 ${s * 50} -51`, 1.4, 0.6)}`);
  const legs = [0, 6, 12].map((y, i) => leg2(`a-sway s${i + 1}`, -22, y + 4, -40, y - 2, -50, y + 22, 3, '#a83a1e', '#ff9a70') + leg2(`a-sway s${i + 3}`, 22, y + 4, 40, y - 2, 50, y + 22, 3, '#a83a1e', '#ff9a70')).join('');
  return `<defs>${rad(`${k}c`, 0.38, 0.3, 0.85, [[0, '#ff9a5a'], [0.55, '#c8401e'], [1, '#5a1408']])}</defs>
    ${puddle(0, 31, 60, 6)}
    ${legs}
    ${bone('a-breathe', 0, 20, `
      ${ink('M-30 8 C-34 -8 -20 -18 0 -18 C20 -18 34 -8 30 8 C26 20 12 24 0 24 C-12 24 -26 20 -30 8Z', `url(#${k}c)`, { w: 1.2, c: '#2a0a04' })}
      <g fill="#ffc090" opacity=".7">${[[-20, -6, 1.6], [-12, -12, 1.4], [12, -12, 1.4], [20, -6, 1.6], [-22, 6, 1.2], [22, 6, 1.2], [0, -14, 1]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>
      <path d="M-24 12 Q0 20 24 12" stroke="#5a1408" stroke-width="1" fill="none"/>${gleam('M-24 -4 Q-18 -14 -4 -16', 2, 0.5)}
      <path d="M-6 -16 L-8 -26 M6 -16 L8 -26" stroke="#2a0a04" stroke-width="2.6"/><path d="M-6 -16 L-8 -26 M6 -16 L8 -26" stroke="#c84a2a" stroke-width="1.4"/>
      ${eye(-8, -28, 3, 3.2, 'a-blink b2')}${eye(8, -28, 3, 3.2, 'a-blink b4')}${brow(-12, -34, -5, -31, 1.4)}${brow(12, -34, 5, -31, 1.4)}
      ${pen('M-8 4 Q0 0 8 4', '#2a0a04', 1.2)}<path d="M-5 3 l1 2 l1 -2 M3 3 l1 2 l1 -2" stroke="#fff" stroke-width=".6" fill="none"/>
      ${bone('a-rise r1', 0, 0, '<circle cx="2" cy="-2" r="2" fill="none" stroke="#c8f0f0" stroke-width=".6"/><circle cx="-2" cy="-6" r="1.4" fill="none" stroke="#c8f0f0" stroke-width=".5"/>')}`)}
    ${claw(-1, 'a-raise')}${claw(1, 'a-raise r2')}`;
}

function aalknoten() {
  const k = uid('ak');
  const A = 'M-60 26 C-40 26 -30 -10 0 -10 C24 -10 28 22 6 22 C-14 22 -10 -14 14 -24 C28 -30 40 -28 48 -36';
  const B = 'M60 28 C40 28 34 -4 10 -4 C-14 -4 -22 26 -2 26 C18 26 14 -12 -10 -22 C-24 -28 -36 -28 -46 -36';
  const eel = (d, g, w) => `<path d="${d}" stroke="#0a0c06" stroke-width="${w + 2}" fill="none" stroke-linecap="round"/><path d="${d}" stroke="url(#${g})" stroke-width="${w}" fill="none" stroke-linecap="round"/><path d="${d}" stroke="#e8f0c0" stroke-width="1.2" fill="none" opacity=".35" transform="translate(-1 -2)" stroke-dasharray="14 8"/>`;
  const head = (x, y, s, g, cls, b) => bone(cls, x, y, `<g transform="translate(${x} ${y}) scale(1.4) translate(${-x} ${-y})">${ink(`M${x} ${y + 4} C${x + s * 4} ${y - 4} ${x + s * 14} ${y - 6} ${x + s * 20} ${y - 1} C${x + s * 16} ${y + 3} ${x + s * 8} ${y + 6} ${x} ${y + 4}Z`, `url(#${g})`, { w: 0.9, c: '#0a0c06' })}${ink(`M${x + s * 14} ${y} L${x + s * 22} ${y + 2} L${x + s * 14} ${y + 3}Z`, '#7a1a10', { w: 0.5, c: '#0a0c06' })}${eye(x + s * 10, y - 1.6, 2, 1.8, b, '#1a0a04', '#d8c030')}${brow(x + s * 7, y - 5, x + s * 13, y - 3.6, 1)}</g>`);
  return `<defs>${lin(`${k}a`, 0, 0, 0, 1, [[0, '#8a9a4a'], [0.6, '#4a5a22'], [1, '#1a220a']])}${lin(`${k}b`, 0, 0, 0, 1, [[0, '#7a8aa0'], [0.6, '#3a4a5e'], [1, '#141a24']])}<clipPath id="${k}c1"><rect x="-72" y="-56" width="144" height="40"/></clipPath><clipPath id="${k}c2"><rect x="-72" y="-16" width="144" height="56"/></clipPath></defs>
    ${puddle(0, 32, 64, 5)}
    ${bone('a-sway s5', 0, 30, `
      ${eel(A, `${k}a`, 9)}
      <g clip-path="url(#${k}c2)">${eel(B, `${k}b`, 9)}</g>
      <g clip-path="url(#${k}c1)">${eel(B, `${k}b`, 9)}</g>
      <g clip-path="url(#${k}c1)"><path d="M-30 -2 C-24 -9 -12 -11 0 -10 C10 -10 18 -6 22 2" stroke="#0a0c06" stroke-width="11" fill="none"/><path d="M-30 -2 C-24 -9 -12 -11 0 -10 C10 -10 18 -6 22 2" stroke="url(#${k}a)" stroke-width="9" fill="none"/></g>
      ${head(44, -34, 1, `${k}a`, 'a-bite', 'a-blink b2')}${head(-42, -34, -1, `${k}b`, 'a-bite b2', 'a-blink b5')}`)}`;
}

function kroete() {
  const k = uid('kr');
  const wart = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#6a7a3a" stroke="#2a3010" stroke-width=".5"/><circle cx="${f1(x - r * 0.3)}" cy="${f1(y - r * 0.3)}" r="${f1(r * 0.35)}" fill="#c8d890" opacity=".7"/>`;
  const r = rnd(5);
  const warts = Array.from({ length: 22 }, () => { const a = r() * Math.PI * 2, q = Math.sqrt(r()); return wart(f1(Math.cos(a) * 60 * q), f1(6 + Math.sin(a) * 18 * q), f1(1.2 + r() * 1.8)); }).join('');
  const foot = (s) => `${ink(`M${s * 34} 30 C${s * 30} 20 ${s * 44} 18 ${s * 46} 28 L${s * 54} 34 L${s * 46} 33 L${s * 46} 37 L${s * 40} 34 L${s * 36} 38 Z`, `url(#${k}s)`, { w: 1, c: '#1a200a' })}<g fill="#e8e0b0">${[[54, 34], [46, 37], [36, 38]].map(([x, y]) => `<circle cx="${s * x}" cy="${y}" r="1.4"/>`).join('')}</g>`;
  return `<defs>${rad(`${k}s`, 0.4, 0.3, 0.85, [[0, '#a8b860'], [0.55, '#5e7030'], [1, '#232c0e']])}${rad(`${k}e`, 0.45, 0.4, 0.6, [[0, '#ffe890'], [0.6, '#e0a020'], [1, '#8a5008']])}${rad(`${k}g`, 0.4, 0.3, 0.8, [[0, '#f4e8b8'], [1, '#c0a870']])}${lin(`${k}k`, 0, 0, 0, 1, [[0, '#ffe08a'], [0.5, '#d8a02a'], [1, '#8a5a10']])}</defs>
    ${ink('M-88 38 C-86 26 -60 22 -30 24 L30 24 C60 22 88 26 88 38Z', '#4a4a44', { w: 1, c: '#1a1a16' })}${gleam('M-80 30 Q-60 26 -30 26', 1.4, 0.3)}
    ${bone('a-breathe slow', 0, 36, `
      ${ink('M-66 30 C-78 6 -60 -22 -30 -26 C-16 -40 16 -40 30 -26 C60 -22 78 6 66 30 C40 38 -40 38 -66 30Z', `url(#${k}s)`, { w: 1.4, c: '#1a200a', dx: 1.2, dy: 1.4 })}
      ${warts}
      ${gleam('M-60 2 C-56 -12 -44 -20 -30 -22', 2.6, 0.4, '#e8f0b0')}
      ${bone('a-sac', 0, 18, `${ink('M-26 18 C-28 30 28 30 26 18 C18 12 -18 12 -26 18Z', `url(#${k}g)`, { w: 1, c: '#3a3010' })}<path d="M-18 22 Q0 25 18 22 M-12 26 Q0 28 12 26" stroke="#a8905a" stroke-width=".8" fill="none"/>${gleam('M-18 18 Q-6 16 4 17', 1.4, 0.6)}`)}
      ${pen('M-44 12 C-24 20 24 20 44 12', '#1a200a', 1.8)}
      ${[-1, 1].map((s) => `${ink(`M${s * 12} -24 C${s * 10} -40 ${s * 38} -40 ${s * 36} -22 C${s * 34} -14 ${s * 14} -14 ${s * 12} -24Z`, `url(#${k}s)`, { w: 1, c: '#1a200a' })}${bone(`a-blink b${s > 0 ? 4 : 5}`, s * 24, -26, `<ellipse cx="${s * 24}" cy="-26" rx="8" ry="6.4" fill="url(#${k}e)" stroke="#3a2008" stroke-width=".8"/><rect x="${s * 24 - 5}" y="-27.4" width="10" height="2.8" rx="1.4" fill="#140a02"/><ellipse cx="${s * 24 - 3}" cy="-29" rx="2" ry="1.2" fill="#fff"/>`)}<path d="M${s * 15} -29 C${s * 18} -34 ${s * 30} -34 ${s * 33} -28" stroke="#3a4418" stroke-width="3.4" fill="none" stroke-linecap="round"/>`).join('')}
      <g transform="rotate(-8 6 -40)">${ink('M-12 -36 L-14 -46 L-9 -42 L-6 -50 L-2 -43 L2 -51 L5 -43 L10 -50 L12 -42 L17 -46 L15 -36 C8 -33 -6 -33 -12 -36Z', `url(#${k}k)`, { w: 0.8, c: '#4a2a08' })}<path d="M-12 -37 C-6 -34 8 -34 15 -37" stroke="#c0392b" stroke-width="2"/><circle cx="1.6" cy="-40" r="1.6" fill="#3a8ad0" stroke="#1a2a4a" stroke-width=".4"/>${twinkle(-10, -46, 2.4, 'a-twinkle t2')}</g>
      <g fill="#1a200a"><ellipse cx="-4" cy="-6" rx="1.2" ry=".7"/><ellipse cx="4" cy="-6" rx="1.2" ry=".7"/></g>
      ${foot(-1)}${foot(1)}`)}`;
}

const ENEMIES = { kakerlake, kellerspinne, mausefalle, holzwurm, weinfliegen, 'alte-kellerspinne': alteKellerspinne, fassspinne, gans, mauz: () => `<g transform="translate(0 3) scale(.94)">${mauzRig()}</g>`,
  motte, silberfischchen, aufziehsoldat, wollknaeuel, schlagfalle, zinnritter, hofhahn, wiegegewicht, wachhund,
  egel, flusskrebs, schlammaal, wasserratte, schnecke, panzerschnecke, krebs, aalknoten, kroete,
};

/**
 * Tinte für ganze Figuren: Flächen mit Verlauf bekommen eine dunkle, versetzte Kopie (kräftige Schattenseite)
 * und eine feine Kontur. Flächen mit opacity, transform oder Kontur bleiben unberührt.
 */
export const inkify = (s, w = 0.8, c = '#1a0d08', solid = false) => s.replace(solid ? /<(path|ellipse|circle|rect)((?:(?!\/>)[^>])*?) fill="(?:url\(#[^)]+\)|#[0-9a-f]{6})"((?:(?!\/>)[^>])*)\/>/g : /<(path|ellipse|circle|rect)((?:(?!\/>)[^>])*?) fill="url\(#[^)]+\)"((?:(?!\/>)[^>])*)\/>/g, (m, tag, a, b) => (/opacity|transform|stroke=|filter|clip-path/.test(a + b) || (solid && /fill="#[01]/.test(m)) ? m
  : `<${tag}${a} fill="${c}"${b} transform="translate(${f1(w * 0.8)} ${f1(w)})"/>${m.slice(0, -2)} stroke="${c}" stroke-width="${w}" stroke-linejoin="round"/>`));

/** Gegner als Bild. Breite Wächter bekommen ein breiteres Bild. */
export function enemy(id, width = 1) {
  if (portraits.has(id)) return printSprite(...portraits.get(id),`enemy-art w${width}`);
  const box = width === 3 ? '-96 -60 192 100' : width === 2 ? '-72 -56 144 92' : '-48 -46 96 78';
  return svg(box, ENEMIES[id] ? inkify(ENEMIES[id](), width > 1 ? 1.1 : 0.8) : '<circle r="20" fill="#888"/>', `enemy-art w${width}`);
}

// ---------- Bausteine für Szenen (360 × 200) ----------

/** Dunkler Rand um die Szene. */
export const vignette = (k, o = 0.75) => (LITE ? '' : `<defs>${rad(`${k}vg`, 0.5, 0.48, 0.72, [[0.55, '#0c0604', 0], [1, '#0c0604', o]])}</defs><rect width="360" height="200" fill="url(#${k}vg)" opacity="1"/>`);

/** Warmer Lichthof einer Lichtquelle, flackert leicht. */
export const lightPool = (k, x, y, r, color = '#ffc46a', o = 0.5, cls = 'a-glow slow') => `<defs>${rad(`${k}lp`, 0.5, 0.5, 0.5, [[0, color, o], [0.45, color, o * 0.35], [1, color, 0]])}</defs>${bone(cls, x, y, `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#${k}lp)" opacity="1"/>`)}`;

/** Bretterwand: Bretter in wechselnden Tönen, abgestoßene Kanten, Astlöcher mit Ringen, Nägel, Maserung als Textur. */
export function plankWall(k, y0, y1, { top = '#2a180c', bottom = '#5a3820', seed = 3, step = 30, x0 = 0, x1 = 360 } = {}) {
  const r = rnd(seed);
  let boards = '', grain = '', knots = '', chips = '', nails = '';
  for (let x = x0; x < x1; x += step) {
    const w = Math.min(step, x1 - x) - 1.5, t = r();
    boards += `<rect x="${x}" y="${y0}" width="${w}" height="${y1 - y0}" fill="${t > 0.5 ? '#000' : '#ffd8a0'}" opacity="${f1(t > 0.5 ? (t - 0.5) * 0.4 : t * 0.08)}"/>`;
    boards += `<path d="M${f1(x + 1)} ${y0} V${y1}" stroke="#ffd8a0" stroke-width="1" opacity=".12"/>`;
    for (let g = 0; g < 2; g++) { const gx = f1(x + 4 + r() * (w - 8)); grain += `M${gx} ${y0} C${f1(gx + (r() - 0.5) * 6)} ${f1(y0 + (y1 - y0) * 0.3)} ${f1(gx + (r() - 0.5) * 6)} ${f1(y0 + (y1 - y0) * 0.7)} ${f1(gx + (r() - 0.5) * 4)} ${y1} `; }
    if (r() > 0.5) {
      const kx = f1(x + 5 + r() * (w - 10)), ky = f1(y0 + 16 + r() * (y1 - y0 - 32)), kr = f1(1.6 + r() * 1.8);
      knots += `<ellipse cx="${kx}" cy="${ky}" rx="${kr}" ry="${f1(kr * 1.6)}" fill="#1a0d06" opacity=".75"/><ellipse cx="${kx}" cy="${ky}" rx="${f1(kr + 1.6)}" ry="${f1(kr * 1.6 + 3)}" fill="none" stroke="#1a0d06" stroke-width=".6" opacity=".45"/><ellipse cx="${kx}" cy="${ky}" rx="${f1(kr + 3.2)}" ry="${f1(kr * 1.6 + 6.4)}" fill="none" stroke="#1a0d06" stroke-width=".5" opacity=".25"/><path d="M${f1(kx - kr * 0.6)} ${f1(ky - kr)} q-.6 ${f1(kr)} 0 ${f1(kr * 1.8)}" stroke="#ffd8a0" stroke-width=".6" fill="none" opacity=".25"/>`;
    }
    if (r() > 0.6) { const cy = r() > 0.5 ? y0 : y1 - 4, cx = x + (r() > 0.5 ? 0 : w - 4); chips += `<path d="M${f1(cx)} ${f1(cy)} l4 ${cy === y0 ? 0 : 4} l-2 ${cy === y0 ? 3 : -3}Z" fill="#0e0704" opacity=".7"/>`; }
    nails += `<circle cx="${f1(x + w / 2)}" cy="${f1(y0 + 8)}" r="1.1" fill="#1a1412"/><circle cx="${f1(x + w / 2 - 0.3)}" cy="${f1(y0 + 7.7)}" r=".4" fill="#a89a8a" opacity=".7"/>`;
  }
  return `<defs>${lin(`${k}pw`, 0, 0, 0, 1, [[0, top], [1, bottom]])}${lin(`${k}pa`, 0, 0, 0, 1, [[0, '#000', 0], [1, '#000', 0.45]])}</defs>
    <rect x="${x0}" y="${y0}" width="${x1 - x0}" height="${y1 - y0}" fill="url(#${k}pw)"/>${boards}
    ${tex(k, 'woodv', x0, y0, x1 - x0, y1 - y0, 0.6)}
    <path d="${grain}" stroke="#1a0e06" stroke-width=".6" fill="none" opacity=".35"/>
    ${knots}${chips}
    <path d="${Array.from({ length: Math.ceil((x1 - x0) / step) }, (_, i) => `M${x0 + i * step - 0.8} ${y0} V${y1}`).join(' ')}" stroke="#120904" stroke-width="1.8" opacity=".8"/>
    ${nails}
    <rect x="${x0}" y="${f1(y1 - 26)}" width="${x1 - x0}" height="26" fill="url(#${k}pa)"/>`;
}

/** Dielenboden mit Fluchtpunkt in der Mitte, Stößen, Nägeln und Maserung als Textur. */
export function floorBoards(k, y0, { near = '#5a3820', far = '#2e1a0c', vx = 180 } = {}) {
  const yb = DEPTH;
  const xs = yb > 200 ? Array.from({ length: 19 }, (_, i) => vx + (i - 9) * 92 + (i % 3) * 9) : [-260, -170, -100, -40, 20, 80, 140, 210, 300, 400, 520];
  const at = (x, t) => f1(vx + (x - vx) * (0.25 + 0.75 * t));
  const lines = xs.map((x) => `M${at(x, 0)} ${y0} L${x} ${yb}`).join(' ');
  const r = rnd(7);
  let joints = '', tone = '';
  xs.slice(0, -1).forEach((x, i) => {
    const t = 0.2 + r() * 0.6, y = f1(y0 + (yb - y0) * t), x2 = xs[i + 1];
    joints += `M${at(x, t)} ${y} L${at(x2, t)} ${y} `;
    tone += `<path d="M${at(x, 0)} ${y0} L${x} ${yb} L${x2} ${yb} L${at(x2, 0)} ${y0}Z" fill="${r() > 0.5 ? '#000' : '#ffd8a0'}" opacity="${f1(0.03 + r() * 0.08)}"/>`;
  });
  return `<defs>${lin(`${k}fb`, 0, 0, 0, 1, [[0, far], [1, near]])}</defs>
    <rect x="0" y="${y0}" width="360" height="${yb - y0}" fill="url(#${k}fb)"/>${tone}
    ${tex(k, 'woodh', 0, y0, 360, yb - y0, 0.8)}
    <path d="${lines}" stroke="#140a04" stroke-width="1.2" opacity=".7"/>
    <path d="${joints}" stroke="#140a04" stroke-width="1" opacity=".6"/>
    <path d="M0 ${y0} H360" stroke="#1a0e06" stroke-width="2" opacity=".7"/>
    <path d="M0 ${y0 + 1} H360" stroke="#000" stroke-width="8" opacity=".25"/>`;
}

/** Spinnennetz in einer Ecke, schwingt. corner: 'l' oder 'r'. */
export function cornerWeb(x, y, s = 1, corner = 'l') {
  const m = corner === 'l' ? 1 : -1;
  const pts = [[0, 46], [16, 40], [30, 30], [40, 16], [46, 0]].map(([a, b]) => [a * s * m, b * s]);
  let d = pts.map(([a, b]) => `M${x} ${y} l${f1(a)} ${f1(b)}`).join(' ');
  for (const q of [0.3, 0.55, 0.8]) d += ` M${pts.map(([a, b]) => `${f1(x + a * q)} ${f1(y + b * q)}`).join(' Q')}`.replace(/Q/g, ' L');
  return bone('a-web', x, y, `<path d="${d}" stroke="#e8e2d6" stroke-width=".6" fill="none" opacity=".35"/><path d="M${f1(x + 26 * s * m)} ${f1(y + 30 * s)} q${f1(-6 * s * m)} ${f1(10 * s)} ${f1(-2 * s * m)} ${f1(18 * s)}" stroke="#e8e2d6" stroke-width=".5" fill="none" opacity=".3"/>`);
}

/** Unscharfer, dunkler Vordergrund für Tiefe. Der einzige Filter einer Szene, nie animiert. */
export const foreground = (k, body, sd = 2.2) => `<defs><filter id="${k}fg" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="${sd}"/></filter></defs><g filter="url(#${k}fg)">${body}</g>`;

/** Wandregal mit Konsolen. */
export const shelf = (x, y, w) => `<path d="M${x} ${y} h${w} v5 h-${w}Z" fill="#7a5228"/><path d="M${x} ${y} h${w}" stroke="#c49a5a" stroke-width="1" opacity=".7"/><path d="M${x} ${y + 5} h${w}" stroke="#000" stroke-width="3" opacity=".3"/><path d="M${x + 10} ${y + 5} l0 10 l8 -10Z M${x + w - 10} ${y + 5} l0 10 l-8 -10Z" fill="#5a3a1c"/>`;

/** Glas mit Inhalt und Glanz. */
export const jar = (x, y, w, h, fill = '#b5703a') => `<g><rect x="${x - w / 2}" y="${y - h}" width="${w}" height="${h}" rx="${f1(w * 0.25)}" fill="#cfe0e6" opacity=".25"/><rect x="${x - w / 2}" y="${y - h}" width="${w}" height="${h}" rx="${f1(w * 0.25)}" fill="none" stroke="#1a0e06" stroke-width=".7"/><rect x="${f1(x - w / 2 + 1.2)}" y="${f1(y - h * 0.65)}" width="${f1(w - 2.4)}" height="${f1(h * 0.65 - 1.2)}" rx="${f1(w * 0.2)}" fill="${fill}" opacity=".85"/><rect x="${f1(x - w / 2 - 0.6)}" y="${f1(y - h - 2.6)}" width="${f1(w + 1.2)}" height="3" rx="1" fill="#8a5a2e"/><path d="M${f1(x - w / 2 + 2)} ${f1(y - h + 3)} V${f1(y - 3)}" stroke="#fff" stroke-width="1.2" opacity=".45" stroke-linecap="round"/></g>`;

/** Das Lager der Schenke als Bild für den Startbildschirm. */
// Bleiglas und Mondlicht hinter den Fässern.
export function moonWindow(k, x, y) {
  return `<g transform="translate(${x} ${y})">
    <defs>${lin(k+'sky',0,0,0,1,[[0,'#1b3156'],[1,'#73cac1']])}
    ${rad(k+'blue',.5,.5,.5,[[0,'#75e4ff',.42],[1,'#64b6ff',0]])}</defs>
    <circle r="86" fill="url(#${k}blue)"/>
    <path d="M-23 4 L50 105 L128 104 L20 -13Z" fill="#80d7ec" opacity=".1"/>
    <circle r="29" fill="#241525" stroke="#996339" stroke-width="2"/>
    <circle r="24" fill="url(#${k}sky)" stroke="#da9c5a"/>
    <path d="M-12 -17a10 10 0 1 0 14 12q-14 4-14-12" fill="#fff3cd"/>
    <path d="M-22 8l9-7 9 10 10-7 5 4 5-10 7 6A23 23 0 0 1-22 8" fill="#263353"/>
    <path d="M0 -24V24M-24 0H24" stroke="#312436" stroke-width="3"/>
    <path d="M-30 27H30" stroke="#be8055" stroke-width="4"/>
  </g>`;
}

export function storeroom({ withPip = true, gear = 'nadelfechter' } = {}) {
  if (withPip && gear === 'nadelfechter') {
    return svg('0 0 360 200', `<image href="./lager.webp" width="360" height="360" y="-25"/>
      <ellipse cx="176" cy="174" rx="61" ry="8" fill="#190c09" opacity=".6"/>
      <svg x="112" y="46" width="128" height="128" viewBox="0 0 100 100"><image href="./rollen.webp" width="200" height="200"/></svg>
      ${motes(18,30,40,290,130,7)}`, 'scene');
  }
  const k = uid('sr');
  return svg('0 0 360 200', `
    <rect width="360" height="200" fill="#1e120a"/>
    ${plankWall(k, 0, 168, { top: '#20130a', bottom: '#4e301a', seed: 11, step: 34 })}
    <path d="M0 22 H360 V36 H0Z" fill="#3a2414"/><path d="M0 22 H360" stroke="#7a5228" stroke-width="1.2" opacity=".6"/><path d="M0 36 H360" stroke="#000" stroke-width="5" opacity=".3"/>
    <path d="M150 36 V168 H164 V36Z" fill="#3a2414"/><path d="M151 36 V168" stroke="#7a5228" stroke-width="1" opacity=".5"/>
    ${moonWindow(k, 119, 70)}
    ${cornerWeb(0, 36, 1.1, 'l')}
    ${shelf(222, 82, 130)}
    ${jar(240, 82, 14, 20, '#d9a441')}${jar(258, 82, 12, 16, '#7a2a3a')}${jar(330, 82, 16, 22, '#8fbf5a')}
    ${lightPool(k, 292, 50, 170, '#ffc46a', 0.5)}
    ${candle(292, 82, 0.9, { halo: 50 })}
    ${floorBoards(k, 166, { near: '#5e3c22', far: '#2e1a0c' })}
    <ellipse cx="80" cy="172" rx="70" ry="8" fill="#000" opacity=".4"/>
    ${barrel(66, 174, 84, 104)}
    ${barrel(136, 178, 56, 66)}
    <ellipse cx="294" cy="178" rx="64" ry="7" fill="#000" opacity=".35"/>
    ${sack(316, 180, 54, 64)}${sack(262, 182, 46, 52, { tone: 1 })}
    <path d="M232 184 q14 -6 30 -2 q-10 6 -30 2Z" fill="#efe2c4" opacity=".7"/>
    <g fill="#e8c98a">${[[200, 186, 2.2], [214, 190, 1.6], [226, 184, 1.4], [120, 190, 1.8]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>
    <circle cx="238" cy="192" r="3.4" fill="#8fbf5a"/><circle cx="237" cy="191" r="1" fill="#e6ffc8" opacity=".7"/>
    ${motes(14, 200, 30, 150, 120, 5)}
    ${vignette(k)}
    ${withPip ? `<g transform="translate(186 168) scale(1.05)">${pipRig(gear)}</g>
    ${foreground(k, '<path d="M-10 200 L-10 150 Q20 140 56 156 L70 200Z" fill="#120a05"/><path d="M8 162 Q30 152 52 164" stroke="#5a3a1c" stroke-width="3" fill="none"/><path d="M330 200 C334 186 352 180 370 184 V200Z" fill="#120a05"/><g fill="#c9a060" opacity=".5"><path d="M300 196 l18 -6 M310 199 l20 -3"/></g>')}` : ''}`, 'scene');
}

const PIPS = {
  0: [],
  1: [[0, 0]],
  2: [[-1, -1], [1, 1]],
  3: [[-1, -1], [0, 0], [1, 1]],
  4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
  6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
};

// Seitenarten: Farbe des Plättchens und kleines Zeichen in der Ecke (nie nur Farbe).
const KINDS = {
  poison: { fill: '#9fcf7a', mark: '<path d="M0 -5 C4 0 4 4 0 5 C-4 4 -4 0 0 -5Z"/>' },
  spark: { fill: '#f7d27a', mark: '<path d="M0 -6 L1.6 -1.6 L6 0 L1.6 1.6 L0 6 L-1.6 1.6 L-6 0 L-1.6 -1.6Z"/>' },
  anchor: { fill: '#b9c4cc', mark: '<path d="M0 -5 V5 M-4 2 Q0 7 4 2 M-2.5 -3 H2.5" stroke="#2a170b" stroke-width="1.6" fill="none"/>' },
  jump: { fill: '#cfe5b8', mark: '<path d="M-5 3 Q0 -8 5 3 M3 0 L5 3 L2 4" stroke="#2a170b" stroke-width="1.6" fill="none"/>' },
  patch: { fill: '#f3b9a0', mark: '<path d="M-1.6 -5 H1.6 V-1.6 H5 V1.6 H1.6 V5 H-1.6 V1.6 H-5 V-1.6 H-1.6Z"/>' },
  double: { fill: '#e8cdf5', mark: '<rect x="-5" y="-5" width="6" height="6" rx="1"/><rect x="-1" y="-1" width="6" height="6" rx="1" fill="none" stroke="#2a170b" stroke-width="1.4"/>' },
  sweep: { fill: '#f5b39a', mark: '<path d="M-5 1 q2.5 -4 5 0 t5 0" stroke="#2a170b" stroke-width="1.6" fill="none"/>' },
  mirror: { fill: '#d7e3ea', mark: '<path d="M-4 -5 L4 -5 L4 5 L-4 5Z" fill="none" stroke="#2a170b" stroke-width="1.4"/><path d="M-2 3 L2 -3" stroke="#2a170b" stroke-width="1.4"/>' },
  chain: { fill: '#e6d29a', mark: '<g fill="none" stroke="#2a170b" stroke-width="1.6"><ellipse cx="-2.4" cy="0" rx="3.2" ry="2.2"/><ellipse cx="2.4" cy="0" rx="3.2" ry="2.2"/></g>' },
  echo: { fill: '#bfe0dc', mark: '<g fill="none" stroke="#2a170b" stroke-width="1.4"><path d="M-3 -4 A5 5 0 0 1 -3 4"/><path d="M0 -5.5 A7 7 0 0 1 0 5.5"/></g><circle cx="-5" r="1.4"/>' },
  joker: { fill: '#f2c9e0', mark: '<path d="M-2.5 -2.5 Q-2.5 -5.5 0 -5.5 Q2.6 -5.5 2.6 -3 Q2.6 -1 0 0 V1.6" fill="none" stroke="#2a170b" stroke-width="1.6"/><circle cy="4" r="1.2"/>' },
  swarm: { fill: '#f0dc6e', mark: '<circle cx="-3" cy="-2.6" r="2"/><circle cx="3" cy="-3" r="2"/><circle cx="-3.4" cy="3" r="2"/><circle cx="2.6" cy="2.8" r="2"/>' },
  thorn: { fill: '#d9b48c', mark: '<path d="M0 -6.5 L2.2 0 H-2.2Z M-5.4 -2.6 L-1 2 L-3.6 4Z M5.4 -2.6 L3.6 4 L1 2Z"/><path d="M-5 5 H5" stroke="#2a170b" stroke-width="1.6"/>' },
  brew: { fill: '#8fc9b0', mark: '<path d="M-5 -1 H5 C5 4 3 5.6 0 5.6 C-3 5.6 -5 4 -5 -1Z"/><circle cx="-1.8" cy="-3.4" r="1.2"/><circle cx="2" cy="-4.8" r="1.4"/>' },
  trail: { fill: '#c3cdf0', mark: '<ellipse cx="-3.4" cy="3.4" rx="1.8" ry="2.4"/><ellipse cx=".2" cy="-.6" rx="1.8" ry="2.4"/><ellipse cx="3.8" cy="-4" rx="1.6" ry="2.1"/>' },
  empty: { fill: '#8a7a66', mark: '' },
};

/** Holzwürfel mit Augen. kind: Seitenart (Plättchen mit Zeichen). trapped: Netz darüber. */
export function die(p, { trapped = false, kind = 'num' } = {}) {
  const dots = (PIPS[p] || []).map(([x, y]) => `<circle cx="${x * 11}" cy="${y * 11}" r="4.4"/>`).join('');
  const web = trapped ? '<g stroke="#f6ead6" stroke-width="1.4" fill="none" opacity=".9"><path d="M-22 -22 L22 22 M22 -22 L-22 22 M0 -24 V24 M-24 0 H24"/><circle r="8"/><circle r="16"/></g>' : '';
  const k = KINDS[kind];
  const tile = k ? `<rect x="-19" y="-19" width="38" height="38" rx="8" fill="${k.fill}"/>` : '';
  const mark = k && k.mark ? `<g transform="translate(16 -16)"><circle r="8" fill="#fff8ea" stroke="#2a170b" stroke-width="1.2"/><g fill="#2a170b">${k.mark}</g></g>` : '';
  return svg('-25 -25 50 50', `<rect x="-23" y="-23" width="46" height="46" rx="10" class="wood"/>
    <path d="M-23 10Q-21 17-13 17H13Q21 17 23 10V14Q23 24 13 24H-13Q-23 24-23 14Z" fill="#683718" opacity=".65"/>
    <path d="M-20 1V-11Q-20-20-11-20H12Q18-20 20-14" fill="none" stroke="#fff5cf" stroke-width="2.4" opacity=".8"/>
    ${tile}<g class="dots">${dots}</g>${web}${mark}`, 'die-art');
}

const ICONS = {
  strike: '<path d="M-7 -8 L-2 8 M0 -9 L4 8 M7 -8 L10 6" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" fill="none"/>',
  aim: '<circle r="8" stroke="currentColor" stroke-width="2.2" fill="none"/><circle r="3" fill="currentColor"/>',
  sweep: '<path d="M-10 2 q5 -8 10 0 t10 0" stroke="currentColor" stroke-width="2.6" fill="none" stroke-linecap="round"/>',
  swipe: '<path d="M-10 -6 Q4 -10 9 8 M-10 0 Q-1 -3 3 9 M9 8 l-1 -6 M9 8 l-5 -2" stroke="currentColor" stroke-width="2.6" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  side: '<path d="M-10 0 H10 M-10 0 l5 -5 M-10 0 l5 5 M10 0 l-5 -5 M10 0 l-5 5" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round"/>',
  armor: '<path d="M0 -10 L9 -6 V1 C9 6 4 9 0 11 C-4 9 -9 6 -9 1 V-6Z" fill="currentColor"/>',
  lurk: '<path d="M-7 -10 H7 L0 0 L7 10 H-7 L0 0Z" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linejoin="round"/>',
  summon: '<path d="M-7 5 C-7 -2 -6 -8 0 -8 C6 -8 7 -2 7 5 L9 7 H-9Z" fill="currentColor"/><path d="M0 -8 V-10" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><circle cy="9" r="2" fill="currentColor"/><path d="M-11 -4 q-2 4 0 8 M11 -4 q2 4 0 8" stroke="currentColor" stroke-width="1.4" fill="none" stroke-linecap="round"/>',
  swap: '<g stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M-9 -4 H8 M4 -8 L8 -4 L4 0"/><path d="M9 4 H-8 M-4 0 L-8 4 L-4 8"/></g>',
  stick: '<path d="M0 -10 C5 -3 8 1 8 4 C8 9 4 11 0 11 C-4 11 -8 9 -8 4 C-8 1 -5 -3 0 -10Z" fill="currentColor"/><path d="M-4 3 Q-4 7 -1 8" stroke="#fff" stroke-width="1.2" fill="none" opacity=".6" stroke-linecap="round"/>',
  steal: '<path d="M-9 4 C-9 -2 -6 -4 -4 -2 V-8 C-4 -10 -1 -10 -1 -8 V-3 V-9 C-1 -11 2 -11 2 -9 V-3 V-8 C2 -10 5 -10 5 -8 V-2 V-5 C5 -7 8 -7 8 -5 V3 C8 8 5 11 0 11 C-5 11 -9 8 -9 4Z" fill="currentColor"/><path d="M-1 -3 V0 M2 -3 V0 M5 -2 V1" stroke="#000" stroke-width=".8" opacity=".35"/>',
  venom: '<circle cy="1" r="9.5" fill="currentColor"/><path d="M-4.6 -1 C-4.6 -6 4.6 -6 4.6 -1 C4.6 1.6 3 2.4 3 4 H-3 C-3 2.4 -4.6 1.6 -4.6 -1Z" fill="#14200a"/><circle cx="-2" cy="-1" r="1.3" fill="currentColor"/><circle cx="2" cy="-1" r="1.3" fill="currentColor"/><path d="M-2 6 H2 M-1 4 V7 M1 4 V7" stroke="#14200a" stroke-width="1"/><circle cx="6" cy="-9" r="2" fill="currentColor"/><circle cx="9" cy="-5" r="1.3" fill="currentColor"/>',
  web: '<g stroke="currentColor" stroke-width="1.8" fill="none"><path d="M-10 -10 L10 10 M10 -10 L-10 10 M0 -11 V11 M-11 0 H11"/><circle r="5"/></g>',
  heart: '<path d="M0 9 C-14 0 -10 -11 -3 -9 C-1 -8 0 -6 0 -5 C0 -6 1 -8 3 -9 C10 -11 14 0 0 9Z" fill="currentColor"/>',
  shield: '<path d="M0 -10 L9 -6 V1 C9 6 4 9 0 11 C-4 9 -9 6 -9 1 V-6Z" fill="currentColor"/>',
  needle: '<path d="M-9 9 L9 -9" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><circle cx="7" cy="-7" r="3" stroke="currentColor" stroke-width="1.6" fill="none"/>',
  pouch: '<path d="M-8 -4 C-12 6 -8 11 0 11 C8 11 12 6 8 -4Z M-6 -4 L-4 -9 H4 L6 -4" fill="currentColor"/>',
  paws: '<g fill="currentColor"><ellipse cx="-5" cy="4" rx="4" ry="5"/><ellipse cx="5" cy="-3" rx="4" ry="5"/></g>',
  reroll: '<path d="M8 -3 A8 8 0 1 0 6 6" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M9 -10 V-2 H1" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round"/>',
  undo: '<path d="M-6 -6 H4 A6 6 0 0 1 4 6 H-4" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round"/><path d="M-2 -11 L-7 -6 L-2 -1" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round"/>',
  event: '<path d="M-8 -9 H6 Q9 -9 9 -6 V9 H-5 Q-8 9 -8 6Z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M-2 -3 Q-2 -6 1 -6 Q4 -6 4 -3 Q4 -1 1 0 V2" stroke="currentColor" stroke-width="2" fill="none"/><circle cx="1" cy="5" r="1.3" fill="currentColor"/>',
  relic: '<path d="M0 -9 L3 -3 L9 -2 L4.5 2.5 L6 9 L0 5.5 L-6 9 L-4.5 2.5 L-9 -2 L-3 -3Z" fill="currentColor"/>',
  spinnfaden: '<path d="M0 -10 V10" stroke="currentColor" stroke-width="1.5"/><circle cy="6" r="3" fill="currentColor"/><path d="M-4 3 L4 9 M4 3 L-4 9" stroke="currentColor" stroke-width="1.2"/>',
  gaensefeder: '<path d="M-7 9 C-6 0 0 -8 8 -9 C6 -2 1 5 -7 9Z" fill="currentColor"/><path d="M-7 9 L4 -4" stroke="#2a170b" stroke-width="1"/>',
  hahnenfeder: '<path d="M-8 10 C-8 0 -2 -9 8 -10 C7 -3 3 5 -8 10Z" fill="currentColor"/><path d="M-8 10 C-3 2 2 -4 6 -8" stroke="#2a170b" stroke-width="1"/><path d="M-4 3 l-3 -1 M-1 -1 l-3 -2 M2 -4 l-2 -3" stroke="#2a170b" stroke-width=".7"/>',
  eichmarke: '<path d="M-6 -6 C-6 -10 6 -10 6 -6 L9 8 C9 10 -9 10 -9 8Z" fill="currentColor"/><path d="M-3 -6 C-3 -11 3 -11 3 -6" stroke="currentColor" stroke-width="1.8" fill="none"/><path d="M-4 2 L0 -2 L4 2 M0 -2 V6" stroke="#2a170b" stroke-width="1.1" fill="none"/>',
  hundemarke: '<path d="M0 -10 V-5" stroke="currentColor" stroke-width="1.4"/><path d="M-6 -5 H6 L5 6 C3 10 -3 10 -5 6Z" fill="currentColor"/><circle cy="-2.4" r="1.1" fill="#2a170b"/><path d="M-3 2 Q0 5 3 2" stroke="#2a170b" stroke-width="1" fill="none"/>',
  krebsschere: '<path d="M-9 9 L-2 2 C-6 -4 -2 -10 5 -10 C10 -10 11 -5 9 -2 C6 -4 3 -4 2 -2 C5 -1 8 1 7 4 C4 6 0 5 -2 2Z" fill="currentColor"/><circle cx="3" cy="-6" r="1" fill="#2a170b"/>',
  aalschuppe: '<path d="M0 -10 C8 -6 9 4 0 10 C-9 4 -8 -6 0 -10Z" fill="currentColor"/><path d="M-4 -2 Q0 2 4 -2 M-5 3 Q0 7 5 3 M-2 -6 Q0 -4 2 -6" stroke="#2a170b" stroke-width=".9" fill="none"/>',
  kroetenstein: '<path d="M-8 2 C-9 -6 -2 -10 3 -9 C9 -8 10 0 8 5 C6 10 -6 10 -8 2Z" fill="currentColor"/><circle cx="-2" cy="-4" r="2" fill="#fff" opacity=".6"/><g fill="#2a170b" opacity=".6"><circle cx="3" cy="2" r="1"/><circle cx="-3" cy="4" r=".8"/><circle cx="5" cy="-3" r=".7"/></g>',
  katzenhaar: '<path d="M-8 6 C-4 -4 2 6 8 -6" stroke="currentColor" stroke-width="1.6" fill="none"/><path d="M-6 9 C-2 0 3 8 9 -2" stroke="currentColor" stroke-width="1.2" fill="none" opacity=".7"/>',
  hammer: '<path d="M-8 -6 L2 -10 L6 -4 L-4 0Z" fill="currentColor"/><path d="M0 -3 L9 10" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>',
  bread: '<path d="M-10 4 C-12 -6 -4 -9 0 -9 C4 -9 12 -6 10 4 C6 8 -6 8 -10 4Z" fill="currentColor"/><path d="M-4 -5 l2 4 M1 -6 l2 4 M6 -4 l1 3" stroke="#2a170b" stroke-width="1.4"/>',
  crown: '<path d="M-10 6 L-10 -6 L-5 -1 L0 -9 L5 -1 L10 -6 L10 6Z" fill="currentColor"/>',
  elite: '<path d="M-9 -8 L-4 8 M-2 -9 L2 8 M5 -8 L9 6" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" fill="none"/><circle cx="8" cy="-8" r="3" fill="currentColor"/>',
  fight: '<path d="M-9 9 L9 -9" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/><circle cx="7" cy="-7" r="3" stroke="currentColor" stroke-width="1.6" fill="none"/>',
  dice: '<rect x="-9" y="-9" width="18" height="18" rx="4" stroke="currentColor" stroke-width="2" fill="none"/><circle cx="-4" cy="-4" r="1.8" fill="currentColor"/><circle cx="4" cy="4" r="1.8" fill="currentColor"/><circle r="1.8" fill="currentColor"/>',
  home: '<path d="M-10 0 L0 -9 L10 0 M-7 -2 V9 H7 V-2" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  left: '<path d="M6 -8 L-4 0 L6 8" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round"/>',
  right: '<path d="M-6 -8 L4 0 L-6 8" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round"/>',
};

export function icon(name) {
  return svg('-12 -12 24 24', ICONS[name] || '', `icon icon-${name}`);
}
