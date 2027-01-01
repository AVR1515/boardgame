import { describe, expect, it } from 'vitest';
import { CASILLAS, CASILLAS_INT, N, N_INT, SUERTES, tipoCasilla, vuelta, DESCANSAR, META, aplicar, crearPartida, decidir, todasLasCartas, vistaPara, crearAzar, desglose, paloDeZona, zona } from '../src/motor/index.ts';
import type { Estado } from '../src/motor/index.ts';
import { jugarPartida } from '../src/motor/simulacion.ts';

const resp = (e: Estado, valor: number, jugador = e.pendientes[0].jugador) => aplicar(e, { tipo: 'responder', jugador, valor });

describe('motor por turnos', () => {
  it('crea 48 cartas únicas y reparte 4 a cada jugador', () => {
    for (const np of [2, 3, 6]) {
      const { estado } = crearPartida({ np, semilla: 5 });
      expect(estado.mano.every((m) => m.length === 4)).toBe(true);
      const ids = todasLasCartas(estado).map((c) => c.id).sort((a, b) => a - b);
      expect(ids).toEqual(Array.from({ length: 48 }, (_, i) => i));
    }
  });

  it('pide el turno a un solo jugador cada vez, empezando por el de la ronda', () => {
    const { estado } = crearPartida({ np: 3, semilla: 1 });
    expect(estado.pendientes).toHaveLength(1);
    expect(estado.pendientes[0].tipo).toBe('carta');
    expect(estado.pendientes[0].jugador).toBe(estado.ctx.orden[0]);
    expect(estado.ctx.orden[0]).toBe(estado.inicial);
    expect(estado.ctx.orden).toHaveLength(3);
  });

  it('el que empieza rota cada ronda', () => {
    let r = crearPartida({ np: 3, semilla: 2 });
    const inicia: number[] = [r.estado.ctx.orden[0]];
    const az = crearAzar(3);
    while (r.estado.ronda < 3 && r.estado.gana === null) {
      const q = r.estado.pendientes[0];
      r = resp(r.estado, decidir(vistaPara(r.estado, q.jugador), q, az));
      if (inicia.length < r.estado.ronda) inicia.push(r.estado.ctx.orden[0]);
    }
    const ini = r.estado.inicial;
    expect(inicia.slice(0, 3)).toEqual([ini % 3, (ini + 1) % 3, (ini + 2) % 3]);
  });

  it('una carta con número avanza su valor y el bono «en casa» (+3) y de rumbo (+2)', () => {
    // Zona de la casilla 0 = Norte (zona(0) = 0); con rosa 0 el palo del Norte es Sol.
    expect(paloDeZona(0, zona(0))).toBe('sol');
    expect(desglose(0, 'mar', 0, { id: 0, k: 'sol', n: 4 })).toMatchObject({ casa: true, manda: false, pasos: 7 });
    expect(desglose(0, 'sol', 0, { id: 0, k: 'sol', n: 4 })).toMatchObject({ casa: true, manda: true, pasos: 9 });
    expect(desglose(0, 'mar', 0, { id: 0, k: 'mar', n: 4 })).toMatchObject({ casa: false, manda: true, pasos: 6 });
    expect(desglose(0, 'flor', 0, { id: 0, k: 'monte', n: 4 })).toMatchObject({ casa: false, manda: false, pasos: 4 });
  });

  it('al jugar una carta se mueve la ficha, se repone la mano y pasa el turno', () => {
    const { estado } = crearPartida({ np: 2, semilla: 11 });
    const i = estado.pendientes[0].jugador;
    const carta = estado.mano[i][0];
    const r = resp(estado, 0);
    expect(r.eventos.some((x) => x.t === 'carta_jugada' && x.jugador === i)).toBe(true);
    expect(r.estado.mano[i]).toHaveLength(4);
    expect(r.estado.mano[i][0].id).not.toBe(carta.id);
    if (r.estado.gana === null && r.estado.pendientes[0]) expect(r.estado.pendientes[0].jugador === i && r.estado.pendientes[0].tipo === 'carta').toBe(false);
  });

  it('Descansar cambia toda la mano y avanza 1', () => {
    const { estado } = crearPartida({ np: 2, semilla: 4 });
    const i = estado.pendientes[0].jugador;
    const antes = estado.mano[i].map((c) => c.id);
    const r = resp(estado, DESCANSAR);
    expect(r.estado.mano[i].map((c) => c.id).some((id) => antes.includes(id))).toBe(false);
    const av = r.eventos.find((x) => x.t === 'avance' && x.motivo === 'descanso');
    expect(av && av.t === 'avance' ? av.hasta - av.desde : 0).toBe(1);
    expect(r.eventos.find((x) => x.t === 'descanso')).toBeTruthy();
  });

  it('rechaza respuestas inválidas y de jugadores sin pregunta', () => {
    const { estado } = crearPartida({ np: 2, semilla: 4 });
    const i = estado.pendientes[0].jugador;
    expect(() => resp(estado, 7, i)).toThrow();
    expect(() => resp(estado, 0, 1 - i)).toThrow();
  });

  it('es determinista: misma semilla y mismas respuestas, mismo resultado', () => {
    const a = jugarPartida({ np: 4, semilla: 99 }), b = jugarPartida({ np: 4, semilla: 99 });
    expect(a.estado).toEqual(b.estado);
  });

  it('el estado es JSON: se puede guardar y seguir jugando', () => {
    const az = crearAzar(1);
    let r = crearPartida({ np: 3, semilla: 8 });
    for (let k = 0; k < 9; k++) { const q = r.estado.pendientes[0]; r = resp(r.estado, decidir(vistaPara(r.estado, q.jugador), q, az)); }
    const copia = JSON.parse(JSON.stringify(r.estado)) as Estado;
    const q = copia.pendientes[0];
    const x = resp(copia, decidir(vistaPara(copia, q.jugador), q, crearAzar(2)));
    const y = resp(r.estado, decidir(vistaPara(r.estado, q.jugador), q, crearAzar(2)));
    expect(x.estado).toEqual(y.estado);
  });

  it('la vista de un jugador nunca contiene manos ajenas', () => {
    const { estado } = crearPartida({ np: 3, semilla: 3 });
    const v = vistaPara(estado, 1);
    const ajenas = new Set([...estado.mano[0], ...estado.mano[2]].map((c) => c.id));
    expect(v.mano.some((c) => ajenas.has(c.id))).toBe(false);
    expect(JSON.stringify(v)).not.toContain('"mano":[' + JSON.stringify(estado.mano[0][0]));
    expect(v.cartasEnMano).toEqual([4, 4, 4]);
  });

  it('partidas completas: terminan, conservan las 48 cartas y hay un ganador en la meta', () => {
    for (const np of [2, 3, 4, 5, 6]) for (let s = 1; s <= 25; s++) {
      const r = jugarPartida({ np, semilla: s * 131, azar: Array(np).fill(0.3) });
      expect(r.estado.gana).not.toBeNull();
      if (!r.estado.stats.porFichas) expect(r.estado.pos[r.ganador]).toBeGreaterThanOrEqual(META);
      else expect(r.estado.fuera.filter((x) => !x)).toHaveLength(1);
      const ids = todasLasCartas(r.estado).map((c) => c.id).sort((a, b) => a - b);
      expect(ids).toEqual(Array.from({ length: 48 }, (_, i) => i));
    }
  });

  it('cada jugador empieza con 5 fichas; el último de la ronda pierde una y quien se queda sin fichas sale', () => {
    const { estado } = crearPartida({ np: 3, semilla: 21 });
    expect(estado.fichas).toEqual([5, 5, 5]);
    let hubo = false;
    for (let s = 1; s <= 40 && !hubo; s++) {
      const r = jugarPartida({ np: 3, semilla: s * 13, fichas: 1, guardarEventos: true });
      const ev = r.eventos;
      if (ev.some((x) => x.t === 'eliminado')) {
        hubo = true;
        const fuera = ev.filter((x) => x.t === 'eliminado').map((x) => (x.t === 'eliminado' ? x.jugador : -1));
        expect(r.estado.fuera.filter(Boolean)).toHaveLength(fuera.length);
        for (const j of fuera) expect(r.estado.fichas[j]).toBe(0);
        expect(fuera).not.toContain(r.ganador);
        // El ranking pone al ganador primero y a los eliminados al final.
        const fin = ev.find((x) => x.t === 'partida_terminada');
        expect(fin && fin.t === 'partida_terminada' ? fin.ranking[0] : -1).toBe(r.ganador);
      }
    }
    expect(hubo).toBe(true);
  });

  it('con una sola ficha gana el último que queda con fichas', () => {
    let porFichas = 0;
    for (let s = 1; s <= 60; s++) if (jugarPartida({ np: 2, semilla: s * 29, fichas: 1 }).estado.stats.porFichas) porFichas++;
    expect(porFichas).toBeGreaterThan(0);
  });

  it('la estrategia importa: quien juega al azar gana muy poco', () => {
    let gana = 0; const n = 150;
    for (let s = 1; s <= n; s++) if (jugarPartida({ np: 4, semilla: s * 17, azar: [1, 0, 0, 0] }).ganador === 0) gana++;
    expect(gana / n).toBeLessThan(0.12);
  });
});


describe('tablero de dos anillos y casillas de acción', () => {
  it('el anillo exterior tiene 40 casillas, el interior 32 y la meta está después', () => {
    expect(CASILLAS).toHaveLength(N);
    expect(CASILLAS_INT).toHaveLength(N_INT);
    expect([N, N_INT, META]).toEqual([40, 32, 72]);
    expect(tipoCasilla(0)).toBe('salida');
    expect(tipoCasilla(N)).toBe(CASILLAS_INT[0]);
    expect(tipoCasilla(META)).toBe('meta');
    expect(vuelta(N - 1)).toBe(1);
    expect(vuelta(N)).toBe(2);
  });

  it('las zonas tienen el mismo tamaño y las del anillo interior están alineadas con las de afuera', () => {
    const fuera = [0, 0, 0, 0], dentro = [0, 0, 0, 0];
    for (let p = 0; p < N; p++) fuera[zona(p)]++;
    for (let p = N; p < META; p++) dentro[zona(p)]++;
    expect(fuera).toEqual([10, 10, 10, 10]);
    expect(dentro).toEqual([8, 8, 8, 8]);
    expect(zona(0)).toBe(0);
    expect(zona(N)).toBe(0); // entrada al interior, también Norte
    expect(zona(N + 5)).toBe(0);
    expect(zona(N + 6)).toBe(1);
    expect(zona(N + 14)).toBe(2);
    expect(zona(N + 22)).toBe(3);
    expect(zona(META)).toBe(0);
  });

  it('todos los tipos de acción existen en algún anillo y hay 11 tarjetas de Suerte', () => {
    const tipos = new Set([...CASILLAS, ...CASILLAS_INT]);
    for (const t of ['brisa', 'fuente', 'mercado', 'faro', 'tormenta', 'niebla', 'peaje', 'suerte', 'atajo', 'duelo', 'adivina']) expect(tipos.has(t as never)).toBe(true);
    expect(SUERTES).toHaveLength(11);
  });

  it('en partidas completas ocurren todas las casillas de acción y el estado sigue siendo válido', () => {
    const vistos = new Set<string>();
    for (let s = 1; s <= 120; s++) {
      const r = jugarPartida({ np: 4, semilla: s * 37, azar: [0.5, 0.5, 0.5, 0.5], guardarEventos: true });
      for (const x of r.eventos) if (x.t === 'casilla') vistos.add(x.tipo);
      expect(r.estado.pos.every((p) => p >= 0)).toBe(true);
      expect(r.estado.fichas.every((f) => f >= 0)).toBe(true);
      const ids = todasLasCartas(r.estado).map((c) => c.id).sort((a, b) => a - b);
      expect(ids).toEqual(Array.from({ length: 48 }, (_, i) => i));
    }
    for (const t of ['brisa', 'fuente', 'mercado', 'faro', 'tormenta', 'niebla', 'peaje', 'suerte', 'atajo', 'duelo', 'adivina']) expect(vistos.has(t)).toBe(true);
  });

  it('la Niebla hace perder el siguiente turno y el Faro es un evento privado', () => {
    let niebla = false, faro = false;
    for (let s = 1; s <= 300 && !(niebla && faro); s++) {
      const r = jugarPartida({ np: 3, semilla: s * 11, azar: [0.3, 0.3, 0.3], guardarEventos: true });
      const ev = r.eventos;
      ev.forEach((x, k) => {
        if (x.t === 'niebla') {
          const j = x.jugador;
          const sig = ev.slice(k + 1).find((y) => (y.t === 'turno' && y.jugador === j) || (y.t === 'turno_perdido' && y.jugador === j));
          if (sig) { niebla = true; expect(sig.t).toBe('turno_perdido'); }
        }
        if (x.t === 'faro') { faro = true; expect(x.para).toBe(x.jugador); }
      });
    }
    expect(niebla).toBe(true);
    expect(faro).toBe(true);
  });

  it('la Tormenta no saca a nadie del anillo interior ni lo manda a negativos', () => {
    for (let s = 1; s <= 120; s++) {
      const r = jugarPartida({ np: 4, semilla: s * 53, guardarEventos: true });
      for (const x of r.eventos) if (x.t === 'retroceso') {
        expect(x.hasta).toBeLessThanOrEqual(x.desde);
        if (x.desde >= N) expect(x.hasta).toBeGreaterThanOrEqual(N);
        else expect(x.hasta).toBeGreaterThanOrEqual(0);
      }
    }
  });
});
