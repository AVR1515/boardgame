import type { Palo, TipoCasilla } from '../motor/index.ts';

export const COLOR_PALO: Record<Palo, string> = { sol: '#E3A72B', mar: '#2B5797', monte: '#3F7F52', flor: '#B8323E' };
export const TINTA = '#1F2330';
export const MENTA = '#2A1D15';
export const CENTRO = '#F1E7CF';
export const ESPECIAL = '#3A4666';
export const COLOR_CASILLA = (t: TipoCasilla): string => (t === 'salida' ? '#F4ECD8' : t === 'atajo' || t === 'duelo' || t === 'adivina' ? ESPECIAL : COLOR_PALO[t]);
/** Colores de los jugadores, como figuras pintadas a mano: violeta, marfil, naranja, azul noche, rosa antiguo y turquesa. */
export const COLOR_FICHA = ['#6B4A9E', '#E8DFC8', '#D9782A', '#2B3A66', '#C9577F', '#2A8E96'];
/** Color de cada asiento: se rellena al empezar la partida según la ficha que escogió cada jugador. */
export const COLOR_JUGADOR: string[] = [...COLOR_FICHA];
/** Tintas y materiales físicos. */
export const PAPEL = '#F1E7CF';
export const CARTON = '#C9A66B';
export const NOGAL = '#5A3A22';
export const ROBLE = '#A8763F';
export const LATON = '#C9A24A';
