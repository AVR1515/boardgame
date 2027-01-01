// Director: convierte la lista ordenada de eventos del motor en una fila de animaciones, cámara y sonido.
// Nunca decide reglas: solo cuenta lo que el motor ya resolvió.
import * as THREE from 'three';
import type { Evento } from '../motor/index.ts';
import { META, PALOS, frase } from '../motor/index.ts';
import { colocarFicha, mundo, posicionMundo, yawHacia, type Ficha } from '../escena/mundo.ts';
import { anima, cancelarTodo, espera, mezcla, reloj, suave } from './tiempo.ts';
import { sonidos } from './sonido.ts';
import { useAjustes } from '../ajustes.ts';
import { leer, poner as ponerJuego, type CartaMesa } from '../partida/almacen.ts';

export const NOMBRES = ['Tú', 'Luis', 'Sofía', 'Leo', 'Marta', 'Iván'];
const ALTO_SALTO = 0.95;
const DUR_SALTO = 0.28;

const ajustes = (p: { ocupado?: boolean; leyenda?: string }) => useAjustes.getState().fijar(p);

// ── Estado visual compartido con la interfaz ──────────────────────────────
function fijarPos(i: number, pos: number): void {
  const v = leer().visual;
  const p = v.pos.slice(); p[i] = pos;
  ponerJuego({ visual: { ...v, pos: p } });
}
function editarMesa(j: number, cambio: (c: CartaMesa) => Partial<CartaMesa>): void {
  const m = leer().mesa; if (!m) return;
  ponerJuego({ mesa: m.map((c) => (c.jugador === j ? { ...c, ...cambio(c) } : c)) });
}
function anotar(ev: Evento, l: string): void {
  const h = leer().historial.map((x) => ({ ...x, lineas: x.lineas.slice() }));
  if (ev.t === 'ronda_inicio' || !h.length) h.push({ ronda: ev.t === 'ronda_inicio' ? ev.ronda : 0, lineas: [] });
  h[h.length - 1].lineas.push(l);
  ponerJuego({ historial: h });
}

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
    p.set(mezcla(a.x, b.x, u), mezcla(a.y, b.y, u) + 4 * alto * u * (1 - u), mezcla(a.z, b.z, u));
    f.suelo = mezcla(a.y, b.y, suave(u));
    v.fijarAplaste(-0.55 * Math.sin(Math.PI * u) + sqIni * Math.max(0, 1 - u * 5));
  });
  v.grupo.position.copy(b);
  f.suelo = b.y;
  f.pos = hasta;
  fijarPos(f.i, hasta);
  mundo.polvo(b);
  sonidos.aterriza();
  const resto = opc.ultimo ? 0 : 0.3;
  await anima(opc.ultimo ? 0.2 : 0.07, (u) => { v.fijarAplaste(mezcla(0.55, resto, suave(u))); });
}

/** Mueve una ficha casilla por casilla (adelante o atrás). Nunca se desliza ni aparece de golpe. */
export async function moverFicha(f: Ficha, hasta: number, opc: { alto?: number } = {}): Promise<void> {
  // La meta es una sola tarima: pasarse de la meta no hace dar más saltos.
  hasta = Math.min(hasta, META);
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
    anima(0.9, (u) => { const e = suave(u); a.viajero.grupo.position.set(mezcla(pa.x, pb.x, e), mezcla(pa.y, pb.y, e) + 4 * 2.6 * u * (1 - u), mezcla(pa.z, pb.z, e)); a.viajero.grupo.rotation.y += 0.28; a.viajero.fijarAplaste(-0.4 * Math.sin(Math.PI * u)); }),
    anima(0.9, (u) => { const e = suave(u); b.viajero.grupo.position.set(mezcla(pb.x, pa.x, e), mezcla(pb.y, pa.y, e) + 4 * 1.6 * u * (1 - u), mezcla(pb.z, pa.z, e)); b.viajero.grupo.rotation.y -= 0.28; b.viajero.fijarAplaste(-0.4 * Math.sin(Math.PI * u)); }),
  ]);
  const posA = a.pos; a.pos = b.pos; b.pos = posA;
  colocarFicha(a, a.pos); colocarFicha(b, b.pos);
  fijarPos(a.i, a.pos); fijarPos(b.i, b.pos);
  mundo.polvo(posicionMundo(a.pos, a.i, np)); mundo.polvo(posicionMundo(b.pos, b.i, np));
  sonidos.aterriza();
  a.viajero.fijarAplaste(0); b.viajero.fijarAplaste(0);
}

function celebrar(f: Ficha, seg = 1.5) { sonidos.celebra(); f.viajero.emocion('celebra', seg); }

// ── Cola de eventos ───────────────────────────────────────────────────────
let cola: Promise<void> = Promise.resolve();
let enCola = 0;
let generacion = 0;

async function evento(ev: Evento, evs: Evento[], k: number): Promise<number> {
  const f = (i: number) => mundo.fichas[i];
  const l = frase(ev, NOMBRES, leer().config.humanos === 1 ? 0 : null);
  if (l) { anotar(ev, l); ajustes({ leyenda: l }); }
  else if (ev.t === 'ronda_inicio') anotar(ev, `Ronda ${ev.ronda}`);
  switch (ev.t) {
    case 'ronda_inicio': {
      const v = leer().visual;
      ponerJuego({ mesa: null, duelo: null, nube: null, visual: { ...v, rumbo: ev.rumbo, ronda: ev.ronda }, rumboPopup: ev.rumbo });
      mundo.camara?.general();
      await espera(0.95);
      ponerJuego({ rumboPopup: null });
      return 0;
    }
    case 'turno': {
      const v = leer().visual;
      ponerJuego({ mesa: null, visual: { ...v, turno: ev.jugador } });
      mundo.camara?.seguir(f(ev.jugador).viajero.grupo);
      await espera(0.35);
      return 0;
    }
    case 'carta_jugada': {
      // La carta se juega boca arriba sobre la mesa: todos la ven.
      ponerJuego({ mesa: [{ jugador: ev.jugador, carta: ev.carta, volteada: false }] });
      await espera(0.25);
      ponerJuego({ mesa: [{ jugador: ev.jugador, carta: ev.carta, volteada: true }] });
      sonidos.sorpresa();
      await espera(0.7);
      return 0;
    }
    case 'valor_carta':
      editarMesa(ev.jugador, () => ({ pasos: ev.pasos, casa: ev.casa, manda: ev.manda }));
      await espera(ev.casa || ev.manda ? 0.9 : 0.55);
      return 0;
    case 'descanso':
      sonidos.relevo();
      await espera(0.7);
      return 0;
    case 'espejo':
      editarMesa(ev.jugador, (c) => ({ carta: ev.carta, copiaDe: ev.de, volteada: true, version: (c.version ?? 0) + 1 }));
      await espera(0.8);
      return 0;
    case 'companeros':
      ev.jugadores.forEach((j) => editarMesa(j, () => ({ companero: true })));
      // Se miran entre sí, se saludan y un lazo de luz los une.
      ev.jugadores.forEach((j, a) => {
        const vecino = f(ev.jugadores[(a + 1) % ev.jugadores.length]);
        f(j).viajero.grupo.rotation.y = yawHacia(f(j).viajero.grupo.position, vecino.viajero.grupo.position);
        f(j).viajero.emocion('celebra', 1.3);
      });
      sonidos.companeros();
      await mundo.efectos?.lazo(ev.jugadores, 1.3);
      return 0;
    case 'ultima_ronda':
      celebrar(f(ev.jugador), 1.6);
      await espera(0.9);
      return 0;
    case 'giro_rosa': {
      mundo.camara?.rosa();
      await espera(0.4);
      await mundo.rosa?.girarA(ev.rosa);
      ponerJuego({ visual: { ...leer().visual, rosa: ev.rosa } });
      mundo.zonas?.resplandor(ev.zona, ev.palo);
      await espera(0.6);
      return 0;
    }
    case 'rosa_cuarto': {
      await mundo.rosa?.girarA(ev.rosa);
      ponerJuego({ visual: { ...leer().visual, rosa: ev.rosa } });
      // Al asentarse la rosa, cada zona se ilumina con su nuevo palo.
      for (let z = 0; z < 4; z++) mundo.zonas?.resplandor(z, PALOS[(z - ev.rosa + 8) % 4]);
      await espera(0.6);
      return 0;
    }
    case 'relevo':
      await relevo(f(ev.jugador), f(ev.con));
      return 0;
    case 'huella_dejada':
      await mundo.huellas?.dejar(ev.casilla, ev.carta);
      return 0;
    case 'huella_recogida': {
      const fi = f(ev.jugador);
      mundo.camara?.seguir(fi.viajero.grupo);
      await mundo.huellas?.recoger(ev.casilla);
      await mundo.huellas?.dejar(ev.casilla, ev.dejada);
      return 0;
    }
    case 'avance': {
      await moverFicha(f(ev.jugador), ev.hasta, { alto: ev.hasta - ev.desde >= 6 ? 1.15 : ALTO_SALTO });
      if (ev.motivo === 'atajo' || ev.hasta - ev.desde >= 8) celebrar(f(ev.jugador), 1.0);
      if (ev.motivo === 'carta') mundo.camara?.general();
      await espera(0.15);
      return 0;
    }
    case 'ficha': {
      ponerJuego({ visual: { ...leer().visual, fichas: ev.fichas } });
      f(ev.jugador).viajero.emocion('triste', 1.4);
      sonidos.triste();
      if (ev.a !== null) { f(ev.a).viajero.emocion('celebra', 1.2); }
      await espera(0.9);
      return 0;
    }
    case 'ficha_mas': {
      ponerJuego({ visual: { ...leer().visual, fichas: ev.fichas } });
      celebrar(f(ev.jugador), 1.0);
      await espera(0.8);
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
    case 'suerte':
      await espera(1.1);
      return 0;
    case 'faro': {
      // Solo se muestra a quien mira (en la partida de una persona, el asiento 0).
      const humanos = leer().config.humanos;
      if (ev.para < humanos) {
        ponerJuego({ faro: { jugador: ev.jugador, de: ev.de, cartas: ev.cartas } });
        await espera(2.6);
        ponerJuego({ faro: null });
      }
      return 0;
    }
    case 'eliminado': {
      const fi = f(ev.jugador);
      mundo.camara?.seguir(fi.viajero.grupo);
      fi.viajero.emocion('triste', 1.6);
      await espera(1.0);
      await anima(0.5, (u) => { fi.viajero.grupo.scale.setScalar(1 - suave(u)); });
      fi.viajero.grupo.visible = false;
      fi.viajero.grupo.scale.setScalar(1);
      return 0;
    }
    case 'duelo': {
      const a = f(ev.retador), b = f(ev.rival);
      const np = mundo.fichas.length;
      const m = posicionMundo(a.pos, a.i, np).add(posicionMundo(b.pos, b.i, np)).multiplyScalar(0.5);
      mundo.camara?.enfocar(m, 11);
      ponerJuego({ mesa: null, duelo: { retador: ev.retador, rival: ev.rival, cartaRetador: ev.cartaRetador, cartaRival: ev.cartaRival, ganador: ev.ganador, revelado: false } });
      await espera(1.0);
      ponerJuego({ duelo: { ...leer().duelo!, revelado: true } });
      sonidos.sorpresa();
      if (ev.ganador !== null) { f(ev.ganador).viajero.emocion('celebra', 1); f(ev.ganador === ev.retador ? ev.rival : ev.retador).viajero.emocion('triste', 1); }
      await espera(1.2);
      ponerJuego({ duelo: null });
      mundo.camara?.general();
      return 0;
    }
    case 'adivina_prediccion':
      ponerJuego({ nube: { jugador: ev.jugador, de: ev.de, palo: ev.palo } });
      await espera(1.3);
      ponerJuego({ nube: null });
      return 0;
    case 'adivina_resultado':
      if (ev.acierto) { f(ev.de).viajero.emocion('sorpresa', 0.9); sonidos.sorpresa(); }
      await espera(0.5);
      return 0;
    case 'partida_terminada': {
      const g = f(ev.ganador);
      ponerJuego({ mesa: null });
      mundo.camara?.seguir(g.viajero.grupo);
      await espera(0.6);
      mundo.camara?.enfocar(new THREE.Vector3(0, 3.6, 0), 21, 0.78);
      await mundo.efectos?.podio(ev.ranking);
      sonidos.fanfarria();
      mundo.efectos?.confeti();
      await espera(2.2);
      ponerJuego({ resultado: { ganador: ev.ganador, ranking: ev.ranking, ronda: ev.ronda }, pantalla: 'resultados' });
      return 0;
    }
    default:
      // Sucesos sin animación propia (mano amiga, relevo sin efecto…): se deja leer la frase un instante.
      if (l) await espera(0.45);
      return 0;
  }
}

export const director = {
  /** Reproduce eventos en orden; si ya hay animaciones en marcha, se forma una fila. */
  reproducir(evs: Evento[]): Promise<void> {
    enCola++;
    ajustes({ ocupado: true }); // en el mismo instante: la interfaz no debe mostrar la siguiente decisión todavía
    const gen = generacion;
    cola = cola.then(async () => {
      try {
        for (let k = 0; k < evs.length && gen === generacion; k++) k += await evento(evs[k], evs, k);
      } catch (e) {
        console.error('Error en el director', e);
      } finally {
        enCola--;
        if (enCola <= 0) {
          enCola = 0;
          mundo.camara?.general();
          reloj.saltar = false;
          ajustes({ ocupado: false });
        }
      }
    });
    return cola;
  },
  /** Espera a que las fichas existan (la escena puede estar creándolas) y deja todo como al empezar. */
  async prepararPartida(np: number): Promise<void> {
    this.detener();
    for (let i = 0; i < 300 && mundo.fichas.length !== np; i++) await new Promise((r) => setTimeout(r, 20));
    this.reiniciar();
  },
  /** Coloca fichas, rosa y huellas como estaban al guardar, sin animar el camino. */
  restaurar(pos: number[], rosa: number, huellas: Record<number, import('../motor/index.ts').Carta>, fuera: boolean[] = []): void {
    mundo.fichas.forEach((fi) => { colocarFicha(fi, pos[fi.i] ?? 0); fi.viajero.grupo.visible = !fuera[fi.i]; });
    mundo.rosa?.fijar(rosa);
    Object.entries(huellas).forEach(([c, carta]) => { void mundo.huellas?.dejar(Number(c), carta); });
  },
  /** Corta lo que esté en marcha (al salir de la partida). */
  detener(): void {
    generacion++;
    cancelarTodo();
    reloj.saltar = false;
    enCola = 0;
    ajustes({ ocupado: false, leyenda: '' });
  },
  /** Pone las fichas en la salida y la rosa como al empezar. */
  reiniciar(): void {
    mundo.fichas.forEach((fi) => { fi.viajero.fijarAplaste(0); fi.viajero.grupo.visible = true; colocarFicha(fi, 0); });
    mundo.rosa?.fijar(0);
    mundo.huellas?.limpiar();
    mundo.efectos?.limpiar();
    mundo.camara?.general();
    ajustes({ leyenda: '' });
  },
  saltarAnimacion(): void { reloj.saltar = true; },

  // ── Pruebas sueltas de la fase 2 (ruta ?prueba) ──
  async demoSaltar(jugador: number, pasos: number): Promise<void> {
    cola = cola.then(async () => {
      ajustes({ ocupado: true });
      const fi = mundo.fichas[jugador];
      await moverFicha(fi, fi.pos + pasos);
      if (pasos >= 3) celebrar(fi, 1.4);
      await espera(0.4);
      mundo.camara?.general(); reloj.saltar = false; ajustes({ ocupado: false });
    });
    return cola;
  },
  async demoRosa(rosa: number): Promise<void> {
    cola = cola.then(async () => {
      ajustes({ ocupado: true });
      mundo.camara?.rosa(); await espera(0.4);
      await mundo.rosa?.girarA(rosa);
      for (let z = 0; z < 4; z++) mundo.zonas?.resplandor(z, PALOS[(z - rosa + 8) % 4]);
      await espera(0.9);
      mundo.camara?.general(); reloj.saltar = false; ajustes({ ocupado: false });
    });
    return cola;
  },
  demoEmocion(jugador: number, e: 'celebra' | 'sorpresa' | 'triste'): void {
    const fi = mundo.fichas[jugador];
    if (e === 'celebra') sonidos.celebra(); else if (e === 'sorpresa') sonidos.sorpresa(); else sonidos.triste();
    fi.viajero.emocion(e, 1.8);
  },
};
