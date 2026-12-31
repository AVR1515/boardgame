// Tutorial jugable: una partida de verdad contra un rival fácil, con avisos cortos que enseñan una sola cosa a la vez.
import type { Estado } from '../motor/index.ts';
import { poner, useJuego } from '../partida/almacen.ts';
import { useAjustes } from '../ajustes.ts';

interface Leccion { titulo: string; texto: string; cuando: (c: { e: Estado; ronda: number; revelada: boolean; decidiendo: boolean }) => boolean; boton?: string }

const LECCIONES: Leccion[] = [
  {
    titulo: '1 · Tu primera carta',
    texto: 'Cada ronda sale un palo que manda: sus cartas le ganan a las demás y llevan la marca «Manda». Toca una carta para levantarla y tócala otra vez para jugarla.',
    cuando: (c) => c.decidiendo && c.ronda >= 1,
  },
  {
    titulo: '2 · Quién avanza',
    texto: 'Las cartas se revelan juntas. La más fuerte avanza 5 pasos, la segunda 3 y las demás 1. Mira cómo salta cada viajero casilla por casilla.',
    cuando: (c) => c.revelada || c.ronda >= 2,
  },
  {
    titulo: '3 · Tu zona',
    texto: 'La isla tiene cuatro zonas y cada una tiene un palo (arriba ves la tuya). Si juegas una carta de ese palo estando en tu zona, vale 3 más: busca la marca «+3».',
    cuando: (c) => c.decidiendo && c.ronda >= 2,
  },
  {
    titulo: '4 · Cartas de giro',
    texto: 'Las cartas de giro no tienen número, pero hacen algo especial: girar la rosa, Mano amiga, Espejo o Relevo. Y si dos jugadores sacan el mismo número, son compañeros y avanzan 2 más.',
    cuando: (c) => c.decidiendo && c.ronda >= 3,
  },
  {
    titulo: '¡Ya sabes jugar!',
    texto: 'Las casillas especiales (Atajo, Duelo y Adivina) y las huellas las irás descubriendo. En «Pausa → Reglas» tienes todo resumido. ¡A ganar la carrera!',
    cuando: (c) => c.decidiendo && c.ronda >= 4,
    boton: 'Seguir jugando',
  },
];

export function Tutor() {
  const paso = useJuego((s) => s.tutorial);
  const estado = useJuego((s) => s.estado);
  const mesa = useJuego((s) => s.mesa);
  const ocupado = useAjustes((s) => s.ocupado);
  if (paso === null || !estado || estado.gana !== null) return null;
  const l = LECCIONES[paso];
  if (!l) return null;
  const q = estado.pendientes.find((p) => p.jugador === 0);
  const ctx = { e: estado, ronda: estado.ronda, revelada: !!mesa?.some((c) => c.puesto !== undefined), decidiendo: !ocupado && q?.tipo === 'carta' };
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
