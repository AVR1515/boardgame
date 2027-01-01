// Geometría de la ruta: matemática pura (sin Three.js) para poder probarla.
// Dos anillos concéntricos con el mismo contorno ondulado (radio = R·(1 + 0,1045·cos 4θ), θ = 0 al Norte y creciendo
// hacia la derecha): el exterior (vuelta 1, 40 casillas) y el interior (vuelta 2, 32 casillas, un escalón más alto).
// Una rampa sube de la última casilla de afuera a la primera de adentro y la meta es una tarima junto a la rosa.
// Mundo 3D: el Norte es −Z, el Este +X. Las casillas de cada anillo tienen igual arco.
import { META, N, N_INT } from '../motor/reglas.ts';

export const ANCHO_RUTA = 90 / 40;
const AMPLITUD = 46 / 440;
/** Radio medio de cada anillo (unidades de mundo). */
export const RADIO_EXT = 15.2;
export const RADIO_INT = 11.4;
/** Cuánto más alto está el anillo interior. */
export const NIVEL_INT = 0.35;

export interface PuntoRuta { x: number; z: number; tx: number; tz: number; nx: number; nz: number; th: number }

export interface Anillo {
  n: number;
  radioBase: number;
  /** Altura extra de la ruta (0 afuera, NIVEL_INT adentro). */
  nivel: number;
  largo: number;
  largoCasilla: number;
  radio(th: number): number;
  /** Punto de la línea central a una distancia `s` de arco, con tangente (hacia la derecha) y normal (hacia afuera). */
  puntoEn(s: number): PuntoRuta;
  sCentro(i: number): number;
  sInicio(i: number): number;
  centro(i: number): PuntoRuta;
}

const M = 8192;

function crearAnillo(radioBase: number, n: number, nivel: number, thCasilla0: number): Anillo {
  const radio = (th: number): number => radioBase * (1 + AMPLITUD * Math.cos(4 * th));
  const xy = (th: number) => { const r = radio(th); return [r * Math.sin(th), -r * Math.cos(th)] as const; };
  const TH = new Float64Array(M + 1);
  const S = new Float64Array(M + 1);
  let acum = 0;
  let [px, pz] = xy(0);
  for (let i = 0; i <= M; i++) {
    const th = (i / M) * Math.PI * 2;
    const [x, z] = xy(th);
    if (i > 0) acum += Math.hypot(x - px, z - pz);
    TH[i] = th; S[i] = acum; px = x; pz = z;
  }
  const largo = S[M];
  const largoCasilla = largo / n;
  const thetaDeS = (s: number): number => {
    s = ((s % largo) + largo) % largo;
    let lo = 0, hi = M;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (S[m] <= s) lo = m; else hi = m; }
    const f = (s - S[lo]) / (S[hi] - S[lo] || 1);
    return TH[lo] + f * (TH[hi] - TH[lo]);
  };
  const sDeTheta = (th: number): number => {
    const t = ((th % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const x = (t / (Math.PI * 2)) * M, i = Math.min(M - 1, Math.floor(x));
    return S[i] + (x - i) * (S[i + 1] - S[i]);
  };
  const puntoEn = (s: number): PuntoRuta => {
    const th = thetaDeS(s);
    const e = 1e-4;
    const [x, z] = xy(th), [x2, z2] = xy(th + e), [x1, z1] = xy(th - e);
    const l = Math.hypot(x2 - x1, z2 - z1);
    const tx = (x2 - x1) / l, tz = (z2 - z1) / l;
    return { x, z, tx, tz, nx: tz, nz: -tx, th };
  };
  const sRef = sDeTheta(thCasilla0);
  const sCentro = (i: number): number => sRef + i * largoCasilla;
  return {
    n, radioBase, nivel, largo, largoCasilla, radio, puntoEn,
    sCentro, sInicio: (i) => sRef + (i - 0.5) * largoCasilla,
    centro: (i) => puntoEn(sCentro(((i % n) + n) % n)),
  };
}

/** Anillo exterior: la casilla 0 (salida) está centrada en el Norte. */
export const EXT = crearAnillo(RADIO_EXT, N, 0, 0);
/**
 * Anillo interior: su primera casilla queda justo «adentro» de la última de afuera (mismo ángulo),
 * para que la rampa sea una línea recta hacia el centro.
 */
export const INT = crearAnillo(RADIO_INT, N_INT, NIVEL_INT, EXT.centro(N - 1).th);
export const ANILLOS = [EXT, INT] as const;

// Compatibilidad con el resto de la escena (anillo exterior).
export const NUM_CASILLAS = N;
export const LARGO = EXT.largo;
export const LARGO_CASILLA = EXT.largoCasilla;
export const puntoEn = EXT.puntoEn;
export const sCentroCasilla = EXT.sCentro;
export const sInicioCasilla = EXT.sInicio;

/** La tarima de la meta: dentro del anillo interior, en el mismo ángulo en que empieza. */
export const TARIMA_RADIO = 1.15;
export const TARIMA: PuntoRuta = (() => {
  const th = INT.centro(0).th;
  const r = INT.radio(th) - ANCHO_RUTA / 2 - 1.3;
  return { x: r * Math.sin(th), z: -r * Math.cos(th), tx: Math.cos(th), tz: Math.sin(th), nx: Math.sin(th), nz: -Math.cos(th), th };
})();

export interface Sitio extends PuntoRuta { nivel: number; anillo: 0 | 1 | 2 }

/** Dónde está la posición `pos` (0..META): casilla del anillo exterior, del interior o la tarima de la meta. */
export function ubicar(pos: number): Sitio {
  if (pos < N) return { ...EXT.centro(Math.max(0, pos)), nivel: 0, anillo: 0 };
  if (pos < META) return { ...INT.centro(pos - N), nivel: NIVEL_INT, anillo: 1 };
  return { ...TARIMA, nivel: NIVEL_INT, anillo: 2 };
}

/** Primera casilla y cantidad de casillas de cada zona (0 Norte, 1 Este, 2 Sur, 3 Oeste) en un anillo. */
export function casillasDeZona(anillo: 0 | 1, z: number): { primera: number; cuenta: number } {
  if (anillo === 0) return { primera: (N - N / 10 + (N / 4) * z) % N, cuenta: N / 4 };
  return { primera: (N_INT - 2 + (N_INT / 4) * z) % N_INT, cuenta: N_INT / 4 };
}

/** Compatibilidad: punto del centro de una casilla del anillo exterior. */
export const centroCasilla = (i: number): PuntoRuta => EXT.centro(i);

/** Puertas entre zonas: justo antes de la primera casilla de cada zona, en cada anillo. */
export const PUERTAS_EXT = [0, 1, 2, 3].map((z) => casillasDeZona(0, z).primera);
export const PUERTAS_INT = [0, 1, 2, 3].map((z) => casillasDeZona(1, z).primera);
