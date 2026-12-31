import type { Palo, TipoCasilla } from '../motor/index.ts';

export const COLOR_PALO: Record<Palo, string> = { sol: '#FFC42E', mar: '#1D4FC4', monte: '#37B679', flor: '#D43B4C' };
export const TINTA = '#17233F';
export const MENTA = '#BFE6E0';
export const CENTRO = '#E4F5F1';
export const ESPECIAL = '#34466F';
export const COLOR_CASILLA = (t: TipoCasilla): string => (t === 'salida' ? '#FFFFFF' : t === 'atajo' || t === 'duelo' || t === 'adivina' ? ESPECIAL : COLOR_PALO[t]);
/** Colores de los jugadores (violeta, crema, naranja, tinta, rosa, turquesa). */
export const COLOR_JUGADOR = ['#7B3FE4', '#F4F1E8', '#FF8A00', '#2B3A66', '#FF5FA2', '#00B7C7'];
