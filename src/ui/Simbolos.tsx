import type { ReactElement } from 'react';
// Símbolos de los palos y de los giros como SVG. Cada palo se reconoce por su símbolo y no solo por su color.
import type { Giro, Palo } from '../motor/index.ts';
import { COLOR_PALO, TINTA } from '../escena/colores.ts';

/** `caja`: dibuja el símbolo sobre un cuadrado del color del palo (para usarlo sobre fondos claros). */
export function SimboloPalo({ palo, fondo, tinta = TINTA, className, caja }: { palo: Palo; fondo?: string; tinta?: string; className?: string; caja?: boolean }) {
  const bg = fondo ?? COLOR_PALO[palo];
  let dentro: ReactElement;
  if (palo === 'sol') {
    const pts = Array.from({ length: 32 }, (_, i) => { const a = (i / 32) * Math.PI * 2, r = i % 2 ? 60 : 92; return `${(Math.cos(a) * r).toFixed(1)},${(Math.sin(a) * r).toFixed(1)}`; }).join(' ');
    dentro = <><polygon points={pts} fill={tinta} /><circle r="36" fill={bg} /></>;
  } else if (palo === 'mar') {
    const ola = (dy: number) => { let d = ''; for (let x = -82; x <= 82; x += 6) d += `${x === -82 ? 'M' : 'L'}${x},${(dy + Math.sin((x / 82) * Math.PI * 2) * 15).toFixed(1)} `; return d; };
    dentro = <g fill="none" stroke="#fff" strokeWidth="17" strokeLinecap="round" strokeLinejoin="round">{[-54, 0, 54].map((dy) => <path key={dy} d={ola(dy)} />)}</g>;
  } else if (palo === 'monte') {
    dentro = <><path d="M-90 72 L-18 -78 L46 40 L62 8 L96 72 Z" fill={tinta} /><path d="M-18 -78 L-44 -26 L-26 -34 L-16 -20 L0 -38 Z" fill="#fff" /></>;
  } else {
    dentro = <><g fill="#fff">{[0, 1, 2, 3, 4].map((i) => { const a = (i / 5) * Math.PI * 2 - Math.PI / 2; return <circle key={i} cx={Math.cos(a) * 52} cy={Math.sin(a) * 52} r="44" />; })}<circle r="50" /></g><circle r="24" fill={bg} /></>;
  }
  return <svg viewBox="-100 -100 200 200" className={className} aria-hidden="true" focusable="false">{caja && <rect x="-100" y="-100" width="200" height="200" rx="36" fill={COLOR_PALO[palo]} />}{dentro}</svg>;
}

export function SimboloGiro({ giro, className }: { giro: Giro; className?: string }) {
  let dentro: ReactElement;
  if (giro === 'rosa') {
    const cols = [COLOR_PALO.sol, COLOR_PALO.mar, COLOR_PALO.monte, COLOR_PALO.flor];
    dentro = <g>{cols.map((c, i) => <path key={i} d="M0 -84 L-26 -12 L26 -12 Z" fill={c} transform={`rotate(${i * 90})`} />)}<circle r="14" fill={TINTA} stroke="#fff" strokeWidth="4" /></g>;
  } else if (giro === 'amiga') {
    dentro = <g><path d="M-30 56 L-66 -48 L-8 12 Z" fill="#FF8A00" /><path d="M30 56 L66 -48 L8 12 Z" fill="#A98BFF" /></g>;
  } else if (giro === 'espejo') {
    dentro = <g><rect x="-74" y="-54" width="52" height="108" rx="9" fill={COLOR_PALO.sol} /><line x1="0" y1="-76" x2="0" y2="76" stroke="#fff" strokeWidth="7" /><rect x="22" y="-54" width="52" height="108" rx="9" fill="none" stroke={COLOR_PALO.sol} strokeWidth="6" strokeDasharray="12 9" /></g>;
  } else {
    dentro = <g><rect x="-76" y="-44" width="104" height="24" rx="4" fill="#5FD39A" /><path d="M28 -66 L78 -32 L28 2 Z" fill="#5FD39A" /><rect x="-28" y="20" width="104" height="24" rx="4" fill="#FF8A99" /><path d="M-28 -2 L-78 32 L-28 66 Z" fill="#FF8A99" /></g>;
  }
  return <svg viewBox="-100 -100 200 200" className={className} aria-hidden="true" focusable="false">{dentro}</svg>;
}
