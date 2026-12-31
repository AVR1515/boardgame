// Catálogo de fichas: cada una es el mismo peón en otro color. Para usar un modelo .glb, basta que `crear` devuelva un `Viajero`.
import type { Viajero } from '../viajero.ts';
import { COLOR_FICHA } from '../colores.ts';
import { crearBaliza } from './baliza.ts';

export interface InfoViajero { id: string; nombre: string; apodo: string; color: string; crear: () => Viajero }
const hacer = (id: string, nombre: string, color: string): InfoViajero => ({ id, nombre, apodo: nombre, color, crear: () => crearBaliza(color) });
export const VIAJEROS: InfoViajero[] = [
  hacer('violeta', 'Violeta', COLOR_FICHA[0]),
  hacer('marfil', 'Marfil', COLOR_FICHA[1]),
  hacer('naranja', 'Naranja', COLOR_FICHA[2]),
  hacer('azul', 'Azul', COLOR_FICHA[3]),
  hacer('rosa', 'Rosa', COLOR_FICHA[4]),
  hacer('turquesa', 'Turquesa', COLOR_FICHA[5]),
];
