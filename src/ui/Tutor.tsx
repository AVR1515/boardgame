// Tutorial jugable: una partida de verdad contra un rival fácil, con avisos cortos que enseñan una sola cosa a la vez.
import type { Estado } from '../motor/index.ts';
import { poner, useJuego } from '../partida/almacen.ts';
import { useAjustes } from '../ajustes.ts';

interface Leccion { titulo: string; texto: string; cuando: (c: { e: Estado; ronda: number; decidiendo: boolean }) => boolean; boton?: string }

const LECCIONES: Leccion[] = [
  {
    titulo: '1 · Tu turno',
    texto: 'Cada uno juega una carta por turno y su ficha avanza tantas casillas como diga la carta. Toca una carta para levantarla (abajo verás cuánto avanza) y tócala otra vez para jugarla.',
    cuando: (c) => c.decidiendo && c.ronda >= 1,
  },
  {
    titulo: '2 · Tu zona y el rumbo',
    texto: 'La isla tiene cuatro zonas y cada una tiene un palo (arriba ves la tuya). Una carta de ese palo avanza 3 más («en casa»); una del palo que manda avanza 2 más. ¡Guarda las buenas para el momento justo!',
    cuando: (c) => c.decidiendo && c.ronda >= 2,
  },
  {
    titulo: '3 · Descansar',
    texto: 'Si tu mano es floja, puedes descansar: cambias las cuatro cartas por otras y avanzas 1. Cuesta tu turno, así que úsalo con cabeza.',
    cuando: (c) => c.decidiendo && c.ronda >= 3,
  },
  {
    titulo: '4 · Cartas de giro y compañeros',
    texto: 'Las cartas de giro no tienen número, pero hacen algo especial: girar la rosa, Mano amiga, Espejo o Relevo. Y si juegas el mismo número que el jugador anterior, los dos avanzan 2 más.',
    cuando: (c) => c.decidiendo && c.ronda >= 4,
  },
  {
    titulo: '¡Ya sabes jugar!',
    texto: 'Cuidado con tus fichas: empiezas con 5 y, al final de cada ronda, quien va más atrás pierde una. Duelo y Adivina te las quitan o te las dan. Sin fichas, quedas fuera. Lo demás (Atajo y huellas) lo irás descubriendo. En «Pausa → Reglas» tienes todo resumido. ¡A ganar la carrera!',
    cuando: (c) => c.decidiendo && c.ronda >= 5,
    boton: 'Seguir jugando',
  },
];

export function Tutor() {
  const paso = useJuego((s) => s.tutorial);
  const estado = useJuego((s) => s.estado);
  const ocupado = useAjustes((s) => s.ocupado);
  if (paso === null || !estado || estado.gana !== null) return null;
  const l = LECCIONES[paso];
  if (!l) return null;
  const q = estado.pendientes.find((p) => p.jugador === 0);
  const ctx = { e: estado, ronda: estado.ronda, decidiendo: !ocupado && q?.tipo === 'carta' };
  if (!l.cuando(ctx)) return null;
  const ultima = paso === LECCIONES.length - 1;
  return (
    <div className="tutor" role="note" aria-live="polite">
      <b>{l.titulo}</b>
      <p>{l.texto}</p>
      <button className="op prim" onClick={() => poner({ tutorial: ultima ? null : paso + 1 })}>{l.boton ?? 'Entendido'}</button>
    </div>
  );
}
