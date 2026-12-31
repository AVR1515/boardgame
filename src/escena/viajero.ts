// Contrato de un personaje: la lógica y el director solo conocen esto, así que un modelo .glb
// podrá reemplazar a la geometría propia sin tocar nada más.
import type { Group } from 'three';

export type Emocion = 'espera' | 'celebra' | 'sorpresa' | 'triste';

export interface Viajero {
  /** Raíz en el mundo: posición en los pies y rotación Y hacia donde mira. */
  grupo: Group;
  /** Aplastar (>0) o estirar (<0) el cuerpo, de −1 a 1, con los pies como pivote. */
  fijarAplaste(v: number): void;
  /** Cambia la emoción durante `seg` segundos y vuelve a esperar. */
  emocion(e: Emocion, seg?: number): void;
  /** Animación de espera y emociones. Se llama cada cuadro. */
  actualizar(dt: number, t: number): void;
  liberar(): void;
}
