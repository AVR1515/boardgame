// Director: convierte la lista ordenada de eventos del motor en una fila de animaciones, cámara y sonido.
// Nunca decide reglas: solo cuenta lo que el motor ya resolvió.
import type { Evento } from '../motor/index.ts';
import { PALOS, frase } from '../motor/index.ts';
import { colocarFicha, mundo, posicionMundo, yawHacia, type Ficha } from '../escena/mundo.ts';
import { Y_SUPERIOR } from '../escena/Tablero.tsx';
import { anima, espera, mezcla, reloj, suave } from './tiempo.ts';
import { sonidos } from './sonido.ts';
import { useAjustes } from '../ajustes.ts';

export const NOMBRES = ['Tú', 'Luis', 'Sofía', 'Leo', 'Marta', 'Iván'];
const ALTO_SALTO = 0.95;
const DUR_SALTO = 0.28;

const poner = (p: { ocupado?: boolean; leyenda?: string }) => useAjustes.getState().fijar(p);

/** Gira hacia un ángulo por el camino más corto. */
function yawCerca(a: number, b: number, u: number): number {
  let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2;
  return a + d * u;
}

/** Salto de una casilla a la siguiente: anticipación, arco, estiramiento, caída con polvo. */
async function saltoCasilla(f: Ficha, hasta: number, opc: { primero: boolean; ultimo: boolean; indice: number; alto?: number }): Promise<void> {
  const np = mundo.fichas.length;
  const a = posicionMundo(f.pos, f.i, np), b = posicionMundo(hasta, f.i, np);
  const yaw1 = yawHacia(a, b), yaw0 = f.yaw;
  const v = f.viajero;
  if (opc.primero) {
    await anima(0.16, (u) => { v.fijarAplaste(0.6 * suave(u)); v.grupo.rotation.y = yawCerca(yaw0, yaw1, suave(u)); });
  } else {
    v.grupo.rotation.y = yaw1;
  }
  f.yaw = yaw1;
  const sqIni = opc.primero ? 0.6 : 0.3;
  sonidos.salto(opc.indice);
  const alto = opc.alto ?? ALTO_SALTO;
  await anima(DUR_SALTO, (u) => {
    const p = v.grupo.position;
    p.set(mezcla(a.x, b.x, u), Y_SUPERIOR + 4 * alto * u * (1 - u), mezcla(a.z, b.z, u));
    v.fijarAplaste(-0.55 * Math.sin(Math.PI * u) + sqIni * Math.max(0, 1 - u * 5));
  });
  v.grupo.position.copy(b);
  f.pos = hasta;
  mundo.polvo(b);
  sonidos.aterriza();
  const resto = opc.ultimo ? 0 : 0.3;
  await anima(opc.ultimo ? 0.2 : 0.07, (u) => { v.fijarAplaste(mezcla(0.55, resto, suave(u))); });
}

/** Mueve una ficha casilla por casilla (adelante o atrás). Nunca se desliza ni aparece de golpe. */
export async function moverFicha(f: Ficha, hasta: number, opc: { alto?: number } = {}): Promise<void> {
  const dir = Math.sign(hasta - f.pos);
  if (!dir) return;
  mundo.camara?.seguir(f.viajero.grupo);
  const n = Math.abs(hasta - f.pos);
  for (let k = 0; k < n; k++) {
    await saltoCasilla(f, f.pos + dir, { primero: k === 0, ultimo: k === n - 1, indice: k, alto: opc.alto });
  }
  f.viajero.fijarAplaste(0);
}

/** Relevo: los dos personajes cruzan por el aire. */
async function relevo(a: Ficha, b: Ficha): Promise<void> {
  const np = mundo.fichas.length;
  const pa = posicionMundo(a.pos, a.i, np), pb = posicionMundo(b.pos, b.i, np);
  const medio = pa.clone().add(pb).multiplyScalar(0.5);
  mundo.camara?.enfocar(medio, 13);
  await espera(0.25);
  sonidos.relevo();
  await Promise.all([
    anima(0.9, (u) => { const e = suave(u); a.viajero.grupo.position.set(mezcla(pa.x, pb.x, e), Y_SUPERIOR + 4 * 2.6 * u * (1 - u), mezcla(pa.z, pb.z, e)); a.viajero.grupo.rotation.y += 0.28; a.viajero.fijarAplaste(-0.4 * Math.sin(Math.PI * u)); }),
    anima(0.9, (u) => { const e = suave(u); b.viajero.grupo.position.set(mezcla(pb.x, pa.x, e), Y_SUPERIOR + 4 * 1.6 * u * (1 - u), mezcla(pb.z, pa.z, e)); b.viajero.grupo.rotation.y -= 0.28; b.viajero.fijarAplaste(-0.4 * Math.sin(Math.PI * u)); }),
  ]);
  const posA = a.pos; a.pos = b.pos; b.pos = posA;
  colocarFicha(a, a.pos); colocarFicha(b, b.pos);
  mundo.polvo(posicionMundo(a.pos, a.i, np)); mundo.polvo(posicionMundo(b.pos, b.i, np));
  sonidos.aterriza();
  a.viajero.fijarAplaste(0); b.viajero.fijarAplaste(0);
}

function celebrar(f: Ficha, seg = 1.5) { sonidos.celebra(); f.viajero.emocion('celebra', seg); }

let cola: Promise<void> = Promise.resolve();

async function evento(ev: Evento, evs: Evento[], k: number): Promise<number> {
  const f = (i: number) => mundo.fichas[i];
  const l = frase(ev, NOMBRES, 0);
  if (l) poner({ leyenda: l });
  switch (ev.t) {
    case 'ronda_inicio':
      mundo.camara?.general();
      await espera(0.25);
      return 0;
    case 'giro_rosa': {
      mundo.camara?.rosa();
      await espera(0.4);
      await mundo.rosa?.girarA(ev.rosa);
      mundo.zonas?.resplandor(ev.zona, ev.palo);
      await espera(0.6);
      return 0;
    }
    case 'rosa_cuarto': {
      mundo.camara?.rosa();
      await espera(0.4);
      await mundo.rosa?.girarA(ev.rosa);
      // Al asentarse la rosa, cada zona se ilumina con su nuevo palo.
      for (let z = 0; z < 4; z++) mundo.zonas?.resplandor(z, PALOS[(z - ev.rosa + 8) % 4]);
      await espera(0.7);
      return 0;
    }
    case 'relevo':
      await relevo(f(ev.jugador), f(ev.con));
      return 0;
    case 'avance': {
      // Los avances de la ronda se cuentan del que más avanza al que menos (el motor los emite por asiento).
      if (ev.motivo === 'ronda') {
        const lote: Extract<Evento, { t: 'avance' }>[] = [];
        let j = k;
        while (j < evs.length && evs[j].t === 'avance' && (evs[j] as typeof ev).motivo === 'ronda') lote.push(evs[j++] as typeof ev);
        lote.sort((x, y) => y.hasta - y.desde - (x.hasta - x.desde));
        for (const a of lote) {
          const ficha = f(a.jugador);
          await moverFicha(ficha, a.hasta, { alto: a.hasta - a.desde >= 4 ? 1.15 : ALTO_SALTO });
          if (a === lote[0] && a.hasta - a.desde >= 3) { celebrar(ficha, 1.1); await espera(0.3); }
        }
        mundo.camara?.general();
        await espera(0.2);
        return lote.length - 1;
      }
      await moverFicha(f(ev.jugador), ev.hasta);
      if (ev.motivo === 'atajo' || ev.motivo === 'duelo' || ev.motivo === 'adivina') celebrar(f(ev.jugador), 1.0);
      await espera(0.15);
      return 0;
    }
    case 'retroceso': {
      const fi = f(ev.jugador);
      fi.viajero.emocion('triste', 1.6);
      sonidos.triste();
      await espera(0.4);
      await moverFicha(fi, ev.hasta, { alto: 0.55 });
      return 0;
    }
    case 'ronda_ganada':
      return 0;
    case 'partida_terminada': {
      const g = f(ev.ganador);
      mundo.camara?.seguir(g.viajero.grupo);
      await espera(0.6);
      celebrar(g, 3);
      await espera(2.4);
      return 0;
    }
    default:
      // Sucesos sin animación propia todavía (cartas, compañeros…): se deja leer la frase un instante.
      if (l) await espera(ev.t === 'cartas_reveladas' ? 0.8 : 0.4);
      return 0;
  }
}

export const director = {
  /** Reproduce eventos en orden; si ya hay animaciones en marcha, se forma una fila. */
  reproducir(evs: Evento[]): Promise<void> {
    cola = cola.then(async () => {
      poner({ ocupado: true });
      try {
        for (let k = 0; k < evs.length; k++) k += await evento(evs[k], evs, k);
      } catch (e) {
        console.error('Error en el director', e);
      } finally {
        mundo.camara?.general();
        reloj.saltar = false;
        poner({ ocupado: false });
      }
    });
    return cola;
  },
  /** Pone las fichas en la salida y la rosa como al empezar. */
  reiniciar(): void {
    mundo.fichas.forEach((f) => { f.viajero.fijarAplaste(0); colocarFicha(f, 0); });
    mundo.rosa?.fijar(0);
    mundo.camara?.general();
    poner({ leyenda: '' });
  },
  saltarAnimacion(): void { reloj.saltar = true; },
  /** Demo suelta, sin motor: mueve la ficha del jugador. */
  async demoSaltar(jugador: number, pasos: number): Promise<void> {
    cola = cola.then(async () => {
      poner({ ocupado: true });
      const fi = mundo.fichas[jugador];
      await moverFicha(fi, fi.pos + pasos);
      if (pasos >= 3) celebrar(fi, 1.4);
      await espera(0.4);
      mundo.camara?.general(); reloj.saltar = false; poner({ ocupado: false });
    });
    return cola;
  },
  async demoRosa(rosa: number): Promise<void> {
    cola = cola.then(async () => {
      poner({ ocupado: true });
      mundo.camara?.rosa(); await espera(0.4);
      await mundo.rosa?.girarA(rosa);
      for (let z = 0; z < 4; z++) mundo.zonas?.resplandor(z, PALOS[(z - rosa + 8) % 4]);
      await espera(0.9);
      mundo.camara?.general(); reloj.saltar = false; poner({ ocupado: false });
    });
    return cola;
  },
  demoEmocion(jugador: number, e: 'celebra' | 'sorpresa' | 'triste'): void {
    const fi = mundo.fichas[jugador];
    if (e === 'celebra') sonidos.celebra(); else if (e === 'sorpresa') sonidos.sorpresa(); else sonidos.triste();
    fi.viajero.emocion(e, 1.8);
  },
};
