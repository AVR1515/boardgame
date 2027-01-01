// Simulación de partidas por turnos con rivales automáticos.  Uso: npm run simular [-- partidas]
import { jugarPartida } from '../src/motor/simulacion.ts';

const n = Number(process.argv[2] ?? 1000);
const mediana = (a: number[]) => { const s = a.slice().sort((x, y) => x - y); return (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2; };

function bloque(titulo: string, np: number, azar: number[], fichas?: number) {
  const t0 = Date.now();
  const rondas: number[] = [];
  const gana = Array(np).fill(0);
  const st = { casa: 0, rumbo: 0, comp: 0, huella: 0, adivina: 0, descansos: 0, eliminados: 0, porFichas: 0 };
  const cas: Record<string, number> = {};
  for (let s = 1; s <= n; s++) {
    const r = jugarPartida({ np, semilla: s * 7919, azar, fichas });
    rondas.push(r.rondas); gana[r.ganador]++;
    for (const k of Object.keys(st) as (keyof typeof st)[]) st[k] += r.estado.stats[k];
    for (const [k, v] of Object.entries(r.estado.stats.casillas)) cas[k] = (cas[k] ?? 0) + v;
  }
  const tot = rondas.reduce((a, b) => a + b, 0);
  console.log(`\n${titulo} (${n} partidas, ${Date.now() - t0} ms)`);
  console.log(`  terminaron: ${rondas.length}/${n} · rondas: mediana ${mediana(rondas)}, media ${(tot / n).toFixed(1)}, mín ${Math.min(...rondas)}, máx ${Math.max(...rondas)}`);
  console.log(`  victorias por asiento: ${gana.map((g) => ((100 * g) / n).toFixed(1) + '%').join(' · ')}`);
  console.log(`  por partida: en casa ${(st.casa / n).toFixed(1)} · rumbo ${(st.rumbo / n).toFixed(1)} · compañeros ${(st.comp / n).toFixed(1)} · huellas ${(st.huella / n).toFixed(1)} · adivinanzas ${(st.adivina / n).toFixed(1)} · descansos ${(st.descansos / n).toFixed(1)}\n  eliminados por partida: ${(st.eliminados / n).toFixed(2)} · ganó por quedarse con fichas: ${((100 * st.porFichas) / n).toFixed(1)}%`);
  console.log(`  casillas por partida: ${Object.entries(cas).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${(v / n).toFixed(1)}`).join(" · ")}`);
}

bloque('4 rivales automáticos (difícil)', 4, [0, 0, 0, 0]);
bloque('Asiento 0 escoge carta al azar contra 3 rivales (difícil)', 4, [1, 0, 0, 0]);
bloque('2 jugadores', 2, [0, 0]);
bloque('3 jugadores', 3, [0, 0, 0]);
bloque('6 jugadores', 6, [0, 0, 0, 0, 0, 0]);
bloque('4 jugadores con 5 fichas', 4, [0, 0, 0, 0], 5);
bloque('2 jugadores con 5 fichas', 2, [0, 0], 5);
