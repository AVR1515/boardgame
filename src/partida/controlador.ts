import { NOMBRES } from '../director/director.ts';
import { VIAJEROS } from '../escena/viajeros/index.ts';
import { COLOR_JUGADOR } from '../escena/colores.ts';
// Controlador de la partida: une el motor (reglas), los rivales automáticos y el director (animación).
// El jugador humano es siempre el asiento 0. Los rivales responden con `vistaPara`, nunca ven cartas ocultas.
import { AZAR_POR_DIFICULTAD, aplicar, crearAzar, crearPartida, decidir, vistaPara } from '../motor/index.ts';
import type { Dificultad, Estado, Evento } from '../motor/index.ts';
import { director } from '../director/director.ts';
import { cargarGuardado, leer, poner, type Config } from './almacen.ts';

let azarBots: () => number = Math.random as () => number;
let probAzar = 0;
let humanos = 1;

/** Los rivales automáticos contestan todo lo suyo; se detiene cuando una persona tiene algo que decidir. */
function correrBots(estado: Estado, eventos: Evento[]): { estado: Estado; eventos: Evento[] } {
  for (;;) {
    const q = estado.pendientes.find((p) => p.jugador >= humanos);
    if (estado.gana !== null || !q) break;
    const r = aplicar(estado, { tipo: 'responder', jugador: q.jugador, valor: decidir(vistaPara(estado, q.jugador), q, azarBots, probAzar) });
    estado = r.estado;
    eventos.push(...r.eventos);
  }
  return { estado, eventos };
}

function ponerNombres(config: Config): void {
  const orden = [config.miViajero, ...VIAJEROS.map((_, i) => i).filter((i) => i !== config.miViajero)];
  orden.forEach((v, i) => { COLOR_JUGADOR[i] = VIAJEROS[v].color; });
  NOMBRES.forEach((_, i) => { NOMBRES[i] = i === 0 && config.humanos === 1 ? 'Tú' : VIAJEROS[orden[i]].apodo; });
}
const viajerosDe = (miViajero: number): number[] => [miViajero, ...VIAJEROS.map((_, i) => i).filter((i) => i !== miViajero)];

export interface OpcionesPartida { humanos?: number; tutorial?: boolean }

export async function nuevaPartida(np: number, dificultad: Dificultad, miViajero = 0, opc: OpcionesPartida = {}): Promise<void> {
  const config: Config = { np, dificultad, viajeros: viajerosDe(miViajero), miViajero, humanos: Math.min(opc.humanos ?? 1, np), tutorial: opc.tutorial };
  humanos = config.humanos;
  ponerNombres(config);
  const semilla = Math.floor(Math.random() * 2 ** 31);
  azarBots = crearAzar(semilla ^ 0x2545f491);
  probAzar = AZAR_POR_DIFICULTAD[dificultad];
  const r0 = crearPartida({ np, semilla });
  const r = correrBots(r0.estado, [...r0.eventos]);
  poner({
    pantalla: 'juego', pausa: false, historialAbierto: false, panel: null, listo: null, tutorial: opc.tutorial ? 0 : null, config, estado: r.estado,
    visual: { rumbo: null, rosa: 0, pos: Array(np).fill(0), ronda: 0, fichas: r0.estado.fichas.slice(), turno: null },
    mesa: null, rumboPopup: null, duelo: null, nube: null, faro: null, historial: [], resultado: null,
  });
  await director.prepararPartida(np);
  void director.reproducir(r.eventos);
}

/** Retoma la partida guardada: se coloca todo como estaba, sin repetir las animaciones. */
export async function continuarPartida(): Promise<boolean> {
  const g = cargarGuardado();
  if (!g) return false;
  const { estado, config } = g;
  humanos = config.humanos;
  ponerNombres(config);
  azarBots = crearAzar((estado.semilla ^ 0x2545f491) + estado.ronda * 7919);
  probAzar = AZAR_POR_DIFICULTAD[config.dificultad];
  poner({
    pantalla: 'juego', pausa: false, historialAbierto: false, panel: null, listo: null, tutorial: null, config, estado,
    visual: { rumbo: estado.rumbo, rosa: estado.rosa, pos: estado.pos.slice(), ronda: estado.ronda, fichas: estado.fichas.slice(), turno: null },
    mesa: null, rumboPopup: null, duelo: null, nube: null, faro: null, historial: g.historial ?? [], resultado: null,
  });
  await director.prepararPartida(config.np);
  director.restaurar(estado.pos, estado.rosa, estado.huellas, estado.fuera);
  return true;
}

/** Respuesta de una persona a su decisión pendiente (por defecto, el asiento 0). */
export function responder(valor: number, jugador = 0): void {
  const e = leer().estado;
  if (!e || e.gana !== null) return;
  const q = e.pendientes.find((p) => p.jugador === jugador);
  if (!q) return;
  const r0 = aplicar(e, { tipo: 'responder', jugador, valor });
  const r = correrBots(r0.estado, [...r0.eventos]);
  poner({ estado: r.estado });
  void director.reproducir(r.eventos);
}

export function volverAlInicio(): void {
  director.detener();
  poner({ pantalla: 'inicio', estado: null, pausa: false, panel: null, listo: null, tutorial: null, mesa: null, duelo: null, nube: null, faro: null, rumboPopup: null });
}
