// Juega partidas completas con rivales automáticos. Sirve para las pruebas, la simulación y el laboratorio.

import type { Estado, Evento } from './tipos.ts';
import { aplicar, crearPartida, vistaPara } from './motor.ts';
import { crearAzar } from './rng.ts';
import { decidir } from './bots.ts';

export interface OpcionesPartida {
  np: number;
  semilla: number;
  /** Probabilidad de escoger carta al azar por jugador (1 = siempre al azar). Por omisión 0 (difícil). */
  azar?: number[];
  /** Fichas de vida iniciales (por omisión FICHAS_INICIALES). */
  fichas?: number;
  /** Se llama con cada estado intermedio (para verificar invariantes). */
  alCambiar?: (e: Estado, eventos: Evento[]) => void;
  guardarEventos?: boolean;
  /** Para no quedarse en un bucle si hubiera un error: tope de acciones. */
  maxAcciones?: number;
}

export interface ResumenPartida {
  ganador: number;
  rondas: number;
  estado: Estado;
  eventos: Evento[];
  acciones: number;
}

export function jugarPartida(o: OpcionesPartida): ResumenPartida {
  const azarBots = crearAzar(o.semilla ^ 0x5bd1e995);
  let r = crearPartida({ np: o.np, semilla: o.semilla, fichas: o.fichas });
  const todos: Evento[] = o.guardarEventos ? [...r.eventos] : [];
  o.alCambiar?.(r.estado, r.eventos);
  let n = 0;
  const max = o.maxAcciones ?? 100000;
  while (r.estado.gana === null) {
    if (++n > max) throw new Error('La partida no termina');
    const q = r.estado.pendientes[0];
    const valor = decidir(vistaPara(r.estado, q.jugador), q, azarBots, o.azar?.[q.jugador] ?? 0);
    r = aplicar(r.estado, { tipo: 'responder', jugador: q.jugador, valor });
    if (o.guardarEventos) todos.push(...r.eventos);
    o.alCambiar?.(r.estado, r.eventos);
  }
  return { ganador: r.estado.gana, rondas: r.estado.ronda, estado: r.estado, eventos: todos, acciones: n };
}
