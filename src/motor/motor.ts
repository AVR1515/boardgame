// Motor de reglas de Rumbo, portado de referencia/motor.js.
//
// aplicar(estado, accion) → { estado nuevo, eventos ordenados }. Sin generadores: toda decisión
// pendiente vive en `estado.pendientes` y la etapa en curso en `estado.etapa` + `estado.ctx`,
// así que el estado completo se puede guardar como JSON a mitad de partida.
// Sin React, sin Three.js y sin tiempos.

import type {
  Accion, Carta, Config, Estado, Evento, MotivoAvance, Palo, Pregunta, Resultado, TipoPregunta, Vista,
} from './tipos.ts';
import { barajar } from './rng.ts';
import {
  CASILLAS, GIROS, META, N, PALOS, esGiro, esNumero, fuerza, paloDeZona, valor, zona,
} from './reglas.ts';

export class ErrorMotor extends Error {}

const rango = (n: number): number[] => Array.from({ length: n }, (_, i) => i);

// ─── Creación ──────────────────────────────────────────────────────────────

export function crearPartida(config: Config): Resultado {
  const { np, semilla } = config;
  if (!Number.isInteger(np) || np < 3 || np > 6) throw new ErrorMotor('Rumbo se juega de 3 a 6 jugadores.');
  const e: Estado = {
    version: 1, np, semilla, rng: semilla | 0, etapa: 'inicio_ronda', ronda: 0,
    pos: rango(np).map(() => 0), mano: rango(np).map(() => []), mazo: [], descarte: [], mazoRumbo: [],
    rosa: 0, rumbo: null, huellas: {}, adivinanzas: [], jugadas: [], pendientes: [],
    ctx: nuevoCtx(np), gana: null, stats: { casa: 0, comp: 0, huella: 0, adivina: 0, rondas: 0 },
  };
  const ev: Evento[] = [{ t: 'partida_creada', np, semilla }];
  let id = 0;
  PALOS.forEach((k) => { for (let n = 1; n <= 9; n++) e.mazo.push({ id: id++, k, n }); });
  GIROS.forEach((g) => { for (let i = 0; i < 3; i++) e.mazo.push({ id: id++, g }); });
  barajar(e, e.mazo);
  for (let i = 0; i < np; i++) for (let x = 0; x < 4; x++) {
    const c = roba(e, ev)!;
    e.mano[i].push(c);
    ev.push({ t: 'carta_robada', jugador: i, indice: x, carta: c, para: i });
  }
  correr(e, ev);
  return { estado: e, eventos: ev };
}

function nuevoCtx(np: number): Estado['ctx'] {
  return { orden: [], k: 0, sub: '', resp: {}, originales: rango(np).map(() => null), copia: rango(np).map(() => false), nums: [], ordenCasillas: [], rival: -1 };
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
  // Si aún faltan respuestas simultáneas (escoger carta, duelo), esperamos.
  if (e.pendientes.length === 0) correr(e, ev);
  return { estado: e, eventos: ev };
}

/** Todo lo que un jugador puede ver. Los rivales automáticos reciben solo esto. */
export function vistaPara(e: Estado, yo: number): Vista {
  return {
    yo, np: e.np, ronda: e.ronda, pos: e.pos.slice(), mano: e.mano[yo].slice(),
    cartasEnMano: e.mano.map((m) => m.length), rumbo: e.rumbo, rosa: e.rosa,
    huellas: { ...e.huellas },
    // Vacío mientras se escoge; después de revelar, las cartas efectivas de la ronda.
    reveladas: e.jugadas.slice(),
    misAdivinanzas: e.adivinanzas.filter((a) => a.i === yo).map((a) => ({ de: a.de, k: a.k })),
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

const otros = (e: Estado, i: number): number[] => rango(e.np).filter((j) => j !== i);

function mover(e: Estado, ev: Evento[], i: number, delta: number, motivo: MotivoAvance): void {
  const desde = e.pos[i];
  e.pos[i] += delta;
  ev.push({ t: 'avance', jugador: i, desde, hasta: e.pos[i], motivo });
}

// ─── Bucle de etapas ───────────────────────────────────────────────────────

function correr(e: Estado, ev: Evento[]): void {
  const c = e.ctx;
  const P = rango(e.np);
  while (e.pendientes.length === 0 && e.gana === null) {
    switch (e.etapa) {
      // 1. Se vira una carta de rumbo.
      case 'inicio_ronda': {
        e.ronda++;
        if (!e.mazoRumbo.length) {
          e.mazoRumbo = barajar(e, PALOS.flatMap((k) => [k, k, k]));
          ev.push({ t: 'mazo_barajado', mazo: 'rumbo', cantidad: 12 });
        }
        e.rumbo = e.mazoRumbo.pop()!;
        e.jugadas = [];
        e.ctx = nuevoCtx(e.np);
        e.ctx.orden = P.map((i) => (i + e.ronda - 1) % e.np);
        ev.push({ t: 'ronda_inicio', ronda: e.ronda, rumbo: e.rumbo, inicia: e.ctx.orden[0], orden: e.ctx.orden.slice() });
        // 2. Todos escogen en secreto, a la vez.
        for (const i of P) preguntar(e, { jugador: i, tipo: 'carta', opciones: rango(e.mano[i].length) });
        e.etapa = 'cartas';
        break;
      }

      // 3. Se revelan juntas y cada mano se repone a cuatro.
      case 'cartas': {
        const orig = c.originales;
        const huecos: number[] = [];
        for (const i of P) {
          const x = tomar(e, i, 'carta')!;
          orig[i] = e.mano[i][x];
          huecos[i] = x;
          ev.push({ t: 'carta_jugada', jugador: i });
        }
        e.jugadas = orig.map((k) => k as Carta);
        ev.push({ t: 'cartas_reveladas', jugadas: P.map((i) => ({ jugador: i, carta: orig[i]! })) });
        for (const i of P) {
          const nueva = roba(e, ev);
          if (nueva) { e.mano[i][huecos[i]] = nueva; ev.push({ t: 'carta_robada', jugador: i, indice: huecos[i], carta: nueva, para: i }); }
          else e.mano[i][huecos[i]] = null as unknown as Carta; // se limpia abajo
        }
        // Una mano sin carta de reposición (caso extremo) queda con menos de cuatro.
        e.mano = e.mano.map((m) => m.filter(Boolean));
        c.k = 0;
        e.etapa = 'giros';
        break;
      }

      // 4. Giros, en orden de turno (Rosa, Relevo y Mano amiga; los Espejos van al final).
      case 'giros': {
        while (c.k < c.orden.length) {
          const i = c.orden[c.k];
          const carta = c.originales[i];
          if (esGiro(carta)) {
            if (carta.g === 'rosa') {
              const r = tomar(e, i, 'rosa');
              if (r === undefined) { preguntar(e, { jugador: i, tipo: 'rosa', opciones: [0, 1, 2, 3] }); return; }
              const z = zona(e.pos[i]);
              e.rosa = (z - r + 4) % 4;
              ev.push({ t: 'giro_rosa', jugador: i, palo: PALOS[r], zona: z, rosa: e.rosa });
            } else if (carta.g === 'relevo') {
              const delante = P.filter((j) => e.pos[j] > e.pos[i]);
              if (delante.length) {
                const j = delante.reduce((a, b) => (e.pos[b] < e.pos[a] ? b : a));
                const desde = e.pos[i], hasta = e.pos[j];
                [e.pos[i], e.pos[j]] = [e.pos[j], e.pos[i]];
                ev.push({ t: 'relevo', jugador: i, con: j, desde, hasta });
              } else ev.push({ t: 'relevo_sin_efecto', jugador: i });
            } else if (carta.g === 'amiga') {
              const j = tomar(e, i, 'amiga');
              if (j === undefined) { preguntar(e, { jugador: i, tipo: 'amiga', opciones: otros(e, i) }); return; }
              ev.push({ t: 'mano_amiga', jugador: i, con: j });
              mover(e, ev, i, 2, 'amiga');
              mover(e, ev, j, 2, 'amiga');
            }
          }
          c.k++;
        }
        c.k = 0;
        e.etapa = 'espejos';
        break;
      }

      // Los Espejos se cumplen al final de los giros.
      case 'espejos': {
        while (c.k < c.orden.length) {
          const i = c.orden[c.k];
          const carta = c.originales[i];
          if (esGiro(carta) && carta.g === 'espejo') {
            const ops = otros(e, i).filter((j) => esNumero(c.originales[j]));
            if (!ops.length) ev.push({ t: 'espejo_sin_carta', jugador: i });
            else {
              const j = tomar(e, i, 'espejo');
              if (j === undefined) {
                preguntar(e, { jugador: i, tipo: 'espejo', opciones: ops, cartas: ops.map((o) => ({ jugador: o, carta: c.originales[o]! })) });
                return;
              }
              e.jugadas[i] = { ...c.originales[j]! };
              c.copia[i] = true;
              ev.push({ t: 'espejo', jugador: i, de: j, carta: e.jugadas[i] });
            }
          }
          c.k++;
        }
        c.k = 0;
        e.etapa = 'resolver';
        break;
      }

      // 5–8a. Comparar, avanzar, huellas y Adivina de la ronda anterior.
      case 'resolver': {
        resolver(e, ev);
        c.k = 0; c.sub = 'inicio';
        e.etapa = 'casillas';
        break;
      }

      // 8–9. Se cumple la casilla de cada uno; si hay huella, se puede cambiar.
      case 'casillas': {
        if (!casillas(e, ev)) return;
        e.etapa = 'fin_ronda';
        break;
      }

      // 10. La rosa gira un cuarto. Final de partida.
      case 'fin_ronda': {
        e.rosa = (e.rosa + 1) % 4;
        e.stats.rondas++;
        const f = P.filter((i) => e.pos[i] >= META);
        if (f.length) {
          // Fiel a referencia/motor.js: el desempate por carta se mide con la rosa y la posición finales.
          const m = Math.max(...f.map((i) => e.pos[i]));
          const w = f.filter((i) => e.pos[i] === m)
            .sort((a, b) => fuerza(e.rosa, e.rumbo, e.pos[b], e.jugadas[b]) - fuerza(e.rosa, e.rumbo, e.pos[a], e.jugadas[a]));
          e.gana = w[0];
          const ranking = [w[0], ...P.filter((i) => i !== w[0]).sort((a, b) => e.pos[b] - e.pos[a])];
          e.etapa = 'terminada';
          ev.push({ t: 'partida_terminada', ganador: w[0], ranking, ronda: e.ronda });
          return;
        }
        ev.push({ t: 'rosa_cuarto', rosa: e.rosa });
        ev.push({ t: 'ronda_fin', ronda: e.ronda });
        e.etapa = 'inicio_ronda';
        break;
      }

      default:
        return;
    }
  }
}

// ─── Resolución de la ronda (sin decisiones) ───────────────────────────────

function resolver(e: Estado, ev: Evento[]): void {
  const c = e.ctx;
  const P = rango(e.np);
  const jug = e.jugadas;
  const orig = c.originales;

  const nums = P.filter((i) => !esGiro(jug[i]));
  nums.forEach((i) => {
    const carta = jug[i] as Extract<Carta, { k: Palo }>;
    const v = valor(e.rosa, e.pos[i], carta);
    if (v > carta.n) { e.stats.casa++; ev.push({ t: 'en_casa', jugador: i, base: carta.n, valor: v }); }
  });
  const f = (i: number) => fuerza(e.rosa, e.rumbo, e.pos[i], jug[i]);
  // Primero el palo que manda, después el valor; en empate gana quien va más atrás.
  nums.sort((a, b) => f(b) - f(a) || e.pos[a] - e.pos[b]);
  c.nums = nums;

  const pas = P.map(() => 1);
  if (nums.length) pas[nums[0]] = 5;
  if (nums.length > 1) pas[nums[1]] = 3;
  const num = (i: number) => (jug[i] as Extract<Carta, { k: Palo }>).n;
  const comp = nums.filter((i) => nums.some((j) => j !== i && num(j) === num(i)));
  comp.forEach((i) => { pas[i] += 2; });
  ev.push({ t: 'clasificacion', orden: nums.map((i) => ({ jugador: i, valor: valor(e.rosa, e.pos[i], jug[i]) })), pasos: pas.slice() });
  if (comp.length) {
    e.stats.comp++;
    ev.push({ t: 'companeros', jugadores: comp.slice().sort((a, b) => a - b), numero: num(comp[0]) });
  }

  if (nums.length) {
    const w = nums[0];
    ev.push({ t: 'ronda_ganada', jugador: w });
    const t = e.pos[w] % N;
    // Huella: la carta del ganador se queda en la casilla de donde salió (no en la salida, ni con Espejo).
    if (t > 0 && e.pos[w] < META && !c.copia[w]) {
      const vieja = e.huellas[t] ?? null;
      if (vieja) e.descarte.push(vieja);
      e.huellas[t] = orig[w]!;
      ev.push({ t: 'huella_dejada', jugador: w, casilla: t, carta: orig[w]!, reemplaza: vieja });
      orig[w] = null;
    }
  }
  orig.forEach((carta) => { if (carta) e.descarte.push(carta); });
  c.originales = orig.map(() => null);

  P.forEach((i) => mover(e, ev, i, pas[i], 'ronda'));

  // 7. Predicciones de Adivina de la ronda anterior.
  const ad = e.adivinanzas;
  e.adivinanzas = [];
  ad.forEach((a) => {
    const j = jug[a.de];
    const acierto = esNumero(j) && j.k === a.k;
    ev.push({ t: 'adivina_resultado', jugador: a.i, de: a.de, palo: a.k, acierto });
    if (acierto) {
      e.stats.adivina++;
      mover(e, ev, a.i, 2, 'adivina');
      const desde = e.pos[a.de];
      e.pos[a.de] = Math.max(0, e.pos[a.de] - 2);
      ev.push({ t: 'retroceso', jugador: a.de, desde, hasta: e.pos[a.de], motivo: 'adivina' });
    }
  });
  c.ordenCasillas = nums.concat(P.filter((x) => !nums.includes(x)));
}

// ─── Casillas y huellas ────────────────────────────────────────────────────
// Devuelve true cuando termina; false si quedó una decisión pendiente.

function casillas(e: Estado, ev: Evento[]): boolean {
  const c = e.ctx;
  while (c.k < c.ordenCasillas.length) {
    const i = c.ordenCasillas[c.k];
    // Quien ya llegó a la meta no cumple casilla ni recoge huella.
    if (e.pos[i] >= META && c.sub === 'inicio') { c.k++; continue; }
    switch (c.sub) {
      case 'inicio': {
        const casilla = e.pos[i] % N;
        const t = CASILLAS[casilla];
        if (t === e.rumbo) {
          ev.push({ t: 'casilla', jugador: i, casilla, tipo: t });
          mover(e, ev, i, 1, 'palo');
          c.sub = 'huella';
        } else if (t === 'atajo') {
          ev.push({ t: 'casilla', jugador: i, casilla, tipo: t });
          mover(e, ev, i, 3, 'atajo');
          c.sub = 'huella';
        } else if (t === 'duelo') {
          ev.push({ t: 'casilla', jugador: i, casilla, tipo: t });
          preguntar(e, { jugador: i, tipo: 'rival', opciones: otros(e, i) });
          c.sub = 'duelo_rival';
          return false;
        } else if (t === 'adivina') {
          ev.push({ t: 'casilla', jugador: i, casilla, tipo: t });
          preguntar(e, { jugador: i, tipo: 'rival', opciones: otros(e, i) });
          c.sub = 'adivina_rival';
          return false;
        } else c.sub = 'huella';
        break;
      }
      case 'duelo_rival': {
        const r = tomar(e, i, 'rival')!;
        c.rival = r;
        preguntar(e, { jugador: i, tipo: 'duelo', opciones: rango(e.mano[i].length), contra: r });
        preguntar(e, { jugador: r, tipo: 'duelo', opciones: rango(e.mano[r].length), contra: i });
        c.sub = 'duelo_cartas';
        return false;
      }
      case 'duelo_cartas': {
        const r = c.rival;
        const a = tomar(e, i, 'duelo')!, b = tomar(e, r, 'duelo')!;
        const ca = e.mano[i][a], cb = e.mano[r][b];
        const na = roba(e, ev), nb = roba(e, ev);
        if (na) { e.mano[i][a] = na; ev.push({ t: 'carta_robada', jugador: i, indice: a, carta: na, para: i }); } else e.mano[i].splice(a, 1);
        if (nb) { e.mano[r][b] = nb; ev.push({ t: 'carta_robada', jugador: r, indice: b, carta: nb, para: r }); } else e.mano[r].splice(b, 1);
        e.descarte.push(ca, cb);
        const x = esNumero(ca) ? ca.n : 0, y = esNumero(cb) ? cb.n : 0;
        const ganador = x === y ? null : x > y ? i : r;
        ev.push({ t: 'duelo', retador: i, rival: r, cartaRetador: ca, cartaRival: cb, ganador });
        if (ganador !== null) mover(e, ev, ganador, 3, 'duelo');
        c.sub = 'huella';
        break;
      }
      case 'adivina_rival': {
        const r = tomar(e, i, 'rival')!;
        c.rival = r;
        preguntar(e, { jugador: i, tipo: 'palo', opciones: [0, 1, 2, 3], de: r });
        c.sub = 'adivina_palo';
        return false;
      }
      case 'adivina_palo': {
        const k = PALOS[tomar(e, i, 'palo')!];
        e.adivinanzas.push({ i, de: c.rival, k });
        ev.push({ t: 'adivina_prediccion', jugador: i, de: c.rival, palo: k });
        c.sub = 'huella';
        break;
      }
      case 'huella': {
        const p = e.pos[i] % N;
        const h = e.huellas[p];
        if (e.pos[i] < META && h) {
          const r = tomar(e, i, 'cambio');
          if (r === undefined) {
            preguntar(e, { jugador: i, tipo: 'cambio', opciones: [...rango(e.mano[i].length), -1], huella: h, casilla: p });
            return false;
          }
          if (r >= 0) {
            e.stats.huella++;
            const dejada = e.mano[i][r];
            e.huellas[p] = dejada;
            e.mano[i][r] = h;
            ev.push({ t: 'huella_recogida', jugador: i, casilla: p, recogida: h, dejada });
          }
        }
        c.sub = 'inicio';
        c.k++;
        break;
      }
      default:
        throw new ErrorMotor(`Sub-etapa desconocida: ${c.sub}`);
    }
  }
  return true;
}

/** Todas las cartas del juego, estén donde estén (manos, mazo, descarte, huellas y cartas en mesa). */
export function todasLasCartas(e: Estado): Carta[] {
  return [
    ...e.mano.flat(), ...e.mazo, ...e.descarte, ...Object.values(e.huellas),
    ...e.ctx.originales.filter((c): c is Carta => !!c),
  ];
}

export { paloDeZona, zona };
