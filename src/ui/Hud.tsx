import { NOMBRE_PALO, NOMBRE_ZONA, META, N, paloDeZona, zona } from '../motor/index.ts';
import { COLOR_JUGADOR } from '../escena/colores.ts';
import { NOMBRES } from '../director/director.ts';
import { useJuego, poner, humanoActivo } from '../partida/almacen.ts';
import { useAjustes } from '../ajustes.ts';
import { reloj } from '../director/tiempo.ts';
import { SimboloPalo } from './Simbolos.tsx';

export function Hud() {
  const visual = useJuego((s) => s.visual);
  const np = useJuego((s) => s.config.np);
  const leyenda = useAjustes((s) => s.leyenda);
  const ocupado = useAjustes((s) => s.ocupado);
  const abierto = useJuego((s) => s.historialAbierto);
  const humanos = useJuego((s) => s.config.humanos);
  const estado = useJuego((s) => s.estado);
  const yo = humanos > 1 ? (humanoActivo(estado, humanos) ?? 0) : 0;
  const z = zona((visual.pos[yo] ?? 0) % N);
  const miPalo = paloDeZona(visual.rosa, z);

  return (
    <header className="hud">
      <div className="hud-fila">
        <div className="chip" aria-label={visual.rumbo ? `Manda ${NOMBRE_PALO[visual.rumbo]}` : 'Aún no hay rumbo'}>
          <span className="chip-t">Manda</span>
          {visual.rumbo ? <><SimboloPalo palo={visual.rumbo} className="chip-s" caja /><b>{NOMBRE_PALO[visual.rumbo]}</b></> : <b>—</b>}
        </div>
        <div className="chip" aria-label={`Tu zona es ${NOMBRE_ZONA[z]} y su palo es ${NOMBRE_PALO[miPalo]}: tu carta de ese palo vale 3 más`}>
          <span className="chip-t">{humanos > 1 ? 'Zona' : 'Tu zona'}</span>
          <b>{NOMBRE_ZONA[z]}</b>
          <SimboloPalo palo={miPalo} className="chip-s" caja /><b>{NOMBRE_PALO[miPalo]}</b>
        </div>
        <button className="icono" aria-label="Historial de la ronda" aria-expanded={abierto} onClick={() => poner({ historialAbierto: !abierto })}>
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M5 4h14v2H5zM5 10h14v2H5zM5 16h9v2H5z" fill="currentColor" /></svg>
        </button>
        <button className="icono" aria-label="Pausa" onClick={() => { reloj.pausado = true; poner({ pausa: true }); }}>
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor" /></svg>
        </button>
      </div>
      <ul className="jugadores" aria-label="Posición de cada jugador">
        {Array.from({ length: np }, (_, i) => {
          const p = visual.pos[i] ?? 0;
          return (
            <li key={i} className={`${humanos === 1 && i === 0 ? 'yo' : ''} ${visual.turno === i ? 'turno' : ''}`} aria-current={visual.turno === i ? 'true' : undefined}>
              <span className="punto" style={{ background: COLOR_JUGADOR[i] }} aria-hidden="true" />
              <span className="jn">{NOMBRES[i]}</span>
              <span className="jv">{(visual.fichas[i] ?? 1) <= 0 ? 'Fuera' : p >= META ? '¡Meta!' : `V${Math.min(2, Math.floor(p / N) + 1)} · faltan ${META - p}`}<span className="fichas" role="img" aria-label={`${visual.fichas[i] ?? 0} fichas`}>{Array.from({ length: Math.max(0, visual.fichas[i] ?? 0) }, (_, k) => <i key={k} style={{ background: COLOR_JUGADOR[i] }} />)}</span></span>
              <span className="barrita" aria-hidden="true"><i style={{ width: `${Math.min(100, (100 * p) / META)}%` }} /></span>
            </li>
          );
        })}
      </ul>
      <div className="leyenda" role="status" aria-live="polite">{leyenda || (ocupado ? '' : '\u00a0')}</div>
    </header>
  );
}
