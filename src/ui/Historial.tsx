import { useJuego, poner } from '../partida/almacen.ts';

export function Historial() {
  const abierto = useJuego((s) => s.historialAbierto);
  const h = useJuego((s) => s.historial);
  if (!abierto) return null;
  const rondas = h.slice().reverse();
  return (
    <aside className="historial" role="dialog" aria-label="Historial de la partida">
      <div className="historial-cab">
        <b>Historial</b>
        <button className="icono" aria-label="Cerrar el historial" onClick={() => poner({ historialAbierto: false })}>✕</button>
      </div>
      <div className="historial-cuerpo">
        {rondas.map((r, i) => (
          <details key={r.ronda} open={i < 2}>
            <summary>Ronda {r.ronda || '—'}</summary>
            {r.lineas.map((l, k) => <p key={k}>{l}</p>)}
          </details>
        ))}
        {!rondas.length && <p>Aún no ha pasado nada.</p>}
      </div>
    </aside>
  );
}
