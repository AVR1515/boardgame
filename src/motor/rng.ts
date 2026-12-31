// Generador pseudoaleatorio con semilla (mulberry32). El estado es un solo entero, así que cabe en JSON.

export function siguienteAzar(estado: { rng: number }): number {
  estado.rng = (estado.rng + 0x6d2b79f5) | 0;
  let t = estado.rng;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Baraja en el sitio (Fisher–Yates), igual que el motor de referencia. */
export function barajar<T>(estado: { rng: number }, a: T[]): T[] {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(siguienteAzar(estado) * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Generador independiente (para los rivales automáticos y las simulaciones). */
export function crearAzar(semilla: number): () => number {
  const e = { rng: semilla | 0 };
  return () => siguienteAzar(e);
}
