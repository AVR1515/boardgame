// Convierte un evento del motor en una frase corta en español para el historial de la ronda.
// No decide reglas: solo describe. `yo` es el jugador que mira (se le habla de «tú»); null = todos por nombre.

import type { Carta, Evento } from './tipos.ts';
import { NOMBRE_GIRO, NOMBRE_PALO, NOMBRE_ZONA, esGiro } from './reglas.ts';

export const nombreCarta = (c: Carta): string => (esGiro(c) ? NOMBRE_GIRO[c.g] : `${c.n} de ${NOMBRE_PALO[c.k]}`);

export function frase(ev: Evento, nombres: string[], yo: number | null = 0): string | null {
  const nom = (i: number) => (i === yo ? 'Tú' : nombres[i]);
  /** Verbo conjugado: «tú» en segunda persona, los demás en tercera. */
  const v = (i: number, tu: string, el: string) => (i === yo ? `Tú ${tu}` : `${nombres[i]} ${el}`);
  const lista = (xs: number[]) => {
    const n = xs.map(nom);
    return n.length > 1 ? `${n.slice(0, -1).join(', ')} y ${n[n.length - 1]}` : n[0];
  };
  switch (ev.t) {
    case 'ronda_inicio':
      return `Ronda ${ev.ronda}: manda ${NOMBRE_PALO[ev.rumbo]}.`;
    case 'cartas_reveladas':
      return ev.jugadas.map((j) => `${nom(j.jugador)}: ${nombreCarta(j.carta)}`).join('. ') + '.';
    case 'giro_rosa':
      return `${v(ev.jugador, 'giras', 'gira')} la rosa: ${NOMBRE_PALO[ev.palo]} apunta al ${NOMBRE_ZONA[ev.zona]}.`;
    case 'mano_amiga':
      return `${v(ev.jugador, 'avanzas', 'avanza')} 2 junto con ${ev.con === yo ? 'tú' : nombres[ev.con]}.`;
    case 'relevo':
      return `${v(ev.jugador, 'cambias', 'cambia')} de lugar con ${ev.con === yo ? 'tú' : nombres[ev.con]}.`;
    case 'relevo_sin_efecto':
      return `${v(ev.jugador, 'vas', 'va')} al frente, así que el Relevo no hace nada.`;
    case 'espejo':
      return `${v(ev.jugador, 'copias', 'copia')} el ${nombreCarta(ev.carta)}.`;
    case 'espejo_sin_carta':
      return 'No hay carta que copiar con el Espejo.';
    case 'en_casa':
      return `${v(ev.jugador, 'juegas', 'juega')} en casa: el ${ev.base} vale ${ev.valor}.`;
    case 'companeros':
      return `Compañeros de viaje: ${lista(ev.jugadores)} avanzan 2 más.`;
    case 'ronda_ganada':
      return `${v(ev.jugador, 'ganas', 'gana')} la ronda.`;
    case 'huella_dejada':
      return `${v(ev.jugador, 'dejas', 'deja')} una huella: ${nombreCarta(ev.carta)}.`;
    case 'avance':
      if (ev.motivo === 'palo') return `${v(ev.jugador, 'caes', 'cae')} en el palo que manda y ${ev.jugador === yo ? 'avanzas' : 'avanza'} 1 más.`;
      if (ev.motivo === 'atajo') return `${v(ev.jugador, 'tomas', 'toma')} un atajo de 3.`;
      return null;
    case 'retroceso':
      return `${v(ev.jugador, 'retrocedes', 'retrocede')} 2 pasos.`;
    case 'adivina_prediccion':
      return `${v(ev.jugador, 'predices', 'predice')} que ${ev.de === yo ? 'jugarás' : nombres[ev.de] + ' jugará'} ${NOMBRE_PALO[ev.palo]}.`;
    case 'adivina_resultado':
      return ev.acierto
        ? `${v(ev.jugador, 'adivinaste', 'adivinó')}: ${ev.de === yo ? 'jugaste' : nombres[ev.de] + ' jugó'} ${NOMBRE_PALO[ev.palo]}. Le ${ev.jugador === yo ? 'robas' : 'roba'} 2 pasos.`
        : `${v(ev.jugador, 'fallaste', 'falló')} la adivinanza.`;
    case 'duelo': {
      if (ev.ganador === null) return `Duelo empatado entre ${nom(ev.retador)} y ${nom(ev.rival)}.`;
      const x = esGiro(ev.cartaRetador) ? 0 : ev.cartaRetador.n, y = esGiro(ev.cartaRival) ? 0 : ev.cartaRival.n;
      return `${v(ev.ganador, 'ganas', 'gana')} el duelo, ${Math.max(x, y)} contra ${Math.min(x, y)}, y ${ev.ganador === yo ? 'avanzas' : 'avanza'} 3.`;
    }
    case 'huella_recogida':
      return `${v(ev.jugador, 'recoges', 'recoge')} la huella: ${nombreCarta(ev.recogida)}.`;
    case 'rosa_cuarto':
      return 'La rosa gira un cuarto.';
    case 'partida_terminada':
      return ev.ganador === yo ? `¡Ganaste en ${ev.ronda} rondas!` : `Gana ${nombres[ev.ganador]} en ${ev.ronda} rondas.`;
    default:
      return null;
  }
}
