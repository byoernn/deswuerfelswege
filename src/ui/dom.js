// Elemente bauen und einen stehenden Bildschirm an einen neuen angleichen, statt ihn neu aufzubauen.
// Darum laufen Übergänge und Leerlauf-Bewegungen im Kampf weiter, und der Fokus bleibt.

const dispatch = (ev) => ev.currentTarget._on?.[ev.type]?.(ev);

/**
 * Element mit Attributen und Kindern. Besondere Attribute:
 * onclick usw.: Behandler, `key`: Kennung für patch(), `keep`: patch() lässt die Kinder in Ruhe.
 */
export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v === false || v == null) continue;
    if (k === 'key') el._key = v;
    else if (k === 'keep') el._keep = true;
    else if (k.startsWith('on')) {
      (el._on ||= {})[k.slice(2)] = v;
      el.addEventListener(k.slice(2), dispatch);
    } else if (k === 'class') el.className = v;
    else if (k === 'style') el.style.cssText = v; // CSSOM, erlaubt unter CSP style-src 'self'
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of children.flat()) if (c != null && c !== false) el.append(c.nodeType ? c : String(c));
  return el;
}

/** SVG-Text aus art.js als Element. Die Texte sind fest im Code, nie aus Eingaben. */
export function raw(svgText) {
  const span = document.createElement('span');
  span.className = 'art';
  span.innerHTML = svgText;
  // Ohne die laufende Nummer der Verläufe (uid() in art.js) sind zwei gleiche Bilder gleich.
  span._raw = svgText.replace(/\b[a-z]{2}_[0-9a-z]+_/g, '');
  return span;
}

function syncAttrs(el, next) {
  for (const { name } of [...el.attributes]) if (name !== 'style' && !next.hasAttribute(name)) el.removeAttribute(name);
  for (const { name, value } of next.attributes) if (name !== 'style' && el.getAttribute(name) !== value) el.setAttribute(name, value);
  if (el.style.cssText !== next.style.cssText) el.style.cssText = next.style.cssText;
  for (const type of Object.keys(next._on || {})) if (!el._on || !(type in el._on)) el.addEventListener(type, dispatch);
  // Alte Arten bleiben angemeldet, laufen aber ins Leere.
  if (el._on || next._on) el._on = { ...Object.fromEntries(Object.keys(el._on || {}).map((k) => [k, null])), ...next._on };
}

const fits = (a, b) => a.nodeType === b.nodeType && a.nodeName === b.nodeName && a._key === b._key && (a._raw === undefined) === (b._raw === undefined);

/** `el` an `next` angleichen. Passen beide nicht zueinander, tritt `next` an die Stelle. Liefert das Element im Dokument. */
export function patch(el, next) {
  if (!fits(el, next)) {
    el.replaceWith(next);
    return next;
  }
  if (el.nodeType !== 1) {
    if (el.data !== next.data) el.data = next.data;
    return el;
  }
  syncAttrs(el, next);
  if (el._keep) return el;
  if (next._raw !== undefined) {
    if (el._raw !== next._raw) {
      el._raw = next._raw;
      el.replaceChildren(...next.childNodes);
    }
    return el;
  }
  const old = [...el.childNodes];
  let at = 0;
  for (const child of [...next.childNodes]) {
    const i = old.findIndex((o) => fits(o, child));
    const node = i < 0 ? child : patch(old.splice(i, 1)[0], child);
    if (el.childNodes[at] !== node) el.insertBefore(node, el.childNodes[at] || null);
    at += 1;
  }
  for (const o of old) o.remove();
  return el;
}
