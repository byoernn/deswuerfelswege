// Ablauf im Kampf: Aus den Ereignissen eines Zugs wird ein Zeitplan. Ohne DOM, damit Node-Tests ihn prüfen.
// Zeiten in Millisekunden bei normalem Tempo.
import { ATTACKS } from '../rules/fight.js';

export const T = {
  stab: 240, // Pip sticht zu
  stabHit: 110, // davon bis zum Treffer
  lunge: 380, // Gegner springt vor
  lungeHit: 160,
  gesture: 300, // Gegner panzert, lauert, ruft …
  gestureHit: 110,
  next: 50, // Pause zwischen zwei Gegnern
  spread: 60, // Abstand der Treffer bei Fegen und Wirbel
  poison: 230,
  hit: 240,
  flee: 480,
  guardianFlee: 1250,
  fall: 800,
  roll: 300,
};

/**
 * Zeitplan zu den Ereignissen eines Zugs: { cues: [{ at, dur, do, ev, target }], end }.
 * do: 'stab' | 'lunge' | 'gesture' | 'hit' | 'hurt' | 'flee' | 'fall' | 'note'
 * isGuardian(id): Wächter bekommen einen längeren Abgang.
 */
export function timeline(events, { isGuardian = () => false } = {}) {
  const cues = [];
  let t = 0; // frühester Beginn der nächsten Bewegung
  let hitAt = 0; // Zeitpunkt des letzten Treffers; Folgen erscheinen dort
  let swung = false; // Fegen und Kniffe: ein Stich, mehrere Treffer
  const add = (at, dur, what, ev, more) => cues.push({ at, dur, do: what, ev, ...more });
  events.forEach((ev) => {
    if (ev.e === 'act') {
      const attack = ATTACKS.includes(ev.k);
      add(t, attack ? T.lunge : T.gesture, attack ? 'lunge' : 'gesture', ev);
      hitAt = t + (attack ? T.lungeHit : T.gestureHit);
      t += (attack ? T.lunge : T.gesture) + T.next;
    } else if (ev.e === 'hit') {
      if (ev.via === 'poison') {
        hitAt = t;
        t += T.poison;
      } else if (ev.via === 'thorns') {
        // Reißzwecke: Der Angreifer sticht sich im Sprung, ohne Stich von Pip.
        hitAt += T.spread;
        t = Math.max(t, hitAt + T.next);
      } else if (ev.via === 'atk' || !swung) {
        const target = ev.via === 'sweep' ? null : ev.uid;
        add(t, T.stab, 'stab', ev, { target });
        hitAt = t + T.stabHit;
        t += T.stab;
        swung = true;
      } else {
        hitAt += T.spread;
        t = Math.max(t, hitAt + T.stab - T.stabHit);
      }
      add(hitAt, T.hit, 'hit', ev);
    } else if (ev.e === 'flee') {
      const guardian = isGuardian(ev.id);
      add(hitAt + 80, guardian ? T.guardianFlee : T.flee, 'flee', ev, { guardian });
    } else if (ev.e === 'hurt') {
      if (ev.via === 'venom') {
        hitAt = t;
        t += T.hit + T.next;
      }
      add(hitAt, T.hit, 'hurt', ev);
    } else if (ev.e === 'lost') {
      add(hitAt + 120, T.fall, 'fall', ev);
    } else {
      add(hitAt, 0, 'note', ev);
    }
  });
  return { cues, end: cues.reduce((m, c) => Math.max(m, c.at + c.dur), 0) };
}
