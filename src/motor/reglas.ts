// Constantes y funciones puras de las reglas de Rumbo por turnos.
import type { Carta, CartaNumero, Giro, Palo, SuerteTipo, TipoCasilla } from './tipos.ts';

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

/** Casillas del anillo exterior (vuelta 1). */
export const N = 40;
/** Casillas del anillo interior (vuelta 2). */
export const N_INT = 32;
/** Pasos para ganar: la posición 0..39 es el anillo exterior, 40..71 el interior y 72 la meta. */
export const META = N + N_INT;
/** Fichas de vida con las que empieza cada jugador. */
export const FICHAS_INICIALES = 5;
/** Bonos de una carta con número. */
export const BONO_CASA = 3;
export const BONO_RUMBO = 2;

const SITIO_EXT: Record<number, TipoCasilla> = {
  3: 'brisa', 24: 'brisa',
  6: 'adivina', 20: 'adivina', 34: 'adivina',
  9: 'mercado',
  11: 'atajo', 28: 'atajo',
  12: 'faro',
  14: 'suerte', 30: 'suerte',
  16: 'duelo', 38: 'duelo',
  18: 'tormenta', 36: 'tormenta',
  22: 'fuente',
  26: 'peaje',
  32: 'niebla',
};
const SITIO_INT: Record<number, TipoCasilla> = {
  1: 'brisa', 31: 'brisa',
  3: 'tormenta', 21: 'tormenta',
  5: 'duelo', 23: 'duelo',
  7: 'suerte', 19: 'suerte',
  9: 'atajo',
  11: 'niebla',
  13: 'fuente',
  15: 'adivina', 27: 'adivina',
  17: 'peaje',
  25: 'mercado',
  29: 'faro',
};

function anillo(n: number, sitios: Record<number, TipoCasilla>, conSalida: boolean): TipoCasilla[] {
  const r: TipoCasilla[] = [];
  let j = 0;
  for (let i = 0; i < n; i++) r.push(conSalida && i === 0 ? 'salida' : (sitios[i] ?? PALOS[j++ % 4]));
  return r;
}

/** Tipo de cada casilla del anillo exterior 0..31. Las de palo se reparten en ciclo Sol, Mar, Monte, Flor. */
export const CASILLAS: TipoCasilla[] = anillo(N, SITIO_EXT, true);
/** Tipo de cada casilla del anillo interior 0..23. */
export const CASILLAS_INT: TipoCasilla[] = anillo(N_INT, SITIO_INT, false);

/** Tipo de la casilla en la posición `pos` (0..META). La meta es la posición META. */
export function tipoCasilla(pos: number): TipoCasilla | 'meta' {
  if (pos >= META) return 'meta';
  return pos < N ? CASILLAS[pos] : CASILLAS_INT[pos - N];
}

/** 1 = anillo exterior, 2 = interior (la meta cuenta como vuelta 2). */
export const vuelta = (pos: number): 1 | 2 => (pos < N ? 1 : 2);

/** Las tarjetas del mazo de Suerte (11). Cada cual sucede al caer en una casilla «Suerte». */
export const SUERTES: SuerteTipo[] = [
  'ficha_mas', 'ficha_mas', 'avanza3', 'avanza3', 'cambia_primero', 'mano_nueva',
  'retrocede2', 'retrocede2', 'pierde_turno', 'descarta_alta', 'ficha_menos',
];
export const NOMBRE_CASILLA: Record<TipoCasilla | 'meta', string> = {
  salida: 'Salida', sol: 'Sol', mar: 'Mar', monte: 'Monte', flor: 'Flor', atajo: 'Atajo', duelo: 'Duelo', adivina: 'Adivina',
  brisa: 'Brisa', fuente: 'Fuente', mercado: 'Mercado', faro: 'Faro', tormenta: 'Tormenta', niebla: 'Niebla', peaje: 'Peaje', suerte: 'Suerte', meta: 'Meta',
};

export const esGiro = (c: Carta | null | undefined): c is Extract<Carta, { g: Giro }> => !!c && 'g' in c;
export const esNumero = (c: Carta | null | undefined): c is CartaNumero => !!c && 'k' in c;

/** El Norte del anillo interior empieza 2 casillas antes de su entrada (así queda alineado con el de afuera). */
export const DESFASE_INT = 2;

/**
 * Zona de una posición (0 Norte, 1 Este, 2 Sur, 3 Oeste). Exterior (40): Norte = casillas 36–5 (la salida queda casi al centro),
 * Este 6–15, Sur 16–25, Oeste 26–35. Interior (32): cuatro zonas de 8 alineadas con las de afuera (Norte = 30, 31 y 0–5);
 * la meta cuenta como la última casilla.
 */
export const zona = (pos: number): number => {
  if (pos < N) return Math.floor(((pos + N / 8 - 1) % N) / (N / 4));
  const k = Math.min(pos - N, N_INT - 1);
  return Math.floor(((k + DESFASE_INT) % N_INT) / (N_INT / 4));
};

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
