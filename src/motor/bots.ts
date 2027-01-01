// Rivales automáticos. Solo reciben una Vista (lo que cualquier jugador puede ver) y la pregunta: nunca las manos ajenas.

import type { Carta, Pregunta, Vista } from './tipos.ts';
import { DESCANSAR } from './tipos.ts';
import { PALOS, esGiro, esNumero, pasosDe, tipoCasilla } from './reglas.ts';

export type Dificultad = 'facil' | 'normal' | 'dificil';

/** Probabilidad de escoger carta al azar, según la dificultad. */
export const AZAR_POR_DIFICULTAD: Record<Dificultad, number> = { facil: 0.5, normal: 0.2, dificil: 0 };

const n4 = (c: Carta): number => (esGiro(c) ? 4 : c.n); // un giro cuenta como 4 al cambiar huellas

/** Cuánto vale una casilla para quien cae en ella (en pasos aproximados). */
function valorCasilla(v: Vista, pos: number): number {
  const t = tipoCasilla(pos);
  if (t === 'meta') return 6; // llegar a la meta es lo mejor
  let r = 0;
  if (t === v.rumbo) r += 1;
  else if (t === 'atajo') r += 3;
  else if (t === 'brisa') r += 2;
  else if (t === 'fuente') r += v.fichas[v.yo] < 5 ? 1.5 : 0;
  else if (t === 'tormenta') r -= 3;
  else if (t === 'niebla') r -= 5;
  else if (t === 'peaje') r -= 1.2;
  else if (t === 'mercado') r += 0.4;
  else if (t === 'adivina') r += 1.2;
  else if (t === 'duelo') r += 1.0;
  if (v.huellas[pos]) r += 0.4;
  return r;
}

/** Valor esperado (en pasos) de jugar la carta de la mano `c`. */
function valorCarta(v: Vista, c: Carta): number {
  const i = v.yo, pos = v.pos[i];
  if (esNumero(c)) {
    const p = pasosDe(v.rosa, v.rumbo, pos, c);
    let extra = 0;
    if (v.ultima && v.ultima.jugador !== i && v.ultima.carta.n === c.n) extra += 1.2; // compañeros
    return p + extra + valorCasilla(v, pos + p + (extra ? 2 : 0));
  }
  const delante = v.pos.map((q, j) => (j !== i && q > pos ? q - pos : 0)).filter((d) => d > 0);
  if (c.g === 'relevo') return delante.length ? Math.min(...delante) + 1.2 : 1;
  if (c.g === 'amiga') return 2 + valorCasilla(v, pos + 2) + 0.8;
  if (c.g === 'espejo') {
    if (!v.ultima || v.ultima.jugador === i) return 1;
    return pasosDe(v.rosa, v.rumbo, pos, v.ultima.carta) + valorCasilla(v, pos + 1);
  }
  // Gira la rosa: más valiosa si tengo varias cartas del mismo palo para aprovecharla.
  const cnt: Record<string, number> = {};
  v.mano.forEach((x) => { if (esNumero(x)) cnt[x.k] = (cnt[x.k] || 0) + 1; });
  const mejor = Math.max(0, ...Object.values(cnt));
  return 1 + (mejor >= 2 ? 3 : mejor === 1 ? 1.5 : 0);
}

export function decidir(v: Vista, q: Pregunta, azar: () => number, probAzar = 0): number {
  const i = q.jugador;
  const h = v.mano;
  const otros = v.pos.map((_, j) => j).filter((j) => j !== i);

  if (q.tipo === 'carta') {
    if (azar() < probAzar) return Math.floor(azar() * h.length);
    let b = 0, bv = -99;
    h.forEach((c, x) => {
      const val = valorCarta(v, c) + azar() * 0.6;
      if (val > bv) { bv = val; b = x; }
    });
    // Con una mano muy pobre, vale la pena descansar y cambiarla toda.
    if (bv < 3.2 && q.opciones.includes(DESCANSAR)) return DESCANSAR;
    return b;
  }
  if (q.tipo === 'mercado') {
    // Cambio la peor carta si no vale mucho.
    let w = 0, wv = 99;
    h.forEach((c, x) => { const val = valorCarta(v, c); if (val < wv) { wv = val; w = x; } });
    return wv < 4.5 && q.opciones.includes(w) ? w : -1;
  }
  if (q.tipo === 'duelo') {
    if (azar() < probAzar) return Math.floor(azar() * h.length);
    const n0 = (c: Carta) => (esGiro(c) ? 0 : c.n); // un giro vale 0 en el duelo
    let b = 0;
    h.forEach((c, x) => { if (n0(c) > n0(h[b])) b = x; });
    return b;
  }
  if (q.tipo === 'rosa') {
    const cnt: Record<string, number> = {};
    h.forEach((c) => { if (!esGiro(c)) cnt[c.k] = (cnt[c.k] || 0) + c.n; });
    return [0, 1, 2, 3].reduce((a, x) => ((cnt[PALOS[x]] || 0) > (cnt[PALOS[a]] || 0) ? x : a), 0);
  }
  if (q.tipo === 'amiga') return q.opciones.reduce((a, o) => (v.pos[o] < v.pos[a] ? o : a), q.opciones[0]);
  if (q.tipo === 'rival') {
    // Quitarle la última ficha a alguien lo saca del juego; si no, el que va más adelante.
    const pt = (o: number) => (v.fichas[o] <= 1 ? 100 : 0) + v.pos[o];
    return q.opciones.reduce((a, o) => (pt(o) > pt(a) ? o : a), q.opciones[0]);
  }
  if (q.tipo === 'palo') {
    // Los palos que yo tengo menos son los que más probablemente tiene el rival.
    const cnt = PALOS.map((k) => h.filter((c) => esNumero(c) && c.k === k).length);
    const menor = Math.min(...cnt);
    const cand = [0, 1, 2, 3].filter((x) => cnt[x] === menor);
    return cand[Math.floor(azar() * cand.length)];
  }
  if (q.tipo === 'cambio') {
    const c = q.huella!;
    let w = 0;
    h.forEach((d, x) => { if (n4(d) < n4(h[w])) w = x; });
    return n4(c) > n4(h[w]) ? w : -1;
  }
  return q.opciones[0];
}
