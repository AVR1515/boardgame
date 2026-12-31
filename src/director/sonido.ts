// Sonidos sintetizados con Web Audio (sin archivos). No suena nada hasta el primer toque del jugador.

let ctx: AudioContext | null = null;
let maestro: GainNode | null = null;
export const ajustesSonido = { activo: true, volumen: 0.7, musica: true, vibrar: true };

export function activarAudio(): void {
  try {
    if (!ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      maestro = ctx.createGain();
      maestro.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') void ctx.resume();
    maestro!.gain.value = ajustesSonido.volumen;
  } catch { /* sin audio */ }
}

export function fijarVolumen(v: number): void {
  ajustesSonido.volumen = v;
  if (maestro) maestro.gain.value = v;
}

function tono(f0: number, f1: number, dur: number, tipo: OscillatorType, vol: number, retraso = 0): void {
  if (!ctx || !maestro || !ajustesSonido.activo || ctx.state !== 'running') return;
  const t0 = ctx.currentTime + retraso;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = tipo;
  o.frequency.setValueAtTime(f0, t0);
  o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(maestro);
  o.start(t0); o.stop(t0 + dur + 0.02);
}

function ruido(dur: number, vol: number, retraso = 0, filtro = 1800): void {
  if (!ctx || !maestro || !ajustesSonido.activo || ctx.state !== 'running') return;
  const t0 = ctx.currentTime + retraso;
  const n = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buf = ctx.createBuffer(1, n, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = ctx.createBufferSource(); s.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filtro;
  const g = ctx.createGain(); g.gain.value = vol;
  s.connect(f); f.connect(g); g.connect(maestro);
  s.start(t0);
}

/** Notas de una escala mayor para que una cadena de saltos suene a melodía. */
const ESCALA = [0, 2, 4, 5, 7, 9, 11, 12];
const nota = (base: number, i: number) => base * Math.pow(2, ESCALA[i % 8] / 12 + Math.floor(i / 8));

export const sonidos = {
  /** «Boing» al despegar; sube con cada salto de la cadena. */
  salto(i = 0): void { const f = nota(330, i); tono(f, f * 1.9, 0.12, 'sine', 0.22); },
  aterriza(): void { tono(170, 60, 0.13, 'sine', 0.5); ruido(0.06, 0.18, 0, 1400); vibrar(10); },
  rosa(): void {
    for (let k = 0; k < 9; k++) { tono(1400 - k * 60, 600, 0.03, 'square', 0.05, k * 0.09); ruido(0.02, 0.1, k * 0.09, 3000); }
    tono(95, 38, 0.55, 'triangle', 0.5, 0.95); ruido(0.18, 0.25, 0.95, 700);
  },
  relevo(): void { tono(300, 900, 0.25, 'triangle', 0.2); tono(900, 300, 0.25, 'triangle', 0.2, 0.28); },
  celebra(): void { [0, 2, 4, 7].forEach((n, k) => tono(nota(392, n), nota(392, n), 0.22, 'triangle', 0.25, k * 0.11)); tono(nota(392, 7) * 2, nota(392, 7) * 2, 0.5, 'triangle', 0.2, 0.46); },
  companeros(): void { [0, 4, 7].forEach((n, k) => tono(nota(523, n), nota(523, n), 0.3, 'sine', 0.2, k * 0.07)); },
  fanfarria(): void {
    [0, 0, 0, 4, 2, 4, 7].forEach((n, k) => tono(nota(392, n), nota(392, n), k === 6 ? 0.7 : 0.16, 'triangle', 0.26, [0, 0.15, 0.3, 0.45, 0.65, 0.8, 0.95][k]));
    ruido(0.5, 0.2, 0.95, 4000);
  },
  sorpresa(): void { tono(500, 1100, 0.14, 'sine', 0.2); },
  triste(): void { tono(420, 260, 0.35, 'sine', 0.18); },
};

/** Vibración corta (si el navegador la permite y el jugador no la apagó). */
export function vibrar(ms = 12): void {
  if (ajustesSonido.vibrar && typeof navigator !== 'undefined' && 'vibrate' in navigator) { try { navigator.vibrate(ms); } catch { /* no disponible */ } }
}

// ── Música: un fondo suave y tranquilo, generado en el momento (pentatónica, notas largas y bajitas). ──
let temporizador: number | null = null;
let paso = 0;
const PENTA = [0, 2, 4, 7, 9, 12, 14];
export function musica(encendida: boolean): void {
  if (temporizador !== null) { clearInterval(temporizador); temporizador = null; }
  if (!encendida) return;
  const tocar = () => {
    const mel = PENTA[(paso * 3 + (paso >> 2)) % PENTA.length];
    const f = 261.63 * Math.pow(2, mel / 12);
    tono(f, f, 2.6, 'sine', 0.045);
    if (paso % 4 === 0) { const g = 130.81 * Math.pow(2, PENTA[(paso >> 2) % 4] / 12); tono(g, g, 4.5, 'triangle', 0.05); }
    paso++;
  };
  temporizador = window.setInterval(() => { if (ajustesSonido.activo && ajustesSonido.musica) tocar(); }, 1500);
}
