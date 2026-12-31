// Rivales automáticos, portados de la función `bot` de referencia/motor.js.
// Solo reciben una Vista (lo que cualquier jugador puede ver) y la pregunta: nunca las manos ajenas.

import type { Carta, Pregunta, Vista } from './tipos.ts';
import { PALOS, esGiro, fuerza, paloDeZona, zona } from './reglas.ts';

export type Dificultad = 'facil' | 'normal' | 'dificil';

/** Probabilidad de escoger carta al azar, según la dificultad. */
export const AZAR_POR_DIFICULTAD: Record<Dificultad, number> = { facil: 0.5, normal: 0.2, dificil: 0 };

const n4 = (c: Carta): number => (esGiro(c) ? 4 : c.n); // un giro cuenta como 4 al cambiar huellas

export function decidir(v: Vista, q: Pregunta, azar: () => number, probAzar = 0): number {
  const i = q.jugador;
  const h = v.mano;
  const otros = v.pos.map((_, j) => j).filter((j) => j !== i);

  if (q.tipo === 'carta' || q.tipo === 'duelo') {
    if (azar() < probAzar) return Math.floor(azar() * h.length);
    if (q.tipo === 'duelo') {
      const n0 = (c: Carta) => (esGiro(c) ? 0 : c.n); // un giro vale 0 en el duelo
      let b = 0;
      h.forEach((c, x) => { if (n0(c) > n0(h[b])) b = x; });
      return b;
    }
    const del = otros.filter((j) => v.pos[j] > v.pos[i]).map((j) => v.pos[j] - v.pos[i]);
    const salto = del.length ? Math.min(...del) : 0;
    let b = 0, bv = -99;
    h.forEach((c, x) => {
      let val: number;
      if (esGiro(c)) {
        if (c.g === 'relevo') val = salto >= 3 ? 4 + salto * 0.4 : -1;
        else if (c.g === 'amiga') val = 3;
        else if (c.g === 'espejo') val = 3.2;
        else val = 2;
      } else {
        const f = fuerza(v.rosa, v.rumbo, v.pos[i], c);
        const p = f >= 20 ? Math.min(1, 0.45 + (f - 20) * 0.06) : Math.max(0, (f - 5) * 0.05);
        val = p * 5 + (1 - p) * 1.4 - (f >= 20 ? 0.15 : 0) * c.n * 0.2 + (f < 8 ? 0.5 : 0);
      }
      val += azar() * 0.6;
      if (val > bv) { bv = val; b = x; }
    });
    return b;
  }

  if (q.tipo === 'rosa') {
    const cnt: Record<string, number> = {};
    h.forEach((c) => { if (!esGiro(c)) cnt[c.k] = (cnt[c.k] || 0) + c.n; });
    return [0, 1, 2, 3].reduce((a, x) => ((cnt[PALOS[x]] || 0) > (cnt[PALOS[a]] || 0) ? x : a), 0);
  }
  if (q.tipo === 'amiga') return q.opciones.reduce((a, o) => (v.pos[o] < v.pos[a] ? o : a), q.opciones[0]);
  if (q.tipo === 'espejo') {
    const cartas = q.cartas!;
    return cartas.reduce((a, o) =>
      fuerza(v.rosa, v.rumbo, v.pos[i], o.carta) > fuerza(v.rosa, v.rumbo, v.pos[i], a.carta) ? o : a, cartas[0]).jugador;
  }
  if (q.tipo === 'rival') return q.opciones.reduce((a, o) => (v.pos[o] > v.pos[a] ? o : a), q.opciones[0]);
  if (q.tipo === 'palo') {
    const z = paloDeZona(v.rosa, zona(v.pos[q.de!]));
    const x = PALOS.indexOf(z);
    return azar() < 0.5 && x >= 0 ? x : Math.floor(azar() * 4);
  }
  if (q.tipo === 'cambio') {
    const c = q.huella!;
    let w = 0;
    h.forEach((d, x) => { if (n4(d) < n4(h[w])) w = x; });
    return n4(c) > n4(h[w]) ? w : -1;
  }
  return q.opciones[0];
}
