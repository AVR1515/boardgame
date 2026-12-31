import { describe, expect, it } from 'vitest';
import { DESCANSAR, META, aplicar, crearPartida, decidir, todasLasCartas, vistaPara, crearAzar, desglose, paloDeZona, zona } from '../src/motor/index.ts';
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
