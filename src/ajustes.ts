import { create } from 'zustand';

export type Velocidad = 'normal' | 'rapida';

interface Ajustes {
  velocidad: Velocidad;
  sonido: boolean;
  ocupado: boolean;
  leyenda: string;
  auto: boolean;
  np: number;
  fijar: (p: Partial<Omit<Ajustes, 'fijar'>>) => void;
}

export const useAjustes = create<Ajustes>((set) => ({
  velocidad: 'normal', sonido: true, ocupado: false, leyenda: '', auto: false, np: 4,
  fijar: (p) => set(p),
}));
