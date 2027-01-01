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
  manda?: boolean;
  companero?: boolean;
  ganadora?: boolean;
  /** Cambia cuando la carta se transforma (para reiniciar su animación). */
  version?: number;
}

export interface Config { np: number; dificultad: Dificultad; viajeros: number[]; miViajero: number; /** Personas que juegan en este teléfono (asientos 0…humanos−1). */ humanos: number; tutorial?: boolean }

export interface Duelo { retador: number; rival: number; cartaRetador: Carta; cartaRival: Carta; ganador: number | null; revelado: boolean }

export interface Juego {
  pantalla: Pantalla;
  pausa: boolean;
  historialAbierto: boolean;
  config: Config;
  /** Pantalla emergente encima de todo (reglas o ajustes). */
  panel: 'reglas' | 'ajustes' | null;
  /** Varias personas en un teléfono: quién tiene el teléfono ahora (ya confirmó que es él). */
  listo: number | null;
  /** Paso del tutorial en que va (null = no es tutorial). */
  tutorial: number | null;
  estado: Estado | null;
  /** Lo que el director ya mostró. */
  visual: { rumbo: Palo | null; rosa: number; pos: number[]; ronda: number; /** Fichas de vida de cada jugador. */ fichas: number[]; /** A quién le toca (null = ninguno todavía). */ turno: number | null };
  mesa: CartaMesa[] | null;
  rumboPopup: Palo | null;
  duelo: Duelo | null;
  nube: { jugador: number; de: number; palo: Palo } | null;
  /** Casilla Faro: la mano que ve quien miró. */
  faro: { jugador: number; de: number; cartas: Carta[] } | null;
  historial: { ronda: number; lineas: string[] }[];
  resultado: { ganador: number; ranking: number[]; ronda: number } | null;
}

export const useJuego = create<Juego>(() => ({
  pantalla: 'inicio', pausa: false, historialAbierto: false,
  config: { np: 4, dificultad: 'normal', viajeros: [0, 1, 2, 3, 4, 5], miViajero: 0, humanos: 1 },
  panel: null, listo: null, tutorial: null,
  estado: null,
  visual: { rumbo: null, rosa: 0, pos: [], ronda: 0, fichas: [], turno: null },
  mesa: null, rumboPopup: null, duelo: null, nube: null, faro: null, historial: [], resultado: null,
}));

export const poner = (p: Partial<Juego>): void => useJuego.setState(p);
export const leer = (): Juego => useJuego.getState();

/** Quién tiene que decidir ahora entre las personas de este teléfono (null = nadie). */
export function humanoActivo(estado: Estado | null, humanos: number): number | null {
  if (!estado || estado.gana !== null) return null;
  const q = estado.pendientes.filter((p) => p.jugador < humanos).sort((a, b) => a.jugador - b.jugador)[0];
  return q ? q.jugador : null;
}

// ── Guardado automático (se retoma al volver) ──
const CLAVE_GUARDADO = 'rumbo-partida';
export interface Guardado { v: 4; estado: Estado; config: Config; historial?: { ronda: number; lineas: string[] }[] }
export function hayGuardado(): boolean { try { return localStorage.getItem(CLAVE_GUARDADO) !== null; } catch { return false; } }
export function cargarGuardado(): Guardado | null {
  try { const g = JSON.parse(localStorage.getItem(CLAVE_GUARDADO) ?? 'null') as Guardado | null; return g && g.v === 4 && g.estado ? g : null; } catch { return null; }
}
export function borrarGuardado(): void { try { localStorage.removeItem(CLAVE_GUARDADO); } catch { /* sin almacenamiento */ } }
useJuego.subscribe((s, prev) => {
  if (s.estado === prev.estado || !s.estado || s.config.tutorial) return;
  try {
    if (s.estado.gana !== null) localStorage.removeItem(CLAVE_GUARDADO);
    else localStorage.setItem(CLAVE_GUARDADO, JSON.stringify({ v: 4, estado: s.estado, config: s.config, historial: s.historial.slice(-40) } satisfies Guardado));
  } catch { /* sin almacenamiento */ }
});
