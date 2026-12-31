// Catálogo de viajeros. Para usar un modelo .glb, basta registrar aquí otra función que devuelva un `Viajero`.
import type { Viajero } from '../viajero.ts';
import { crearCoqui } from './coqui.ts';
import { crearCabra, crearCangrejo, crearColibri, crearTortuga, crearZorro } from './otros.ts';

export interface InfoViajero { id: string; nombre: string; apodo: string; crear: (color: string) => Viajero }
export const VIAJEROS: InfoViajero[] = [
  { id: 'coqui', nombre: 'Coquí', apodo: 'Coco', crear: crearCoqui },
  { id: 'tortuga', nombre: 'Tortuga', apodo: 'Tuga', crear: crearTortuga },
  { id: 'colibri', nombre: 'Colibrí', apodo: 'Lolo', crear: crearColibri },
  { id: 'cangrejo', nombre: 'Cangrejo', apodo: 'Cano', crear: crearCangrejo },
  { id: 'cabra', nombre: 'Cabra', apodo: 'Cabi', crear: crearCabra },
  { id: 'zorro', nombre: 'Zorro', apodo: 'Zuri', crear: crearZorro },
];
