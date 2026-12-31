import { describe, expect, it } from 'vitest';
import { ANCHO_RUTA, ESCALA, LARGO, LARGO_CASILLA, centroCasilla, puntoEn, radioMesa, sCentroCasilla } from '../src/escena/geometria.ts';

describe('Geometría de la ruta', () => {
  it('el radio sigue 440 + 46·cos(4θ)', () => {
    expect(radioMesa(0)).toBe(486);
    expect(radioMesa(Math.PI / 4)).toBeCloseTo(394, 6);
  });
  it('la salida está en el Norte y la ruta avanza hacia la derecha', () => {
    const p = centroCasilla(0);
    expect(p.x).toBeCloseTo(0, 3);
    expect(p.z).toBeCloseTo(-486 * ESCALA, 3);
    expect(p.tx).toBeGreaterThan(0.99); // hacia el Este
    const e = centroCasilla(8); // más o menos al Este
    expect(e.x).toBeGreaterThan(5);
  });
  it('las 32 casillas miden lo mismo a lo largo de la curva', () => {
    let prev = puntoEn(sCentroCasilla(0));
    const largos: number[] = [];
    for (let i = 1; i <= 32; i++) {
      // Distancia de arco aproximada con muchos tramos pequeños.
      let l = 0; let q = prev;
      for (let k = 1; k <= 200; k++) { const r = puntoEn(sCentroCasilla(i - 1) + (LARGO_CASILLA * k) / 200); l += Math.hypot(r.x - q.x, r.z - q.z); q = r; }
      largos.push(l); prev = q;
    }
    for (const l of largos) expect(l).toBeCloseTo(LARGO_CASILLA, 2);
    expect(LARGO_CASILLA * 32).toBeCloseTo(LARGO, 6);
  });
  it('la ruta mide 90 de ancho y la casilla es casi cuadrada', () => {
    expect(ANCHO_RUTA).toBeCloseTo(2.25, 6);
    expect(LARGO_CASILLA / ANCHO_RUTA).toBeGreaterThan(0.9);
    expect(LARGO_CASILLA / ANCHO_RUTA).toBeLessThan(1.15);
  });
  it('la normal apunta hacia afuera', () => {
    for (const i of [0, 5, 11, 20, 27]) { const p = centroCasilla(i); expect(p.nx * p.x + p.nz * p.z).toBeGreaterThan(0); }
  });
});
