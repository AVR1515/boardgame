import { create } from 'zustand';

export type Velocidad = 'normal' | 'rapida';
export type Calidad = 'baja' | 'media' | 'alta';

/** Lo que el jugador elige y se recuerda entre visitas. */
export interface Preferencias { velocidad: Velocidad; sonido: boolean; musica: boolean; vibrar: boolean; calidad: Calidad; /** Baja la calidad sola si el dispositivo va lento. */ calidadAuto: boolean }
const POR_DEFECTO: Preferencias = { velocidad: 'normal', sonido: true, musica: true, vibrar: true, calidad: 'alta', calidadAuto: true };
const CLAVE = 'rumbo-ajustes';

function leerGuardadas(): Preferencias {
  try { return { ...POR_DEFECTO, ...(JSON.parse(localStorage.getItem(CLAVE) ?? '{}') as Partial<Preferencias>) }; } catch { return POR_DEFECTO; }
}

interface Ajustes extends Preferencias {
  ocupado: boolean;
  leyenda: string;
  auto: boolean;
  np: number;
  fijar: (p: Partial<Omit<Ajustes, 'fijar'>>) => void;
}

export const useAjustes = create<Ajustes>((set) => ({
  ...leerGuardadas(), ocupado: false, leyenda: '', auto: false, np: 4,
  fijar: (p) => set(p),
}));

useAjustes.subscribe((s) => {
  const { velocidad, sonido, musica, vibrar, calidad, calidadAuto } = s;
  try { localStorage.setItem(CLAVE, JSON.stringify({ velocidad, sonido, musica, vibrar, calidad, calidadAuto })); } catch { /* sin almacenamiento */ }
});
