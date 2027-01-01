import { describe, expect, it } from 'vitest';
import { ANCHO_RUTA, EXT, INT, NIVEL_INT, TARIMA, casillasDeZona, ubicar } from '../src/escena/geometria.ts';
import { META, N, N_INT, zona } from '../src/motor/reglas.ts';

describe('geometría de dos anillos', () => {
  it('la salida está al Norte (−Z) y los anillos tienen 40 y 32 casillas de igual arco', () => {
    const p = EXT.centro(0);
    expect(p.x).toBeCloseTo(0, 6); expect(p.z).toBeLessThan(0);
    expect(EXT.n).toBe(N); expect(INT.n).toBe(N_INT);
    for (const a of [EXT, INT]) {
      let q = a.puntoEn(a.sCentro(0));
      for (let i = 1; i <= 5; i++) {
        let l = 0, c = q;
        for (let k = 1; k <= 200; k++) { const r = a.puntoEn(a.sCentro(i - 1) + (a.largoCasilla * k) / 200); l += Math.hypot(r.x - c.x, r.z - c.z); c = r; }
        expect(l).toBeCloseTo(a.largoCasilla, 2); q = a.puntoEn(a.sCentro(i));
      }
      expect(a.largoCasilla * a.n).toBeCloseTo(a.largo, 6);
    }
  });
  it('las casillas son casi cuadradas', () => {
    for (const a of [EXT, INT]) { const r = a.largoCasilla / ANCHO_RUTA; expect(r).toBeGreaterThan(0.9); expect(r).toBeLessThan(1.15); }
  });
  it('la entrada del anillo interior queda frente a la última casilla de afuera (rampa recta)', () => {
    const a = EXT.centro(N - 1), b = INT.centro(0);
    expect(a.th).toBeCloseTo(b.th, 6);
  });
  it('las normales apuntan hacia afuera', () => {
    for (const i of [0, 5, 11, 20, 27]) for (const a of [EXT, INT]) { const p = a.centro(i); expect(p.nx * p.x + p.nz * p.z).toBeGreaterThan(0); }
  });
  it('ubicar: exterior, interior (más alto) y tarima de la meta', () => {
    expect(ubicar(0).anillo).toBe(0); expect(ubicar(N - 1).nivel).toBe(0);
    expect(ubicar(N).anillo).toBe(1); expect(ubicar(N).nivel).toBe(NIVEL_INT);
    const m = ubicar(META); expect(m.anillo).toBe(2); expect(m.x).toBe(TARIMA.x);
  });
  it('las zonas de la escena coinciden con las del motor', () => {
    for (const z of [0, 1, 2, 3]) {
      const e = casillasDeZona(0, z), i = casillasDeZona(1, z);
      for (let k = 0; k < e.cuenta; k++) expect(zona((e.primera + k) % N)).toBe(z);
      for (let k = 0; k < i.cuenta; k++) expect(zona(N + ((i.primera + k) % N_INT))).toBe(z);
    }
  });
});
