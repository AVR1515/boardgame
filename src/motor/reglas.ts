// Constantes y funciones puras de las reglas de Rumbo por turnos.
import type { Carta, CartaNumero, Giro, Palo, TipoCasilla } from './tipos.ts';

export const PALOS: Palo[] = ['sol', 'mar', 'monte', 'flor'];
export const GIROS: Giro[] = ['rosa', 'relevo', 'amiga', 'espejo'];
export const NOMBRE_PALO: Record<Palo, string> = { sol: 'Sol', mar: 'Mar', monte: 'Monte', flor: 'Flor' };
export const NOMBRE_GIRO: Record<Giro, string> = {
  rosa: 'Gira la rosa',
  relevo: 'Relevo',
  amiga: 'Mano amiga',
  espejo: 'Espejo',
};
export const NOMBRE_ZONA = ['Norte', 'Este', 'Sur', 'Oeste'];

/** Casillas de la ruta. */
export const N = 32;
/** Pasos para ganar: dos vueltas. */
export const META = 64;
/** Fichas de vida con las que empieza cada jugador. */
export const FICHAS_INICIALES = 5;
/** Bonos de una carta con número. */
export const BONO_CASA = 3;
export const BONO_RUMBO = 2;

const ESPECIALES: Record<number, TipoCasilla> = {
  5: 'adivina',
  16: 'adivina',
  27: 'adivina',
  9: 'atajo',
  22: 'atajo',
  13: 'duelo',
  29: 'duelo',
};

/** Tipo de cada casilla 0..31. Las de palo se reparten en ciclo Sol, Mar, Monte, Flor. */
export const CASILLAS: TipoCasilla[] = (() => {
  const r: TipoCasilla[] = [];
  let j = 0;
  for (let i = 0; i < N; i++) r.push(i === 0 ? 'salida' : (ESPECIALES[i] ?? PALOS[j++ % 4]));
  return r;
})();

export const esGiro = (c: Carta | null | undefined): c is Extract<Carta, { g: Giro }> => !!c && 'g' in c;
export const esNumero = (c: Carta | null | undefined): c is CartaNumero => !!c && 'k' in c;

/** Zona 0 Norte (casillas 29–4), 1 Este (5–12), 2 Sur (13–20), 3 Oeste (21–28). */
export const zona = (casilla: number): number => ((casilla + 3) % N) >> 3;

/**
 * Palo que la rosa apunta a una zona. `rosa` cuenta los cuartos de giro a la derecha:
 * con rosa=0, Sol→Norte, Mar→Este, Monte→Sur, Flor→Oeste.
 */
export const paloDeZona = (rosa: number, z: number): Palo => PALOS[(z - rosa + 8) % 4];

/** Lo que avanza una carta con número jugada desde `pos`: su número, +3 si es el palo de tu zona, +2 si es el palo que manda. */
export function desglose(rosa: number, rumbo: Palo | null, pos: number, c: CartaNumero): { base: number; casa: boolean; manda: boolean; pasos: number } {
  const casa = paloDeZona(rosa, zona(pos)) === c.k;
  const manda = c.k === rumbo;
  return { base: c.n, casa, manda, pasos: c.n + (casa ? BONO_CASA : 0) + (manda ? BONO_RUMBO : 0) };
}

export const pasosDe = (rosa: number, rumbo: Palo | null, pos: number, c: CartaNumero): number => desglose(rosa, rumbo, pos, c).pasos;
