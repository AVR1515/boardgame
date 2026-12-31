import { useEffect, useState } from 'react';
import { reloj } from '../director/tiempo.ts';

/** Teléfonos y tablets: el juego solo se ve en horizontal. En vertical se pide girar y la partida queda en pausa. */
const CONSULTA = '(orientation: portrait) and (pointer: coarse)';

export function useVertical(): boolean {
  const [vertical, setVertical] = useState(() => matchMedia(CONSULTA).matches);
  useEffect(() => {
    const m = matchMedia(CONSULTA);
    const f = () => setVertical(m.matches);
    m.addEventListener('change', f);
    return () => m.removeEventListener('change', f);
  }, []);
  return vertical;
}

/** Pide al sistema bloquear la orientación horizontal (Android instalado; iOS no lo permite y se usa el aviso). */
export function bloquearHorizontal(): void {
  const o = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
  try { void o.lock?.('landscape').catch(() => {}); } catch { /* no disponible */ }
}

export function GiraPantalla() {
  useEffect(() => {
    const antes = reloj.pausado;
    reloj.pausado = true;
    return () => { reloj.pausado = antes; };
  }, []);
  return (
    <div className="gira" role="alertdialog" aria-modal="true" aria-label="Gira el dispositivo">
      <svg viewBox="0 0 120 120" width="120" height="120" aria-hidden="true">
        <g className="gira-icono" fill="none" stroke="#F6E3A1" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
          <rect x="38" y="18" width="44" height="84" rx="9" />
          <path d="M52 92h16" />
        </g>
      </svg>
      <b>Gira el dispositivo</b>
      <p>Rumbo se juega en horizontal. Tu partida sigue en pausa y continúa al girar.</p>
    </div>
  );
}
