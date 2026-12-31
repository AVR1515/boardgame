import { describe, expect, it } from 'vitest';
import {
  aplicar, crearAzar, crearPartida, decidir, frase, jugarPartida, todasLasCartas, vistaPara, META,
} from '../../src/motor-clasico/index.ts';
import type { Estado } from '../../src/motor-clasico/index.ts';

const mediana = (a: number[]) => { const s = a.slice().sort((x, y) => x - y); return (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2; };

function verificarInvariantes(e: Estado) {
  const cartas = todasLasCartas(e);
  // En todo momento hay exactamente 48 cartas entre manos, mazo, descarte, huellas (y las jugadas en la mesa).
  expect(cartas).toHaveLength(48);
  expect(new Set(cartas.map((c) => c.id)).size).toBe(48);
  if (e.gana === null && e.etapa === 'cartas') e.mano.forEach((m) => expect(m).toHaveLength(4));
  e.pos.forEach((p) => expect(p).toBeGreaterThanOrEqual(0));
  Object.keys(e.huellas).forEach((k) => { expect(Number(k)).toBeGreaterThan(0); expect(Number(k)).toBeLessThan(32); });
}

describe('Invariantes en partidas completas', () => {
  for (const np of [2, 3, 4, 5, 6]) {
    it(`${np} jugadores: siempre 48 cartas, manos de 4, y la partida termina`, () => {
      for (let s = 1; s <= 40; s++) {
        const r = jugarPartida({ np, semilla: s, azar: Array(np).fill(0.3), alCambiar: (e) => verificarInvariantes(e) });
        expect(r.estado.pos.some((p) => p >= META)).toBe(true);
        expect(r.estado.gana).not.toBeNull();
      }
    });
  }

  it('jugadores que escogen siempre al azar también terminan sin romper nada', () => {
    for (let s = 1; s <= 40; s++) jugarPartida({ np: 6, semilla: s, azar: Array(6).fill(1), alCambiar: (e) => verificarInvariantes(e) });
  });

  it('cada ronda produce eventos en un orden coherente', () => {
    const r = jugarPartida({ np: 4, semilla: 5, guardarEventos: true });
    const t = r.eventos.map((e) => e.t);
    expect(t[0]).toBe('partida_creada');
    expect(t[t.length - 1]).toBe('partida_terminada');
    // En cada ronda: ronda_inicio → cartas_reveladas → clasificacion → ... → ronda_fin
    let i = 0;
    while ((i = t.indexOf('ronda_inicio', i)) >= 0) {
      const rev = t.indexOf('cartas_reveladas', i), cla = t.indexOf('clasificacion', i);
      expect(rev).toBeGreaterThan(i);
      expect(cla).toBeGreaterThan(rev);
      i++;
    }
    expect(t.filter((x) => x === 'ronda_inicio').length).toBe(r.rondas);
  });
});

describe('Guardado y repetición', () => {
  it('el estado es JSON puro: guardar a mitad de partida y seguir da el mismo resultado', () => {
    const jugar = (guardarEn: number | null) => {
      const azar = crearAzar(99);
      let r = crearPartida({ np: 4, semilla: 12345 });
      let e = r.estado;
      let n = 0;
      while (e.gana === null) {
        if (n === guardarEn) e = JSON.parse(JSON.stringify(e)) as Estado; // «cerrar y volver a abrir la app»
        const q = e.pendientes[0];
        e = aplicar(e, { tipo: 'responder', jugador: q.jugador, valor: decidir(vistaPara(e, q.jugador), q, azar, 0.1) }).estado;
        n++;
      }
      return JSON.stringify(e);
    };
    const normal = jugar(null);
    for (const k of [1, 7, 20, 40, 60]) expect(jugar(k)).toBe(normal);
  });

  it('con la misma semilla y las mismas decisiones, la partida se repite igual', () => {
    const a = jugarPartida({ np: 5, semilla: 777, guardarEventos: true });
    const b = jugarPartida({ np: 5, semilla: 777, guardarEventos: true });
    expect(JSON.stringify(b.eventos)).toBe(JSON.stringify(a.eventos));
    const c = jugarPartida({ np: 5, semilla: 778, guardarEventos: true });
    expect(JSON.stringify(c.eventos)).not.toBe(JSON.stringify(a.eventos));
  });
});

describe('Información oculta', () => {
  it('los rivales automáticos deciden igual aunque cambien las cartas de los demás', () => {
    for (let s = 1; s <= 25; s++) {
      let e = crearPartida({ np: 4, semilla: s }).estado;
      const azar = crearAzar(s);
      while (e.gana === null) {
        const q = e.pendientes[0];
        const v1 = vistaPara(e, q.jugador);
        // Mundo paralelo: las manos y el mazo ajenos son otros, pero lo público es igual.
        const e2 = structuredClone(e);
        for (let j = 0; j < e2.np; j++) if (j !== q.jugador) e2.mano[j] = e2.mano[j].slice().reverse().map((c) => ({ ...c, id: c.id + 500 }));
        e2.mazo = [];
        if (e2.etapa === 'cartas') e2.ctx.originales = e2.ctx.originales.map(() => null);
        const v2 = vistaPara(e2, q.jugador);
        expect(JSON.stringify(v2)).toBe(JSON.stringify(v1));
        const sem = Math.floor(azar() * 1e9);
        expect(decidir(v2, q, crearAzar(sem), 0.2)).toBe(decidir(v1, q, crearAzar(sem), 0.2));
        e = aplicar(e, { tipo: 'responder', jugador: q.jugador, valor: decidir(v1, q, azar, 0.2) }).estado;
      }
    }
  });

  it('la vista no incluye las cartas escogidas mientras se escoge', () => {
    const e = crearPartida({ np: 4, semilla: 9 }).estado;
    expect(vistaPara(e, 0).reveladas).toEqual([]);
    expect(vistaPara(e, 0).mano).toEqual(e.mano[0]);
    expect(vistaPara(e, 0).cartasEnMano).toEqual([4, 4, 4, 4]);
    expect(JSON.stringify(vistaPara(e, 0))).not.toContain(JSON.stringify(e.mano[1][0]));
  });
});

describe('Frases del historial', () => {
  it('describen los eventos en español, hablándole de tú al jugador 0', () => {
    const r = jugarPartida({ np: 4, semilla: 21, guardarEventos: true });
    const frases = r.eventos.map((e) => frase(e, ['Tú', 'Luis', 'Sofía', 'Leo'], 0)).filter(Boolean) as string[];
    expect(frases.length).toBeGreaterThan(30);
    expect(frases.some((f) => f.startsWith('Ronda 1: manda'))).toBe(true);
    expect(frases.every((f) => !f.includes('undefined') && !f.includes('NaN'))).toBe(true);
  });
});

describe('Simulación de 1,000 partidas', () => {
  it('cuatro rivales automáticos: todas terminan con mediana cercana a 15 rondas', () => {
    const rondas: number[] = [];
    for (let s = 1; s <= 1000; s++) rondas.push(jugarPartida({ np: 4, semilla: s * 7919 }).rondas);
    expect(rondas).toHaveLength(1000);
    expect(Math.abs(mediana(rondas) - 15)).toBeLessThanOrEqual(1);
  }, 60000);

  it('un jugador que escoge al azar gana alrededor del 3%', () => {
    let gana = 0;
    const n = 2000;
    for (let s = 1; s <= n; s++) if (jugarPartida({ np: 4, semilla: s * 104729, azar: [1, 0, 0, 0] }).ganador === 0) gana++;
    const pct = (100 * gana) / n;
    console.log(`El jugador al azar ganó ${pct.toFixed(1)}%`);
    expect(pct).toBeGreaterThan(1.5);
    expect(pct).toBeLessThan(5.5);
  }, 60000);
});
