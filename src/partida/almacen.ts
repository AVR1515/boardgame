// Estado de la partida que ve la interfaz. El motor es la fuente de verdad; esto añade lo «visual»:
// lo que el director ya mostró (rumbo, rosa, posiciones) puede ir un poco por detrás del motor.
import { create } from 'zustand';
import type { Carta, Estado, Palo } from '../motor/index.ts';
import type { Dificultad } from '../motor/index.ts';

export type Pantalla = 'inicio' | 'preparar' | 'juego' | 'resultados';

export interface CartaMesa {
  jugador: number;
  carta: Carta;
  volteada: boolean;
  /** Espejo: de quién copió. */
  copiaDe?: number;
  puesto?: number;
  pasos?: number;
  casa?: boolean;
  companero?: boolean;
  ganadora?: boolean;
  /** Cambia cuando la carta se transforma (para reiniciar su animación). */
  version?: number;
}

export interface Duelo { retador: number; rival: number; cartaRetador: Carta; cartaRival: Carta; ganador: number | null; revelado: boolean }

export interface Juego {
  pantalla: Pantalla;
  pausa: boolean;
  historialAbierto: boolean;
  config: { np: number; dificultad: Dificultad; viajeros: number[]; miViajero: number };
  estado: Estado | null;
  /** Lo que el director ya mostró. */
  visual: { rumbo: Palo | null; rosa: number; pos: number[]; ronda: number };
  mesa: CartaMesa[] | null;
  rumboPopup: Palo | null;
  duelo: Duelo | null;
  nube: { jugador: number; de: number; palo: Palo } | null;
  historial: { ronda: number; lineas: string[] }[];
  resultado: { ganador: number; ranking: number[]; ronda: number } | null;
}

export const useJuego = create<Juego>(() => ({
  pantalla: 'inicio', pausa: false, historialAbierto: false,
  config: { np: 4, dificultad: 'normal', viajeros: [0, 1, 2, 3, 4, 5], miViajero: 0 },
  estado: null,
  visual: { rumbo: null, rosa: 0, pos: [], ronda: 0 },
  mesa: null, rumboPopup: null, duelo: null, nube: null, historial: [], resultado: null,
}));

export const poner = (p: Partial<Juego>): void => useJuego.setState(p);
export const leer = (): Juego => useJuego.getState();
