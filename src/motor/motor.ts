// Motor de reglas de Rumbo por turnos.
//
// aplicar(estado, accion) → { estado nuevo, eventos ordenados }. Sin generadores: toda decisión
// pendiente vive en `estado.pendientes` y el paso en curso en `estado.etapa` + `estado.ctx`,
// así que el estado completo se puede guardar como JSON a mitad de partida.
// Sin React, sin Three.js y sin tiempos.
//
// Cada ronda: se vira un rumbo y cada jugador tiene UN turno, uno tras otro. En su turno juega una carta
// (o descansa), avanza, cumple la casilla donde cae y repone. Al final de la ronda la rosa gira un cuarto.

import type {
  Accion, Carta, CartaNumero, Config, Estado, Evento, MotivoAvance, MotivoFicha, Palo, Pregunta, Resultado, SuerteTipo, TipoPregunta, Vista,
} from './tipos.ts';
import { DESCANSAR } from './tipos.ts';
import { barajar, siguienteAzar } from './rng.ts';
import { FICHAS_INICIALES, GIROS, META, N, PALOS, SUERTES, desglose, esGiro, esNumero, paloDeZona, tipoCasilla, zona } from './reglas.ts';

export class ErrorMotor extends Error {}

const rango = (n: number): number[] => Array.from({ length: n }, (_, i) => i);

// ─── Creación ──────────────────────────────────────────────────────────────

export function crearPartida(config: Config): Resultado {
  const { np, semilla } = config;
  if (!Number.isInteger(np) || np < 2 || np > 6) throw new ErrorMotor('Rumbo se juega de 2 a 6 jugadores.');
  const e: Estado = {
    version: 3, np, semilla, rng: semilla | 0, etapa: 'inicio_ronda', ronda: 0, inicial: 0,
    pos: rango(np).map(() => 0), mano: rango(np).map(() => []), mazo: [], descarte: [], mazoRumbo: [],
    rosa: 0, rumbo: null, huellas: {}, ultima: null, pendientes: [],
    ctx: nuevoCtx(), gana: null,
    fichas: rango(np).map(() => config.fichas ?? FICHAS_INICIALES), fichasMax: config.fichas ?? FICHAS_INICIALES,
    salta: rango(np).map(() => false), mazoSuerte: [], fuera: rango(np).map(() => false), ordenFuera: [],
    stats: { casa: 0, rumbo: 0, comp: 0, huella: 0, adivina: 0, descansos: 0, rondas: 0, eliminados: 0, porFichas: 0, casillas: {} },
  };
  const ev: Evento[] = [{ t: 'partida_creada', np, semilla }];
  let id = 0;
  PALOS.forEach((k) => { for (let n = 1; n <= 9; n++) e.mazo.push({ id: id++, k, n }); });
  GIROS.forEach((g) => { for (let i = 0; i < 3; i++) e.mazo.push({ id: id++, g }); });
  barajar(e, e.mazo);
  e.inicial = Math.floor(siguienteAzar(e) * np);
  for (let i = 0; i < np; i++) for (let x = 0; x < 4; x++) {
    const c = roba(e, ev)!;
    e.mano[i].push(c);
    ev.push({ t: 'carta_robada', jugador: i, indice: x, carta: c, para: i });
  }
  correr(e, ev);
  return { estado: e, eventos: ev };
}

function nuevoCtx(): Estado['ctx'] {
  return { orden: [], t: 0, sub: 'pedir', resp: {}, carta: null, efectiva: null, deja: false, pasos: 0, desde: 0, companero: -1, rival: -1, avisada: false, llegada: [] };
}

// ─── Acciones ──────────────────────────────────────────────────────────────

export function aplicar(estado: Estado, accion: Accion): Resultado {
  if (estado.gana !== null) throw new ErrorMotor('La partida ya terminó.');
  const e = structuredClone(estado);
  const ev: Evento[] = [];
  const idx = e.pendientes.findIndex((p) => p.jugador === accion.jugador);
  if (idx < 0) throw new ErrorMotor(`El jugador ${accion.jugador} no tiene nada que decidir.`);
  const p = e.pendientes[idx];
  if (!p.opciones.includes(accion.valor)) throw new ErrorMotor(`Respuesta no válida para «${p.tipo}».`);
  e.pendientes.splice(idx, 1);
  e.ctx.resp[p.jugador] = { tipo: p.tipo, valor: accion.valor };
  // Si aún falta alguna respuesta simultánea (el Duelo), esperamos.
  if (e.pendientes.length === 0) correr(e, ev);
  return { estado: e, eventos: ev };
}

/** Todo lo que un jugador puede ver. Los rivales automáticos reciben solo esto. */
export function vistaPara(e: Estado, yo: number): Vista {
  return {
    yo, np: e.np, ronda: e.ronda, pos: e.pos.slice(), mano: e.mano[yo].slice(),
    cartasEnMano: e.mano.map((m) => m.length), fichas: e.fichas.slice(), fuera: e.fuera.slice(), rumbo: e.rumbo, rosa: e.rosa,
    huellas: { ...e.huellas }, ultima: e.ultima ? { jugador: e.ultima.jugador, carta: { ...e.ultima.carta } } : null,
  };
}

// ─── Utilidades internas ───────────────────────────────────────────────────

function roba(e: Estado, ev: Evento[]): Carta | null {
  if (!e.mazo.length) {
    if (!e.descarte.length) return null; // no quedan cartas (caso extremo)
    e.mazo = barajar(e, e.descarte);
    e.descarte = [];
    ev.push({ t: 'mazo_barajado', mazo: 'principal', cantidad: e.mazo.length });
  }
  return e.mazo.pop()!;
}

function preguntar(e: Estado, p: Pregunta): void {
  e.pendientes.push(p);
}

function tomar(e: Estado, jugador: number, tipo: TipoPregunta): number | undefined {
  const r = e.ctx.resp[jugador];
  if (!r || r.tipo !== tipo) return undefined;
  delete e.ctx.resp[jugador];
  return r.valor;
}

const otros = (e: Estado, i: number): number[] => rango(e.np).filter((j) => j !== i && !e.fuera[j]);

/** Termina la partida: ganador primero; luego los que siguen en juego por posición; al final los eliminados (el último en caer, antes). */
function terminar(e: Estado, ev: Evento[], g: number, porFichas: boolean): void {
  const P = rango(e.np);
  e.gana = g;
  e.etapa = 'terminada';
  if (porFichas) e.stats.porFichas = 1;
  const vivos = P.filter((i) => i !== g && !e.fuera[i]).sort((a, b) => e.pos[b] - e.pos[a]);
  const ranking = [g, ...vivos, ...e.ordenFuera.filter((i) => i !== g).reverse()];
  ev.push({ t: 'partida_terminada', ganador: g, ranking, ronda: e.ronda });
}

/** `i` pierde una ficha; la recibe `a` (o se va al centro). */
function quitarFicha(e: Estado, ev: Evento[], i: number, a: number | null, motivo: MotivoFicha): void {
  e.fichas[i]--;
  if (a !== null) e.fichas[a]++;
  ev.push({ t: 'ficha', jugador: i, a, motivo, fichas: e.fichas.slice() });
}

/** Saca de la partida a quien se quedó sin fichas; si solo queda uno, gana. */
function revisar(e: Estado, ev: Evento[]): void {
  for (const i of rango(e.np)) {
    if (e.fuera[i] || e.fichas[i] > 0) continue;
    e.fuera[i] = true;
    e.ordenFuera.push(i);
    e.descarte.push(...e.mano[i]);
    e.mano[i] = [];
    e.stats.eliminados++;
    ev.push({ t: 'eliminado', jugador: i });
  }
  const vivos = rango(e.np).filter((i) => !e.fuera[i]);
  if (vivos.length === 1 && e.gana === null) terminar(e, ev, vivos[0], true);
}

function mover(e: Estado, ev: Evento[], i: number, delta: number, motivo: MotivoAvance): void {
  const desde = e.pos[i];
  e.pos[i] += delta;
  ev.push({ t: 'avance', jugador: i, desde, hasta: e.pos[i], motivo });
}

/** Repone la carta de un hueco de la mano (o la quita si ya no quedan cartas). */
function reponer(e: Estado, ev: Evento[], i: number, x: number): void {
  const nueva = roba(e, ev);
  if (nueva) { e.mano[i][x] = nueva; ev.push({ t: 'carta_robada', jugador: i, indice: x, carta: nueva, para: i }); }
  else e.mano[i].splice(x, 1);
}

/** Una ficha más (sin pasar del máximo). */
function ganarFicha(e: Estado, ev: Evento[], i: number, motivo: 'fuente' | 'suerte'): void {
  if (e.fichas[i] < e.fichasMax) e.fichas[i]++;
  ev.push({ t: 'ficha_mas', jugador: i, motivo, fichas: e.fichas.slice() });
}

/** Retrocede `n` casillas sin salirse de su anillo (del interior no se vuelve al exterior). */
function retroceder(e: Estado, ev: Evento[], i: number, n: number, motivo: 'tormenta' | 'suerte'): void {
  const desde = e.pos[i];
  const piso = desde >= N ? N : 0;
  const hasta = Math.max(piso, desde - n);
  e.pos[i] = hasta;
  ev.push({ t: 'retroceso', jugador: i, desde, hasta, motivo });
}

/** Peaje: descartas tu carta con el número más alto y repones. */
function descartarAlta(e: Estado, ev: Evento[], i: number): void {
  const m = e.mano[i];
  if (!m.length) return;
  let x = 0;
  m.forEach((c, k) => { const a = m[x]; if (esNumero(c) && (!esNumero(a) || c.n > a.n)) x = k; });
  const carta = m[x];
  e.descarte.push(carta);
  ev.push({ t: 'peaje', jugador: i, carta });
  reponer(e, ev, i, x);
}

/** Saca una tarjeta de Suerte y la cumple. Devuelve true si la partida terminó. */
function aplicarSuerte(e: Estado, ev: Evento[], i: number): boolean {
  if (!e.mazoSuerte.length) {
    e.mazoSuerte = barajar(e, SUERTES.map((_, k) => k));
    ev.push({ t: 'mazo_barajado', mazo: 'suerte', cantidad: e.mazoSuerte.length });
  }
  const tarjeta: SuerteTipo = SUERTES[e.mazoSuerte.pop()!];
  ev.push({ t: 'suerte', jugador: i, tarjeta });
  switch (tarjeta) {
    case 'ficha_mas': ganarFicha(e, ev, i, 'suerte'); break;
    case 'avanza3': mover(e, ev, i, 3, 'suerte'); break;
    case 'cambia_primero': {
      const vivos = rango(e.np).filter((j) => !e.fuera[j]);
      const j = vivos.reduce((a, b) => (e.pos[b] > e.pos[a] ? b : a), vivos[0]);
      if (j !== i && e.pos[j] > e.pos[i]) {
        const desde = e.pos[i], hasta = e.pos[j];
        [e.pos[i], e.pos[j]] = [e.pos[j], e.pos[i]];
        ev.push({ t: 'relevo', jugador: i, con: j, desde, hasta });
      }
      break;
    }
    case 'mano_nueva': {
      const viejas = e.mano[i].slice();
      e.descarte.push(...viejas);
      e.mano[i] = [];
      ev.push({ t: 'mano_nueva', jugador: i, cartas: viejas });
      for (let x = 0; x < viejas.length; x++) {
        const n = roba(e, ev);
        if (n) { e.mano[i].push(n); ev.push({ t: 'carta_robada', jugador: i, indice: x, carta: n, para: i }); }
      }
      break;
    }
    case 'retrocede2': retroceder(e, ev, i, 2, 'suerte'); break;
    case 'pierde_turno': e.salta[i] = true; ev.push({ t: 'niebla', jugador: i }); break;
    case 'descarta_alta': descartarAlta(e, ev, i); break;
    case 'ficha_menos': quitarFicha(e, ev, i, null, 'suerte'); revisar(e, ev); break;
  }
  return e.gana !== null;
}

// ─── Bucle de etapas ───────────────────────────────────────────────────────

function correr(e: Estado, ev: Evento[]): void {
  const P = rango(e.np);
  while (e.pendientes.length === 0 && e.gana === null) {
    switch (e.etapa) {
      // Se vira el rumbo y empieza la ronda.
      case 'inicio_ronda': {
        e.ronda++;
        if (!e.mazoRumbo.length) {
          e.mazoRumbo = barajar(e, PALOS.flatMap((k) => [k, k, k]));
          ev.push({ t: 'mazo_barajado', mazo: 'rumbo', cantidad: 12 });
        }
        e.rumbo = e.mazoRumbo.pop()!;
        e.ctx = nuevoCtx();
        // El que empieza cambia cada ronda.
        e.ctx.orden = P.map((i) => (i + e.inicial + e.ronda - 1) % e.np);
        ev.push({ t: 'ronda_inicio', ronda: e.ronda, rumbo: e.rumbo, inicia: e.ctx.orden[0], orden: e.ctx.orden.slice() });
        e.etapa = 'turno';
        break;
      }

      // Un turno tras otro.
      case 'turno': {
        turno(e, ev);
        break;
      }

      // La rosa gira un cuarto. Si alguien llegó a la meta, termina la partida.
      case 'fin_ronda': {
        e.rosa = (e.rosa + 1) % 4;
        e.stats.rondas++;
        const vivos = P.filter((i) => !e.fuera[i]);
        const f = vivos.filter((i) => e.pos[i] >= META);
        if (f.length) {
          const m = Math.max(...f.map((i) => e.pos[i]));
          const orden = (i: number) => { const k = e.ctx.llegada.indexOf(i); return k < 0 ? 99 : k; };
          // El que llegó más lejos; en empate, quien llegó primero.
          const w = f.filter((i) => e.pos[i] === m).sort((a, b) => orden(a) - orden(b) || a - b);
          terminar(e, ev, w[0], false);
          return;
        }
        ev.push({ t: 'rosa_cuarto', rosa: e.rosa });
        // El que va más atrás pierde una ficha (si hay empate en el último lugar, nadie la pierde).
        const min = Math.min(...vivos.map((i) => e.pos[i]));
        const ultimos = vivos.filter((i) => e.pos[i] === min);
        if (ultimos.length === 1) { quitarFicha(e, ev, ultimos[0], null, 'ultimo'); revisar(e, ev); if (e.gana !== null) return; }
        ev.push({ t: 'ronda_fin', ronda: e.ronda });
        e.etapa = 'inicio_ronda';
        break;
      }

      default:
        return;
    }
  }
}

// ─── Un turno ──────────────────────────────────────────────────────────────
// Avanza el turno en curso hasta que haga falta una respuesta o termine. Cambia `e.etapa` cuando acaba la ronda.

function turno(e: Estado, ev: Evento[]): void {
  const c = e.ctx;
  // Quien ya llegó a la meta no juega más.
  while (c.sub === 'pedir' && c.t < c.orden.length) {
    const j = c.orden[c.t];
    if (e.pos[j] >= META || e.fuera[j]) c.t++;
    else if (e.salta[j]) { e.salta[j] = false; ev.push({ t: 'turno_perdido', jugador: j }); c.t++; }
    else break;
  }
  if (c.t >= c.orden.length) { e.etapa = 'fin_ronda'; return; }
  const i = c.orden[c.t];

  while (e.pendientes.length === 0 && e.gana === null) {
    switch (c.sub) {
      // Tu turno: ¿qué carta juegas?
      case 'pedir': {
        ev.push({ t: 'turno', jugador: i, ronda: e.ronda });
        preguntar(e, { jugador: i, tipo: 'carta', opciones: [...rango(e.mano[i].length), DESCANSAR] });
        c.sub = 'jugar';
        return;
      }

      case 'jugar': {
        const v = tomar(e, i, 'carta')!;
        c.desde = e.pos[i]; c.pasos = 0; c.companero = -1; c.deja = false; c.efectiva = null; c.carta = null;
        if (v === DESCANSAR) {
          // Descansar: cambias toda tu mano y avanzas 1.
          const viejas = e.mano[i].slice();
          e.descarte.push(...viejas);
          e.mano[i] = [];
          ev.push({ t: 'descanso', jugador: i, cartas: viejas });
          for (let x = 0; x < viejas.length; x++) {
            const n = roba(e, ev);
            if (n) { e.mano[i].push(n); ev.push({ t: 'carta_robada', jugador: i, indice: x, carta: n, para: i }); }
          }
          e.stats.descansos++;
          c.pasos = 1;
          c.sub = 'mover';
          break;
        }
        const carta = e.mano[i][v];
        c.carta = carta;
        ev.push({ t: 'carta_jugada', jugador: i, carta });
        reponer(e, ev, i, v);
        if (esNumero(carta)) {
          c.efectiva = carta;
          // Una carta propia jugada «en casa» dejará huella.
          c.deja = valorar(e, ev, i, carta).casa;
          c.sub = 'mover';
        } else if (carta.g === 'rosa') {
          c.sub = 'rosa';
        } else if (carta.g === 'amiga') {
          c.sub = 'amiga';
        } else if (carta.g === 'relevo') {
          const delante = rango(e.np).filter((j) => !e.fuera[j] && e.pos[j] > e.pos[i]);
          if (delante.length) {
            const j = delante.reduce((a, b) => (e.pos[b] < e.pos[a] ? b : a));
            const desde = e.pos[i], hasta = e.pos[j];
            [e.pos[i], e.pos[j]] = [e.pos[j], e.pos[i]];
            ev.push({ t: 'relevo', jugador: i, con: j, desde, hasta });
            c.desde = e.pos[i];
          } else ev.push({ t: 'relevo_sin_efecto', jugador: i });
          c.pasos = 1;
          c.sub = 'mover';
        } else {
          // Espejo: repites la última carta con número que jugó otro.
          const u = e.ultima;
          if (u && u.jugador !== i) {
            const copia: CartaNumero = { ...u.carta };
            c.efectiva = copia;
            ev.push({ t: 'espejo', jugador: i, de: u.jugador, carta: copia });
            valorar(e, ev, i, copia);
          } else {
            ev.push({ t: 'espejo_sin_carta', jugador: i });
            c.pasos = 1;
          }
          c.sub = 'mover';
        }
        break;
      }

      case 'rosa': {
        const r = tomar(e, i, 'rosa');
        if (r === undefined) { preguntar(e, { jugador: i, tipo: 'rosa', opciones: [0, 1, 2, 3] }); return; }
        const z = zona(e.pos[i]);
        e.rosa = (z - r + 4) % 4;
        ev.push({ t: 'giro_rosa', jugador: i, palo: PALOS[r], zona: z, rosa: e.rosa });
        c.pasos = 1;
        c.sub = 'mover';
        break;
      }

      case 'amiga': {
        const j = tomar(e, i, 'amiga');
        if (j === undefined) { preguntar(e, { jugador: i, tipo: 'amiga', opciones: otros(e, i) }); return; }
        ev.push({ t: 'mano_amiga', jugador: i, con: j });
        mover(e, ev, i, 2, 'amiga');
        mover(e, ev, j, 2, 'amiga');
        c.sub = 'casilla';
        break;
      }

      case 'mover': {
        mover(e, ev, i, c.pasos, c.carta === null ? 'descanso' : 'carta');
        c.sub = 'casilla';
        break;
      }

      // Se cumple la casilla donde caíste.
      case 'casilla': {
        if (e.pos[i] >= META || e.fuera[i]) { c.sub = 'cierre'; break; }
        const casilla = e.pos[i];
        const t = tipoCasilla(casilla);
        if (t === 'meta' || t === 'salida') { c.sub = 'huella'; break; }
        e.stats.casillas[t] = (e.stats.casillas[t] ?? 0) + 1;
        c.sub = 'huella';
        if (t === e.rumbo) {
          ev.push({ t: 'casilla', jugador: i, casilla, tipo: t });
          e.stats.rumbo++;
          mover(e, ev, i, 1, 'palo');
        } else if (t === 'atajo') {
          ev.push({ t: 'casilla', jugador: i, casilla, tipo: t });
          mover(e, ev, i, 3, 'atajo');
        } else if (t === 'brisa') {
          ev.push({ t: 'casilla', jugador: i, casilla, tipo: t });
          mover(e, ev, i, 2, 'brisa');
        } else if (t === 'fuente') {
          ev.push({ t: 'casilla', jugador: i, casilla, tipo: t });
          ganarFicha(e, ev, i, 'fuente');
        } else if (t === 'tormenta') {
          ev.push({ t: 'casilla', jugador: i, casilla, tipo: t });
          retroceder(e, ev, i, 3, 'tormenta');
        } else if (t === 'niebla') {
          ev.push({ t: 'casilla', jugador: i, casilla, tipo: t });
          e.salta[i] = true;
          ev.push({ t: 'niebla', jugador: i });
        } else if (t === 'peaje') {
          ev.push({ t: 'casilla', jugador: i, casilla, tipo: t });
          descartarAlta(e, ev, i);
        } else if (t === 'suerte') {
          ev.push({ t: 'casilla', jugador: i, casilla, tipo: t });
          if (aplicarSuerte(e, ev, i)) return;
        } else if (t === 'mercado') {
          ev.push({ t: 'casilla', jugador: i, casilla, tipo: t });
          preguntar(e, { jugador: i, tipo: 'mercado', opciones: [...rango(e.mano[i].length), -1] });
          c.sub = 'mercado';
          return;
        } else if (t === 'faro') {
          ev.push({ t: 'casilla', jugador: i, casilla, tipo: t });
          preguntar(e, { jugador: i, tipo: 'rival', opciones: otros(e, i) });
          c.sub = 'faro';
          return;
        } else if (t === 'duelo') {
          ev.push({ t: 'casilla', jugador: i, casilla, tipo: t });
          preguntar(e, { jugador: i, tipo: 'rival', opciones: otros(e, i) });
          c.sub = 'duelo_rival';
          return;
        } else if (t === 'adivina') {
          ev.push({ t: 'casilla', jugador: i, casilla, tipo: t });
          preguntar(e, { jugador: i, tipo: 'rival', opciones: otros(e, i) });
          c.sub = 'adivina_rival';
          return;
        }
        break;
      }

      // Mercado: cambias una carta de tu mano por la siguiente del mazo.
      case 'mercado': {
        const x = tomar(e, i, 'mercado')!;
        if (x >= 0) {
          const vieja = e.mano[i][x];
          e.descarte.push(vieja);
          ev.push({ t: 'mercado', jugador: i, vieja });
          reponer(e, ev, i, x);
        }
        c.sub = 'huella';
        break;
      }

      // Faro: ves la mano de un rival (solo tú lo ves).
      case 'faro': {
        const r = tomar(e, i, 'rival')!;
        ev.push({ t: 'faro', jugador: i, de: r, cartas: e.mano[r].slice(), para: i });
        c.sub = 'huella';
        break;
      }

      case 'duelo_rival': {
        const r = tomar(e, i, 'rival')!;
        c.rival = r;
        preguntar(e, { jugador: i, tipo: 'duelo', opciones: rango(e.mano[i].length), contra: r });
        preguntar(e, { jugador: r, tipo: 'duelo', opciones: rango(e.mano[r].length), contra: i });
        c.sub = 'duelo_cartas';
        return;
      }

      case 'duelo_cartas': {
        const r = c.rival;
        const a = tomar(e, i, 'duelo')!, b = tomar(e, r, 'duelo')!;
        const ca = e.mano[i][a], cb = e.mano[r][b];
        reponer(e, ev, i, a);
        reponer(e, ev, r, b);
        e.descarte.push(ca, cb);
        const x = esNumero(ca) ? ca.n : 0, y = esNumero(cb) ? cb.n : 0;
        const ganador = x === y ? null : x > y ? i : r;
        ev.push({ t: 'duelo', retador: i, rival: r, cartaRetador: ca, cartaRival: cb, ganador });
        if (ganador !== null) { quitarFicha(e, ev, ganador === i ? r : i, ganador, 'duelo'); revisar(e, ev); }
        c.sub = 'huella';
        break;
      }

      case 'adivina_rival': {
        const r = tomar(e, i, 'rival')!;
        c.rival = r;
        preguntar(e, { jugador: i, tipo: 'palo', opciones: [0, 1, 2, 3], de: r });
        c.sub = 'adivina_palo';
        return;
      }

      case 'adivina_palo': {
        const k = PALOS[tomar(e, i, 'palo')!];
        const r = c.rival;
        // Acierta si el rival tiene en la mano al menos una carta con número de ese palo.
        const acierto = e.mano[r].some((x) => esNumero(x) && x.k === k);
        ev.push({ t: 'adivina_prediccion', jugador: i, de: r, palo: k });
        ev.push({ t: 'adivina_resultado', jugador: i, de: r, palo: k, acierto });
        if (acierto) {
          e.stats.adivina++;
          quitarFicha(e, ev, r, i, 'adivina');
          revisar(e, ev);
        }
        c.sub = 'huella';
        break;
      }

      // Si caíste sobre una huella, puedes cambiarla por una carta de tu mano.
      case 'huella': {
        const p = e.pos[i];
        const h = e.huellas[p];
        if (e.pos[i] < META && h && !e.fuera[i]) {
          const r = tomar(e, i, 'cambio');
          if (r === undefined) {
            preguntar(e, { jugador: i, tipo: 'cambio', opciones: [...rango(e.mano[i].length), -1], huella: h, casilla: p });
            return;
          }
          if (r >= 0) {
            e.stats.huella++;
            const dejada = e.mano[i][r];
            e.huellas[p] = dejada;
            e.mano[i][r] = h;
            ev.push({ t: 'huella_recogida', jugador: i, casilla: p, recogida: h, dejada });
          }
        }
        c.sub = 'cierre';
        break;
      }

      // Fin del turno: huella propia, compañero, descarte y aviso de última ronda.
      case 'cierre': {
        const carta = c.carta;
        if (carta) {
          const t = c.desde;
          // Una carta jugada «en casa» se queda como huella en la casilla de donde saliste (no en la salida).
          if (c.deja && t > 0 && c.desde < META) {
            const vieja = e.huellas[t] ?? null;
            if (vieja) e.descarte.push(vieja);
            e.huellas[t] = carta;
            ev.push({ t: 'huella_dejada', jugador: i, casilla: t, carta, reemplaza: vieja });
          } else e.descarte.push(carta);
        }
        if (c.companero >= 0 && !e.fuera[c.companero]) mover(e, ev, c.companero, 2, 'companeros');
        for (const j of c.orden) {
          if (e.pos[j] >= META && !c.llegada.includes(j)) c.llegada.push(j);
        }
        if (!c.avisada && c.llegada.length) {
          c.avisada = true;
          ev.push({ t: 'ultima_ronda', jugador: c.llegada[0] });
        }
        c.t++;
        c.sub = 'pedir';
        c.carta = null; c.efectiva = null;
        // ¿Quedan turnos en la ronda?
        if (c.t >= c.orden.length) e.etapa = 'fin_ronda';
        return;
      }

      default:
        throw new ErrorMotor(`Sub-etapa desconocida: ${c.sub}`);
    }
  }
}

/** Calcula cuánto avanza una carta con número, anota «en casa», rumbo y compañeros. */
function valorar(e: Estado, ev: Evento[], i: number, carta: CartaNumero): ReturnType<typeof desglose> {
  const c = e.ctx;
  const d = desglose(e.rosa, e.rumbo, e.pos[i], carta);
  if (d.casa) e.stats.casa++;
  ev.push({ t: 'valor_carta', jugador: i, carta, base: d.base, casa: d.casa, manda: d.manda, pasos: d.pasos });
  c.pasos = d.pasos;
  // Compañeros: mismo número que la última carta con número jugada por otro.
  const u = e.ultima;
  if (u && u.jugador !== i && !e.fuera[u.jugador] && u.carta.n === carta.n) {
    c.companero = u.jugador;
    c.pasos += 2;
    e.stats.comp++;
    ev.push({ t: 'companeros', jugadores: [u.jugador, i], numero: carta.n });
  }
  e.ultima = { jugador: i, carta: { ...carta } };
  return d;
}

/** Todas las cartas del juego, estén donde estén (manos, mazo, descarte, huellas y la carta del turno en curso). */
export function todasLasCartas(e: Estado): Carta[] {
  return [
    ...e.mano.flat(), ...e.mazo, ...e.descarte, ...Object.values(e.huellas),
    ...(e.ctx.carta ? [e.ctx.carta] : []),
  ];
}

export { paloDeZona, zona };
export type { Palo };
