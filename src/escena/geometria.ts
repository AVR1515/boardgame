// Geometría de la ruta: matemática pura (sin Three.js) para poder probarla.
// Mesa de 1200 × 1200 con centro en (600, 600). Radio = 440 + 46·cos(4θ), θ = 0 al Norte y creciendo hacia la derecha.
// Mundo 3D: 1 unidad = 40 unidades de mesa; el Norte es −Z, el Este +X.

export const ESCALA = 1 / 40;
export const ANCHO_RUTA = 90 * ESCALA;
export const NUM_CASILLAS = 32;

export const radioMesa = (th: number): number => 440 + 46 * Math.cos(4 * th);

const M = 8192;
const TH = new Float64Array(M + 1);
const S = new Float64Array(M + 1);
const xy = (th: number) => { const r = radioMesa(th) * ESCALA; return [r * Math.sin(th), -r * Math.cos(th)] as const; };
(() => {
  let acum = 0;
  let [px, pz] = xy(0);
  for (let i = 0; i <= M; i++) {
    const th = (i / M) * Math.PI * 2;
    const [x, z] = xy(th);
    if (i > 0) acum += Math.hypot(x - px, z - pz);
    TH[i] = th; S[i] = acum; px = x; pz = z;
  }
})();

/** Longitud total de la curva (unidades de mundo). */
export const LARGO = S[M];
export const LARGO_CASILLA = LARGO / NUM_CASILLAS;

export interface PuntoRuta { x: number; z: number; tx: number; tz: number; nx: number; nz: number; th: number }

function thetaDeS(s: number): number {
  s = ((s % LARGO) + LARGO) % LARGO;
  let lo = 0, hi = M;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S[m] <= s) lo = m; else hi = m; }
  const f = (s - S[lo]) / (S[hi] - S[lo] || 1);
  return TH[lo] + f * (TH[hi] - TH[lo]);
}

/** Punto de la línea central a una distancia `s` de arco desde el Norte, con tangente (hacia la derecha) y normal (hacia afuera). */
export function puntoEn(s: number): PuntoRuta {
  const th = thetaDeS(s);
  const e = 1e-4;
  const [x, z] = xy(th), [x2, z2] = xy(th + e), [x1, z1] = xy(th - e);
  const l = Math.hypot(x2 - x1, z2 - z1);
  const tx = (x2 - x1) / l, tz = (z2 - z1) / l;
  return { x, z, tx, tz, nx: tz, nz: -tx, th };
}

/** La casilla 0 (salida) está centrada en el Norte. */
export const sCentroCasilla = (i: number): number => i * LARGO_CASILLA;
export const sInicioCasilla = (i: number): number => (i - 0.5) * LARGO_CASILLA;
export const centroCasilla = (i: number): PuntoRuta => puntoEn(sCentroCasilla(((i % 32) + 32) % 32));

/** Puertas entre zonas: justo antes de las casillas 5, 13, 21 y 29. */
export const PUERTAS = [5, 13, 21, 29];
