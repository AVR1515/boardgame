// Reloj de animaciones del director. Todo avanza con `avanzar(dt)` (lo llama la escena cada cuadro),
// así la velocidad (normal / rápida / tocar para saltar) afecta a todo por igual.

type Tarea = { t: number; dur: number; fn: (u: number) => void; fin: () => void };

let tareas: Tarea[] = [];
export const reloj = { velocidad: 1, saltar: false, reducirMovimiento: false, pausado: false, /** segundos de animación acumulados a velocidad 1 (para medir) */ acumulado: 0 };

if (typeof matchMedia !== 'undefined') {
  const mq = matchMedia('(prefers-reduced-motion: reduce)');
  reloj.reducirMovimiento = mq.matches;
  mq.addEventListener?.('change', (e) => { reloj.reducirMovimiento = e.matches; });
}

const factor = () => (reloj.pausado ? 0 : reloj.saltar ? 12 : reloj.velocidad);

export function avanzar(dt: number): void {
  const d = Math.min(dt, 0.05) * factor();
  if (d === 0) return;
  reloj.acumulado += d;
  if (!tareas.length) return;
  const actuales = tareas;
  tareas = [];
  for (const k of actuales) {
    k.t += d;
    const u = Math.min(1, k.t / k.dur);
    k.fn(u);
    if (u >= 1) k.fin(); else tareas.push(k);
  }
  // Las tareas nuevas creadas dentro de fn se añadieron a `tareas` mientras tanto: se conservan.
}

/** Anima durante `seg` segundos (a velocidad normal); llama fn(0..1). */
export function anima(seg: number, fn: (u: number) => void): Promise<void> {
  return new Promise((resolve) => {
    if (seg <= 0) { fn(1); resolve(); return; }
    tareas.push({ t: 0, dur: seg, fn, fin: resolve });
  });
}

export const espera = (seg: number): Promise<void> => anima(seg, () => {});

export function cancelarTodo(): void {
  const t = tareas; tareas = [];
  t.forEach((k) => k.fin());
}

export const suave = (u: number) => u * u * (3 - 2 * u);
export const salida = (u: number) => 1 - (1 - u) * (1 - u);
export const entrada = (u: number) => u * u;
export const rebote = (u: number) => { const c = 1.70158, d = c + 1; return 1 + d * Math.pow(u - 1, 3) + c * Math.pow(u - 1, 2); };
export const mezcla = (a: number, b: number, u: number) => a + (b - a) * u;
