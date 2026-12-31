import type { Carta } from '../motor/index.ts';
import { NOMBRE_GIRO, NOMBRE_PALO, esGiro } from '../motor/index.ts';
import { urlCara, urlDorso } from '../escena/cartaArte.ts';

export function nombreCartaCompleto(c: Carta): string {
  return esGiro(c) ? `Giro: ${NOMBRE_GIRO[c.g]}` : `${c.n} de ${NOMBRE_PALO[c.k]}`;
}

interface Props {
  carta: Carta | null; // null = dorso
  manda?: boolean; // es del palo que manda
  casa?: boolean; // vale 3 más en tu zona
  pequena?: boolean;
  etiqueta?: string;
}

/** Cara o dorso de una carta impresa (la imagen se dibuja en `escena/cartaArte.ts`). No es un botón: se envuelve en uno cuando hace falta. */
export function CartaUI({ carta, manda, casa, pequena, etiqueta }: Props) {
  if (!carta) return <div className={`carta dorso ${pequena ? 'peq' : ''}`} role="img" aria-label="Carta boca abajo"><img src={urlDorso()} alt="" draggable={false} /></div>;
  return (
    <div className={`carta ${esGiro(carta) ? 'giro' : carta.k} ${pequena ? 'peq' : ''} ${manda ? 'manda' : ''}`}>
      <img src={urlCara(carta)} alt="" draggable={false} />
      {(manda || casa) && (
        <span className="marcas">
          {manda && <span className="marca manda-m" title="Es del palo que manda">Manda</span>}
          {casa && <span className="marca casa-m" title="Vale 3 más en tu zona">+3</span>}
        </span>
      )}
      {etiqueta && <span className="etq">{etiqueta}</span>}
    </div>
  );
}
