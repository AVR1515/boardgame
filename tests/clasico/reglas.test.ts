import { describe, expect, it } from 'vitest';
import { CASILLAS, META, N as NC, PALOS, aplicar, crearPartida, paloDeZona, todasLasCartas, valor, zona } from '../../src/motor-clasico/index.ts';
import { G, Mesa, N } from './ayuda.ts';

describe('Datos básicos', () => {
  it('la ruta tiene 32 casillas en el orden del PROMPT', () => {
    const esperado = (
      '0 salida,1 sol,2 mar,3 monte,4 flor,5 adivina,6 sol,7 mar,8 monte,9 atajo,10 flor,11 sol,12 mar,13 duelo,14 monte,15 flor,' +
      '16 adivina,17 sol,18 mar,19 monte,20 flor,21 sol,22 atajo,23 mar,24 monte,25 flor,26 sol,27 adivina,28 mar,29 duelo,30 monte,31 flor'
    ).split(',').map((s) => s.split(' ')[1]);
    expect(CASILLAS).toEqual(esperado);
    expect(NC).toBe(32);
    expect(META).toBe(64);
  });

  it('las zonas: Norte 29–4, Este 5–12, Sur 13–20, Oeste 21–28', () => {
    const z = (a: number, b: number) => { const r: number[] = []; for (let i = a; i <= b; i++) r.push(zona(i % 32)); return new Set(r); };
    expect(z(29, 36)).toEqual(new Set([0]));
    expect(z(5, 12)).toEqual(new Set([1]));
    expect(z(13, 20)).toEqual(new Set([2]));
    expect(z(21, 28)).toEqual(new Set([3]));
  });

  it('la rosa: al empezar Sol→Norte, Mar→Este, Monte→Sur, Flor→Oeste; gira a la derecha', () => {
    expect([0, 1, 2, 3].map((z) => paloDeZona(0, z))).toEqual(['sol', 'mar', 'monte', 'flor']);
    // Un cuarto a la derecha: el Sol pasa del Norte al Este.
    expect([0, 1, 2, 3].map((z) => paloDeZona(1, z))).toEqual(['flor', 'sol', 'mar', 'monte']);
  });

  it('el palo de la zona suma 3', () => {
    expect(valor(0, 2, N('sol', 5))).toBe(8);
    expect(valor(0, 2, N('mar', 5))).toBe(5);
    expect(valor(0, 2, G('rosa'))).toBe(0);
  });

  it('el mazo tiene 48 cartas (36 con número y 12 giros, tres de cada uno) y el de rumbo 12', () => {
    const r = crearPartida({ np: 4, semilla: 3 });
    const cartas = todasLasCartas(r.estado);
    expect(cartas).toHaveLength(48);
    expect(new Set(cartas.map((c) => c.id)).size).toBe(48);
    const num = cartas.filter((c) => 'k' in c);
    expect(num).toHaveLength(36);
    for (const k of PALOS) expect(num.filter((c) => 'k' in c && c.k === k).map((c) => 'n' in c ? c.n : 0).sort()).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    const giros = cartas.filter((c) => 'g' in c);
    for (const g of ['rosa', 'amiga', 'espejo', 'relevo']) expect(giros.filter((c) => 'g' in c && c.g === g)).toHaveLength(3);
    r.estado.mano.forEach((m) => expect(m).toHaveLength(4));
    // Doce rondas de rumbo = tres de cada palo.
    const m = new Mesa({ np: 3 });
    const rumbos: string[] = [];
    rumbos.push(crearPartida({ np: 3, semilla: 1 }).estado.rumbo!); // la Mesa cambia el de la ronda 1
    m.e.pos = [0, 0, 0]; m.cartas(0, 0, 0).cerrarRonda(); // ronda 1
    for (let i = 1; i < 12; i++) { rumbos.push(m.e.rumbo!); m.e.pos = [0, 0, 0]; m.cartas(0, 0, 0).cerrarRonda(); }
    for (const k of PALOS) expect(rumbos.filter((x) => x === k)).toHaveLength(3);
  });

  it('solo se juega de 3 a 6', () => {
    expect(() => crearPartida({ np: 1, semilla: 1 })).toThrow();
    expect(() => crearPartida({ np: 7, semilla: 1 })).toThrow();
  });
});

describe('Comparar cartas y avanzar', () => {
  it('el palo que manda le gana a un número mayor; premios 5 / 3 / 1; en casa suma 3', () => {
    const m = new Mesa({
      pos: [2, 2, 2, 2], rumbo: 'mar',
      manos: [[N('mar', 5)], [N('flor', 7)], [N('sol', 9)], [N('monte', 3)]],
    }).cartas(0, 0, 0, 0);
    const c = m.de('clasificacion')[0];
    expect(c.orden.map((o) => o.jugador)).toEqual([0, 2, 1, 3]); // mar manda; el 9 de Sol (12 en casa) va segundo
    expect(c.pasos).toEqual([5, 1, 3, 1]);
    expect(m.de('en_casa')).toEqual([{ t: 'en_casa', jugador: 2, base: 9, valor: 12 }]);
    expect(m.de('ronda_ganada')[0].jugador).toBe(0);
  });

  it('en un empate gana quien va más atrás; compañeros de viaje avanzan 2 más', () => {
    const m = new Mesa({
      pos: [10, 3, 0, 0], rumbo: 'sol',
      manos: [[N('monte', 6)], [N('monte', 6)], [N('flor', 1)], [N('flor', 2)]],
    }).cartas(0, 0, 0, 0);
    expect(m.de('ronda_ganada')[0].jugador).toBe(1); // el que va atrás
    expect(m.de('clasificacion')[0].pasos).toEqual([5, 7, 1, 1]);
    expect(m.de('companeros')[0].jugadores).toEqual([0, 1]);
  });

  it('tres jugadores con el mismo número: todos son compañeros', () => {
    const m = new Mesa({ np: 4, pos: [0, 0, 0, 0], rumbo: 'sol', manos: [[N('mar', 4)], [N('monte', 4)], [N('flor', 4)], [N('sol', 1)]] }).cartas(0, 0, 0, 0);
    expect(m.de('companeros')[0].jugadores).toEqual([0, 1, 2]);
  });

  it('la carta copiada con Espejo también cuenta para compañeros', () => {
    const m = new Mesa({ pos: [0, 0, 0, 0], rumbo: 'sol', manos: [[G('espejo')], [N('mar', 6)], [N('flor', 2)], [N('monte', 1)]] })
      .cartas(0, 0, 0, 0).resp(0, 1);
    expect(m.de('companeros')[0].jugadores).toEqual([0, 1]);
  });
});

describe('Giros', () => {
  it('Gira la rosa: el jugador escoge qué palo apunta a su zona', () => {
    const m = new Mesa({ pos: [2, 2, 2, 2], rumbo: 'sol', manos: [[G('rosa')], [N('mar', 5)], [N('flor', 2)], [N('monte', 1)]] }).cartas(0, 0, 0, 0);
    expect(m.e.pendientes[0]).toMatchObject({ jugador: 0, tipo: 'rosa' });
    m.resp(0, 1); // Mar
    expect(m.de('giro_rosa')[0]).toMatchObject({ jugador: 0, palo: 'mar', zona: 0 });
    // El 5 de Mar de un jugador en el Norte ahora vale 8.
    expect(m.de('en_casa')[0]).toMatchObject({ jugador: 1, valor: 8 });
    expect(paloDeZona(m.de('giro_rosa')[0].rosa, 0)).toBe('mar');
  });

  it('Mano amiga: los dos avanzan 2 y quien la jugó también avanza 1 por su giro', () => {
    const m = new Mesa({ pos: [0, 20, 20, 20], rumbo: 'sol', manos: [[G('amiga')], [N('mar', 5)], [N('flor', 2)], [N('monte', 1)]] }).cartas(0, 0, 0, 0);
    m.resp(0, 3);
    expect(m.de('mano_amiga')[0]).toMatchObject({ jugador: 0, con: 3 });
    const a = m.de('avance').filter((x) => x.motivo === 'amiga');
    expect(a.map((x) => [x.jugador, x.desde, x.hasta])).toEqual([[0, 0, 2], [3, 20, 22]]);
    expect(m.de('avance').find((x) => x.jugador === 0 && x.motivo === 'ronda')).toMatchObject({ desde: 2, hasta: 3 });
  });

  it('Relevo: cambia de lugar con quien va justo delante', () => {
    const m = new Mesa({ pos: [3, 10, 6, 0], rumbo: 'sol', manos: [[G('relevo')], [N('mar', 5)], [N('flor', 2)], [N('monte', 1)]] }).cartas(0, 0, 0, 0);
    expect(m.de('relevo')[0]).toMatchObject({ jugador: 0, con: 2, desde: 3, hasta: 6 });
  });

  it('Relevo cuando vas primero: no pasa nada', () => {
    const m = new Mesa({ pos: [10, 6, 3, 0], rumbo: 'sol', manos: [[G('relevo')], [N('mar', 5)], [N('flor', 2)], [N('monte', 1)]] }).cartas(0, 0, 0, 0);
    expect(m.de('relevo_sin_efecto')).toHaveLength(1);
    expect(m.de('relevo')).toHaveLength(0);
  });

  it('Relevo con empate arriba: se cambia con el más cercano', () => {
    const m = new Mesa({ pos: [3, 6, 6, 0], rumbo: 'sol', manos: [[G('relevo')], [N('mar', 5)], [N('flor', 2)], [N('monte', 1)]] }).cartas(0, 0, 0, 0);
    expect(m.de('relevo')[0]).toMatchObject({ desde: 3, hasta: 6 });
  });

  it('Espejo: copia una carta con número que jugó otro y compite con ella', () => {
    const m = new Mesa({ pos: [0, 0, 0, 0], rumbo: 'sol', manos: [[G('espejo')], [N('sol', 9)], [N('flor', 2)], [N('monte', 1)]] }).cartas(0, 0, 0, 0);
    expect(m.e.pendientes[0]).toMatchObject({ jugador: 0, tipo: 'espejo' });
    expect(m.e.pendientes[0].opciones).toEqual([1, 2, 3]);
    m.resp(0, 1);
    expect(m.de('espejo')[0]).toMatchObject({ jugador: 0, de: 1 });
    expect(m.de('clasificacion')[0].orden.map((o) => o.jugador).slice(0, 2).sort()).toEqual([0, 1]);
  });

  it('Espejo no puede copiar un giro, y sin carta que copiar no hace nada', () => {
    const m = new Mesa({ np: 3, pos: [0, 0, 0], manos: [[G('espejo')], [G('rosa')], [G('espejo')]] }).cartas(0, 0, 0);
    // El Espejo no ofrece copiar la Rosa (hay que escoger palo de la rosa primero).
    m.resp(1, 0);
    expect(m.de('espejo_sin_carta').map((x) => x.jugador).sort()).toEqual([0, 2]);
    expect(m.de('espejo')).toHaveLength(0);
  });

  it('todos juegan giros: cada uno avanza 1, no hay ganador ni huella', () => {
    const m = new Mesa({ np: 4, pos: [5, 5, 5, 5], manos: [[G('relevo')], [G('rosa')], [G('espejo')], [G('relevo')]] }).cartas(0, 0, 0, 0);
    m.resp(1, 2);
    expect(m.de('clasificacion')[0].orden).toEqual([]);
    expect(m.de('clasificacion')[0].pasos).toEqual([1, 1, 1, 1]);
    expect(m.de('ronda_ganada')).toHaveLength(0);
    expect(m.de('huella_dejada')).toHaveLength(0);
  });

  it('los giros se cumplen en orden de turno, y quien empieza cambia cada ronda', () => {
    const m = new Mesa({ pos: [0, 0, 0, 0], manos: [[N('flor', 1)], [N('flor', 1)], [N('flor', 1)], [N('flor', 1)]] });
    expect(m.de('ronda_inicio')).toHaveLength(0);
    m.cartas(0, 0, 0, 0).cerrarRonda();
    expect(m.e.ctx.orden).toEqual([1, 2, 3, 0]);
  });
});

describe('Huellas', () => {
  it('quien gana deja su carta en la casilla de donde salió', () => {
    const carta = N('mar', 9);
    const m = new Mesa({ pos: [10, 20, 20, 20], rumbo: 'mar', manos: [[carta], [N('flor', 1)], [N('flor', 2)], [N('flor', 3)]] }).cartas(0, 0, 0, 0);
    expect(m.de('huella_dejada')[0]).toMatchObject({ jugador: 0, casilla: 10, reemplaza: null });
    expect(m.e.huellas[10]).toEqual(carta);
  });

  it('no deja huella en la salida', () => {
    const m = new Mesa({ pos: [0, 20, 20, 20], rumbo: 'mar', manos: [[N('mar', 9)], [N('flor', 1)], [N('flor', 2)], [N('flor', 3)]] }).cartas(0, 0, 0, 0);
    expect(m.de('huella_dejada')).toHaveLength(0);
    expect(Object.keys(m.e.huellas)).toHaveLength(0);
  });

  it('no deja huella si ganó con un Espejo', () => {
    const m = new Mesa({ pos: [10, 20, 20, 20], rumbo: 'mar', manos: [[G('espejo')], [N('mar', 9)], [N('flor', 2)], [N('flor', 3)]] }).cartas(0, 0, 0, 0).resp(0, 1);
    // Empatan con el 9 de Mar; gana quien va atrás, el jugador 0 (con Espejo).
    expect(m.de('ronda_ganada')[0].jugador).toBe(0);
    expect(m.de('huella_dejada')).toHaveLength(0);
  });

  it('huella sobre huella: la vieja va al descarte', () => {
    const vieja = N('sol', 4);
    const m = new Mesa({ pos: [10, 20, 20, 20], rumbo: 'mar', huellas: { 10: vieja }, manos: [[N('mar', 9)], [N('flor', 1)], [N('flor', 2)], [N('flor', 3)]] }).cartas(0, 0, 0, 0);
    expect(m.de('huella_dejada')[0].reemplaza).toEqual(vieja);
    expect(m.e.descarte.some((c) => c.id === vieja.id)).toBe(true);
    expect(m.e.huellas[10]).not.toEqual(vieja);
  });

  it('quien cae sobre una huella puede cambiarla por una carta de su mano', () => {
    const huella = N('mar', 8);
    // El jugador 0 va en el 10, pierde (avanza 1) y cae en el 11, donde hay una huella.
    const m = new Mesa({ pos: [10, 20, 20, 20], rumbo: 'mar', huellas: { 11: huella }, manos: [[N('flor', 1), N('monte', 2), N('mar', 3), N('flor', 4)], [N('mar', 9)], [N('mar', 8)], [N('mar', 7)]] }).cartas(0, 0, 0, 0);
    const q = m.e.pendientes.find((p) => p.tipo === 'cambio')!;
    expect(q).toMatchObject({ jugador: 0, casilla: 11 });
    expect(q.opciones).toContain(-1);
    const antes = m.e.mano[0][2];
    m.resp(0, 2);
    expect(m.e.mano[0][2]).toEqual(huella);
    expect(m.e.huellas[11]).toEqual(antes);
    expect(m.de('huella_recogida')[0]).toMatchObject({ jugador: 0, casilla: 11 });
  });

  it('se puede dejar la huella como está (−1)', () => {
    const huella = N('mar', 8);
    const m = new Mesa({ pos: [10, 20, 20, 20], rumbo: 'mar', huellas: { 11: huella }, manos: [[N('flor', 1)], [N('mar', 9)], [N('mar', 8)], [N('mar', 7)]] }).cartas(0, 0, 0, 0);
    m.resp(0, -1);
    expect(m.e.huellas[11]).toEqual(huella);
    expect(m.de('huella_recogida')).toHaveLength(0);
  });
});

describe('Casillas', () => {
  it('casilla del palo que manda: avanza 1 más', () => {
    // Pierde en el 1 (Sol) con +1 → casilla 2 (Mar). Manda Mar.
    const m = new Mesa({ pos: [1, 20, 20, 20], rumbo: 'mar', manos: [[N('flor', 1)], [N('mar', 9)], [N('mar', 8)], [N('mar', 7)]] }).cartas(0, 0, 0, 0).cerrarRonda();
    expect(m.de('avance').find((x) => x.jugador === 0 && x.motivo === 'palo')).toMatchObject({ desde: 2, hasta: 3 });
  });

  it('atajo: avanza 3 más, y solo se cumple una casilla (no se activa la de destino)', () => {
    // Pierde en el 8 → 9 (atajo) → 12 (Mar), con Mar mandando: no suma el +1 de palo.
    const m = new Mesa({ pos: [8, 20, 20, 20], rumbo: 'mar', manos: [[N('flor', 1)], [N('mar', 9)], [N('mar', 8)], [N('mar', 7)]] }).cartas(0, 0, 0, 0).cerrarRonda();
    expect(m.de('avance').filter((x) => x.jugador === 0).map((x) => [x.motivo, x.desde, x.hasta])).toEqual([['ronda', 8, 9], ['atajo', 9, 12]]);
    expect(m.e.pos[0]).toBe(12);
  });

  it('duelo: el número más alto avanza 3; los dos reponen la carta', () => {
    const m = new Mesa({
      pos: [12, 20, 20, 20], rumbo: 'sol',
      manos: [[N('flor', 1), N('monte', 9), N('mar', 2), N('flor', 3)], [N('mar', 9), N('mar', 4), N('mar', 2), N('mar', 3)], [N('mar', 8)], [N('mar', 7)]],
    }).cartas(0, 0, 0, 0);
    expect(m.e.pendientes[0]).toMatchObject({ jugador: 0, tipo: 'rival' });
    m.resp(0, 1);
    expect(m.e.pendientes.map((p) => [p.jugador, p.tipo])).toEqual([[0, 'duelo'], [1, 'duelo']]);
    const jugada0 = m.e.mano[0][1], jugada1 = m.e.mano[1][1];
    m.resp(1, 1).resp(0, 1); // simultáneo: el orden de respuesta no importa
    expect(m.de('duelo')[0]).toMatchObject({ retador: 0, rival: 1, ganador: 0 });
    expect(m.de('avance').find((x) => x.motivo === 'duelo')).toMatchObject({ jugador: 0 });
    expect(m.e.mano[0][1].id).not.toBe(jugada0.id);
    expect(m.e.mano[1][1].id).not.toBe(jugada1.id);
    expect(m.e.mano[0]).toHaveLength(4);
    expect(m.e.mano[1]).toHaveLength(4);
  });

  it('duelo: un giro vale 0 y el empate no mueve a nadie', () => {
    const base = {
      pos: [12, 20, 20, 20], rumbo: 'sol' as const,
      manos: [[N('flor', 1), G('rosa'), N('mar', 2), N('flor', 3)], [N('mar', 9), G('amiga'), N('mar', 2), N('mar', 3)], [N('mar', 8)], [N('mar', 7)]],
    };
    let m = new Mesa(base).cartas(0, 0, 0, 0).resp(0, 1).resp(0, 1).resp(1, 2); // giro 0 contra 2: pierde el retador
    expect(m.de('duelo')[0]).toMatchObject({ ganador: 1 });
    m = new Mesa(base).cartas(0, 0, 0, 0).resp(0, 1).resp(0, 2).resp(1, 2); // 2 contra 2: empate
    expect(m.de('duelo')[0]).toMatchObject({ ganador: null });
    expect(m.de('avance').filter((x) => x.motivo === 'duelo')).toHaveLength(0);
  });

  it('adivina: si aciertas el palo, avanzas 2 y el otro retrocede 2', () => {
    // El jugador 0 pierde en el 4 → 5 (adivina) y predice que el 1 jugará Monte.
    const m = new Mesa({ pos: [4, 20, 20, 20], rumbo: 'sol', manos: [[N('flor', 1)], [N('mar', 9)], [N('mar', 8)], [N('mar', 7)]] }).cartas(0, 0, 0, 0);
    m.resp(0, 1).resp(0, 2); // rival 1, palo Monte
    m.cerrarRonda();
    expect(m.de('adivina_prediccion')[0]).toMatchObject({ jugador: 0, de: 1, palo: 'monte' });
    expect(m.e.adivinanzas).toEqual([{ i: 0, de: 1, k: 'monte' }]);
    // Ronda 2: el jugador 1 juega Monte.
    const pos0 = m.e.pos[0], pos1 = m.e.pos[1];
    m.e.mano[1][0] = N('monte', 9);
    m.e.rumbo = 'sol';
    m.ev = [];
    m.cartas(0, 0, 0, 0);
    const r = m.de('adivina_resultado')[0];
    expect(r).toMatchObject({ jugador: 0, de: 1, palo: 'monte', acierto: true });
    expect(m.de('avance').find((x) => x.motivo === 'adivina')).toMatchObject({ jugador: 0 });
    expect(m.de('retroceso')[0]).toMatchObject({ jugador: 1 });
    expect(pos0).toBeGreaterThanOrEqual(0); expect(pos1).toBeGreaterThanOrEqual(0);
  });

  it('adivina: quien retrocede no baja de la salida', () => {
    const m = new Mesa({ pos: [4, 20, 20, 20], rumbo: 'sol', manos: [[N('flor', 1)], [N('mar', 9)], [N('mar', 8)], [N('mar', 7)]] }).cartas(0, 0, 0, 0);
    m.resp(0, 1).resp(0, 1); // rival 1, palo Mar
    m.cerrarRonda();
    m.e.pos[1] = 0;
    m.e.rumbo = 'sol';
    m.e.mano[1] = [N('mar', 1), N('mar', 1), N('mar', 1), N('mar', 1)];
    for (const j of [0, 2, 3]) m.e.mano[j] = [N('monte', 9), N('monte', 9), N('monte', 9), N('monte', 9)];
    m.ev = [];
    m.cartas(0, 0, 0, 0);
    expect(m.de('retroceso')[0]).toMatchObject({ jugador: 1, desde: 1, hasta: 0 });
    expect(m.e.pos[1]).toBe(0);
  });

  it('adivina: un giro nunca coincide con el palo predicho', () => {
    const m = new Mesa({ pos: [4, 20, 20, 20], rumbo: 'sol', manos: [[N('flor', 1)], [N('mar', 9)], [N('mar', 8)], [N('mar', 7)]] }).cartas(0, 0, 0, 0);
    m.resp(0, 1).resp(0, 1);
    m.cerrarRonda();
    m.e.mano[1] = [G('rosa'), N('mar', 1), N('mar', 1), N('mar', 1)];
    m.ev = [];
    m.cartas(0, 0, 0, 0).resp(1, 0);
    expect(m.de('adivina_resultado')[0].acierto).toBe(false);
  });
});

describe('Final de la partida', () => {
  it('quien completa 64 pasos gana; con varios gana quien llegó más lejos', () => {
    const m = new Mesa({
      np: 3, pos: [60, 61, 20], rumbo: 'mar',
      manos: [[N('mar', 9)], [N('mar', 8)], [N('flor', 1)]],
    }).cartas(0, 0, 0).cerrarRonda();
    expect(m.e.gana).toBe(0); // 65 contra 64
    const f = m.de('partida_terminada')[0];
    expect(f.ganador).toBe(0);
    expect(f.ranking[0]).toBe(0);
  });

  it('si siguen empatados, gana la carta más fuerte de esa ronda', () => {
    const m = new Mesa({
      np: 3, pos: [59, 61, 20], rumbo: 'mar',
      manos: [[N('mar', 9)], [N('mar', 8)], [N('flor', 1)]],
    }).cartas(0, 0, 0).cerrarRonda();
    expect(m.e.pos[0]).toBe(64);
    expect(m.e.pos[1]).toBe(64);
    expect(m.e.gana).toBe(0);
  });

  it('quien ya llegó a la meta no cumple casilla ni recoge huella', () => {
    const m = new Mesa({
      np: 3, pos: [61, 20, 20], rumbo: 'mar', huellas: { 2: N('sol', 3) },
      manos: [[N('mar', 9)], [N('flor', 1)], [N('flor', 2)]],
    }).cartas(0, 0, 0);
    expect(m.e.gana).toBe(0);
    expect(m.e.pos[0]).toBe(66); // cae en la casilla 2 (Mar, que manda) pero ya ganó: no suma 1 más
    expect(m.e.pendientes).toHaveLength(0);
  });

  it('después de ganar no se aceptan más acciones', () => {
    const m = new Mesa({ np: 3, pos: [60, 20, 20], rumbo: 'mar', manos: [[N('mar', 9)], [N('flor', 1)], [N('flor', 2)]] }).cartas(0, 0, 0);
    expect(() => aplicar(m.e, { tipo: 'responder', jugador: 0, valor: 0 })).toThrow();
  });
});

describe('Validación de acciones', () => {
  it('rechaza respuestas fuera de las opciones o de quien no debe decidir', () => {
    const m = new Mesa();
    expect(() => m.resp(0, 9)).toThrow();
    expect(() => aplicar(m.e, { tipo: 'responder', jugador: 7, valor: 0 })).toThrow();
  });

  it('aplicar no modifica el estado de entrada', () => {
    const m = new Mesa();
    const antes = JSON.stringify(m.e);
    aplicar(m.e, { tipo: 'responder', jugador: 0, valor: 0 });
    expect(JSON.stringify(m.e)).toBe(antes);
  });
});
