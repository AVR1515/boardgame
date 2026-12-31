import { NOMBRES } from '../director/director.ts';
import { VIAJEROS } from '../escena/viajeros/index.ts';
// Controlador de la partida: une el motor (reglas), los rivales automáticos y el director (animación).
// El jugador humano es siempre el asiento 0. Los rivales responden con `vistaPara`, nunca ven cartas ocultas.
import { AZAR_POR_DIFICULTAD, aplicar, crearAzar, crearPartida, decidir, vistaPara } from '../motor/index.ts';
import type { Dificultad, Estado, Evento } from '../motor/index.ts';
import { director } from '../director/director.ts';
import { leer, poner } from './almacen.ts';

let azarBots: () => number = Math.random as () => number;
let probAzar = 0;

/** Los rivales automáticos contestan todo lo suyo; se detiene cuando el humano tiene algo que decidir. */
function correrBots(estado: Estado, eventos: Evento[]): { estado: Estado; eventos: Evento[] } {
  for (;;) {
    const q = estado.pendientes.find((p) => p.jugador !== 0);
    if (estado.gana !== null || !q) break;
    const r = aplicar(estado, { tipo: 'responder', jugador: q.jugador, valor: decidir(vistaPara(estado, q.jugador), q, azarBots, probAzar) });
    estado = r.estado;
    eventos.push(...r.eventos);
  }
  return { estado, eventos };
}

export async function nuevaPartida(np: number, dificultad: Dificultad, miViajero = 0): Promise<void> {
  // El jugador usa el viajero que escogió; los rivales reciben los demás en orden.
  const viajeros = [miViajero, ...VIAJEROS.map((_, i) => i).filter((i) => i !== miViajero)];
  NOMBRES.forEach((_, i) => { NOMBRES[i] = i === 0 ? 'Tú' : VIAJEROS[viajeros[i]].apodo; });
  const semilla = Math.floor(Math.random() * 2 ** 31);
  azarBots = crearAzar(semilla ^ 0x2545f491);
  probAzar = AZAR_POR_DIFICULTAD[dificultad];
  const r0 = crearPartida({ np, semilla });
  const r = correrBots(r0.estado, [...r0.eventos]);
  poner({
    pantalla: 'juego', pausa: false, historialAbierto: false, config: { np, dificultad, viajeros, miViajero }, estado: r.estado,
    visual: { rumbo: null, rosa: 0, pos: Array(np).fill(0), ronda: 0 },
    mesa: null, rumboPopup: null, duelo: null, nube: null, historial: [], resultado: null,
  });
  await director.prepararPartida(np);
  void director.reproducir(r.eventos);
}

/** Respuesta del jugador humano a su decisión pendiente. */
export function responder(valor: number): void {
  const e = leer().estado;
  if (!e || e.gana !== null) return;
  const q = e.pendientes.find((p) => p.jugador === 0);
  if (!q) return;
  const r0 = aplicar(e, { tipo: 'responder', jugador: 0, valor });
  const r = correrBots(r0.estado, [...r0.eventos]);
  poner({ estado: r.estado });
  void director.reproducir(r.eventos);
}

export function volverAlInicio(): void {
  director.detener();
  poner({ pantalla: 'inicio', estado: null, pausa: false, mesa: null, duelo: null, nube: null, rumboPopup: null });
}
