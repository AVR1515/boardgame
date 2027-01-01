// Puente entre la escena (que solo muestra) y el director (que decide cuándo y cómo animar).
// La escena registra aquí sus piezas; el director las usa. Ninguno de los dos toca reglas.
import * as THREE from 'three';
import type { Object3D } from 'three';
import type { Carta, Palo } from '../motor/index.ts';
import type { Viajero } from './viajero.ts';
import { TARIMA, TARIMA_RADIO, ubicar } from './geometria.ts';
import { Y_SUPERIOR } from './Tablero.tsx';

export interface Ficha {
  i: number;
  viajero: Viajero;
  /** Posición absoluta: 0–39 anillo exterior, 40–71 interior, 72 meta. */
  pos: number;
  /** Altura del suelo bajo la ficha (cambia al subir la rampa). */
  suelo: number;
  yaw: number;
  sombra: THREE.Mesh;
}

export interface ControlRosa { girarA(rosa: number): Promise<void>; fijar(rosa: number): void; actual(): number }
export interface ControlZonas { resplandor(zona: number, palo: Palo): void }
export interface ControlCamara {
  general(): void;
  seguir(o: Object3D): void;
  rosa(): void;
  enfocar(p: THREE.Vector3, distancia: number, polar?: number): void;
}

export interface ControlHuellas {
  /** Una carta cae sobre la casilla (si había otra, se retira). */
  dejar(casilla: number, carta: Carta): Promise<void>;
  /** La carta se recoge de la casilla y vuela hacia la mano (hacia la cámara). */
  recoger(casilla: number): Promise<void>;
  limpiar(): void;
}

export interface ControlEfectos {
  /** Un lazo de luz une a los jugadores durante `seg` segundos (Compañeros). */
  lazo(jugadores: number[], seg: number): Promise<void>;
  /** Lluvia de confeti desde lo alto. */
  confeti(): void;
  /** Levanta el podio al centro y sube a los tres primeros (el ranking va de primero a último). */
  podio(ranking: number[]): Promise<void>;
  limpiar(): void;
}

export const mundo = {
  efectos: null as ControlEfectos | null,
  huellas: null as ControlHuellas | null,
  fichas: [] as Ficha[],
  rosa: null as ControlRosa | null,
  zonas: null as ControlZonas | null,
  camara: null as ControlCamara | null,
  polvo: ((_p: THREE.Vector3) => {}) as (p: THREE.Vector3) => void,
};

/**
 * Sitio de cada jugador dentro de una casilla, para que nunca se encimen: hasta 3 en fila a lo ancho,
 * y con 4–6 en dos columnas y varias filas a lo largo de la ruta. En la meta se reparten en círculo sobre la tarima.
 */
export function posicionMundo(pos: number, carril: number, np: number, alto = 0): THREE.Vector3 {
  const c = ubicar(pos);
  if (c.anillo === 2) {
    const a = (carril / np) * Math.PI * 2 + 0.4;
    const r = np > 1 ? 0.62 : 0;
    return new THREE.Vector3(TARIMA.x + Math.cos(a) * r, Y_SUPERIOR + c.nivel + alto, TARIMA.z + Math.sin(a) * r);
  }
  let lat: number, tan = 0;
  if (np <= 3) lat = (carril - (np - 1) / 2) * 0.66;
  else {
    const filas = Math.ceil(np / 2);
    lat = ((carril % 2) - 0.5) * 0.92;
    tan = (Math.floor(carril / 2) - (filas - 1) / 2) * 0.66;
  }
  return new THREE.Vector3(c.x + c.nx * lat + c.tx * tan, Y_SUPERIOR + c.nivel + alto, c.z + c.nz * lat + c.tz * tan);
}

export function yawHacia(a: THREE.Vector3, b: THREE.Vector3): number {
  return Math.atan2(b.x - a.x, b.z - a.z);
}

/** Pone una ficha en su casilla, mirando hacia donde sigue la ruta. */
export function colocarFicha(f: Ficha, pos: number): void {
  const np = mundo.fichas.length;
  f.pos = pos;
  const p = posicionMundo(pos, f.i, np);
  f.viajero.grupo.position.copy(p);
  f.suelo = p.y;
  const c = ubicar(pos);
  f.yaw = c.anillo === 2 ? Math.atan2(TARIMA.nx, TARIMA.nz) + Math.PI : Math.atan2(c.tx, c.tz);
  f.viajero.grupo.rotation.y = f.yaw;
}

export { TARIMA_RADIO };
