import { aplicar, crearPartida, decidir, vistaPara, crearAzar } from '../../src/motor-clasico/index.ts';
import type { Carta, Estado, Evento, Palo, Giro } from '../../src/motor-clasico/index.ts';

let nid = 1000;
export const N = (k: Palo, n: number): Carta => ({ id: nid++, k, n });
export const G = (g: Giro): Carta => ({ id: nid++, g });

export interface Preparacion {
  np?: number;
  pos?: number[];
  /** Cartas del inicio de la mano de cada jugador (se completa a cuatro con 1 de Flor). */
  manos?: Carta[][];
  rumbo?: Palo;
  rosa?: number;
  huellas?: Record<number, Carta>;
  semilla?: number;
}

export class Mesa {
  e: Estado;
  ev: Evento[] = [];
  azar = crearAzar(7);

  constructor(p: Preparacion = {}) {
    const np = p.np ?? 4;
    const r = crearPartida({ np, semilla: p.semilla ?? 1 });
    this.e = structuredClone(r.estado);
    this.e.rumbo = p.rumbo ?? 'mar';
    this.e.rosa = p.rosa ?? 0;
    this.e.pos = p.pos ? p.pos.slice() : Array(np).fill(0);
    this.e.huellas = p.huellas ? { ...p.huellas } : {};
    for (let i = 0; i < np; i++) {
      const m = (p.manos?.[i] ?? []).slice();
      while (m.length < 4) m.push(N('flor', 1));
      this.e.mano[i] = m;
    }
    this.e.pendientes = this.e.pendientes.map((q) => ({ ...q, opciones: [0, 1, 2, 3] }));
  }

  resp(jugador: number, valor: number): this {
    const r = aplicar(this.e, { tipo: 'responder', jugador, valor });
    this.e = r.estado;
    this.ev.push(...r.eventos);
    return this;
  }

  /** Cada jugador escoge la carta de ese índice de su mano. */
  cartas(...indices: number[]): this {
    indices.forEach((x, i) => this.resp(i, x));
    return this;
  }

  /** Responde con los rivales automáticos las decisiones extra hasta que empiece la siguiente elección de cartas. */
  cerrarRonda(): this {
    while (this.e.gana === null && this.e.pendientes.length && this.e.pendientes[0].tipo !== 'carta') {
      const q = this.e.pendientes[0];
      this.resp(q.jugador, decidir(vistaPara(this.e, q.jugador), q, this.azar, 0));
    }
    return this;
  }

  de<T extends Evento['t']>(t: T): Extract<Evento, { t: T }>[] {
    return this.ev.filter((x): x is Extract<Evento, { t: T }> => x.t === t);
  }
}
