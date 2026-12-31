// Galería de cartas (?cartas): para revisar el arte de todas las cartas y el dorso.
import { PALOS } from '../motor/index.ts';
import type { Carta, Giro } from '../motor/index.ts';
import { urlCara, urlDorso } from '../escena/cartaArte.ts';
import '../fuentes.css';

const GIROS: Giro[] = ['rosa', 'amiga', 'espejo', 'relevo'];
export function GaleriaCartas() {
  const num = (n: number): Carta[] => PALOS.map((k) => ({ id: 0, k, n }) as Carta);
  const todas: Carta[] = [...num(1), ...num(6), ...num(9), ...GIROS.map((g) => ({ id: 0, g }) as Carta)];
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, padding: 12, background: '#5a3a22', minHeight: '100%', overflow: 'auto', position: 'fixed', inset: 0 }}>
      {todas.map((c, i) => <img key={i} src={urlCara(c)} width={180} height={252} style={{ borderRadius: 14, boxShadow: '0 4px 10px rgba(0,0,0,.4)' }} alt="" />)}
      <img src={urlDorso()} width={180} height={252} style={{ borderRadius: 14 }} alt="" />
    </div>
  );
}
