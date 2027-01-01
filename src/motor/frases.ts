// Convierte un evento del motor en una frase corta en español para el historial de la ronda.
// No decide reglas: solo describe. `yo` es el jugador que mira (se le habla de «tú»); null = todos por nombre.

import type { Carta, Evento } from './tipos.ts';
import { NOMBRE_CASILLA, NOMBRE_GIRO, NOMBRE_PALO, NOMBRE_ZONA, esGiro } from './reglas.ts';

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
    case 'turno':
      return ev.jugador === yo ? 'Es tu turno.' : `Turno de ${nombres[ev.jugador]}.`;
    case 'carta_jugada':
      return `${v(ev.jugador, 'juegas', 'juega')} ${nombreCarta(ev.carta)}.`;
    case 'valor_carta': {
      const extras = [ev.casa ? 'en casa +3' : '', ev.manda ? 'manda +2' : ''].filter(Boolean).join(', ');
      return `${v(ev.jugador, 'avanzas', 'avanza')} ${ev.pasos}${extras ? ` (${extras})` : ''}.`;
    }
    case 'descanso':
      return `${v(ev.jugador, 'descansas', 'descansa')}: cambia${ev.jugador === yo ? 's' : ''} toda ${ev.jugador === yo ? 'tu' : 'su'} mano y avanza${ev.jugador === yo ? 's' : ''} 1.`;
    case 'giro_rosa':
      return `${v(ev.jugador, 'giras', 'gira')} la rosa: ${NOMBRE_PALO[ev.palo]} apunta al ${NOMBRE_ZONA[ev.zona]}.`;
    case 'mano_amiga':
      return `${v(ev.jugador, 'avanzas', 'avanza')} 2 junto con ${ev.con === yo ? 'tú' : nombres[ev.con]}.`;
    case 'relevo':
      return `${v(ev.jugador, 'cambias', 'cambia')} de lugar con ${ev.con === yo ? 'tú' : nombres[ev.con]}.`;
    case 'relevo_sin_efecto':
      return `${v(ev.jugador, 'vas', 'va')} al frente, así que el Relevo solo avanza 1.`;
    case 'espejo':
      return `${v(ev.jugador, 'copias', 'copia')} el ${nombreCarta(ev.carta)} de ${ev.de === yo ? 'ti' : nombres[ev.de]}.`;
    case 'espejo_sin_carta':
      return 'No hay carta que copiar con el Espejo: avanza 1.';
    case 'companeros':
      return `Compañeros de viaje: ${lista(ev.jugadores)} avanzan 2 más.`;
    case 'huella_dejada':
      return `${v(ev.jugador, 'dejas', 'deja')} una huella: ${nombreCarta(ev.carta)}.`;
    case 'avance':
      if (ev.motivo === 'palo') return `${v(ev.jugador, 'caes', 'cae')} en el palo que manda y ${ev.jugador === yo ? 'avanzas' : 'avanza'} 1 más.`;
      if (ev.motivo === 'atajo') return `${v(ev.jugador, 'tomas', 'toma')} un atajo de 3.`;
      return null;
    case 'ficha': {
      const quien = ev.jugador === yo ? 'Pierdes' : `${nombres[ev.jugador]} pierde`;
      const resto = ev.fichas[ev.jugador];
      const queda = `(${resto === 0 ? 'ninguna' : resto})`;
      if (ev.a === null) return `${quien} una ficha por ir en último lugar ${queda}.`;
      return `${quien} una ficha y se la ${ev.a === yo ? 'llevas tú' : 'lleva ' + nombres[ev.a]} ${queda}.`;
    }
    case 'ficha_mas':
      return `${v(ev.jugador, 'ganas', 'gana')} una ficha (${ev.fichas[ev.jugador]}).`;
    case 'retroceso':
      return `${v(ev.jugador, 'retrocedes', 'retrocede')} ${ev.desde - ev.hasta} ${ev.desde - ev.hasta === 1 ? 'casilla' : 'casillas'}.`;
    case 'casilla': {
      const desc: Partial<Record<string, string>> = {
        brisa: 'avanzas 2 más', fuente: 'una ficha de regalo', tormenta: 'retrocedes 3', niebla: 'pierdes el próximo turno',
        peaje: 'dejas tu carta más alta', suerte: 'sacas una tarjeta', mercado: 'puedes cambiar una carta', faro: 'miras la mano de un rival',
      };
      const d = desc[ev.tipo];
      if (!d) return null;
      const quien = ev.jugador === yo ? 'Caes' : `${nombres[ev.jugador]} cae`;
      const texto = ev.jugador === yo ? d : d.replace(/(avanzas|retrocedes|pierdes|dejas|sacas|puedes|miras)/, (w) => ({ avanzas: 'avanza', retrocedes: 'retrocede', pierdes: 'pierde', dejas: 'deja', sacas: 'saca', puedes: 'puede', miras: 'mira' }[w] as string)).replace('tu ', 'su ');
      return `${quien} en ${NOMBRE_CASILLA[ev.tipo]}: ${texto}.`;
    }
    case 'suerte': {
      const t: Record<string, string> = {
        ficha_mas: 'Ganas una ficha.', avanza3: 'Avanzas 3.', cambia_primero: 'Cambias de lugar con el que va primero.', mano_nueva: 'Cambias toda tu mano.',
        retrocede2: 'Retrocedes 2.', pierde_turno: 'Pierdes tu próximo turno.', descarta_alta: 'Descartas tu carta más alta.', ficha_menos: 'Pierdes una ficha.',
      };
      return `Suerte para ${nom(ev.jugador)}: ${t[ev.tarjeta]}`;
    }
    case 'niebla':
      return `${v(ev.jugador, 'perderás', 'perderá')} el próximo turno.`;
    case 'turno_perdido':
      return `${nom(ev.jugador)} pierde este turno por la niebla.`;
    case 'peaje':
      return `${v(ev.jugador, 'dejas', 'deja')} en el peaje ${nombreCarta(ev.carta)}.`;
    case 'mercado':
      return `${v(ev.jugador, 'cambias', 'cambia')} ${nombreCarta(ev.vieja)} en el mercado.`;
    case 'mano_nueva':
      return `${v(ev.jugador, 'cambias', 'cambia')} toda ${ev.jugador === yo ? 'tu' : 'su'} mano.`;
    case 'faro':
      return ev.para === yo ? `Ves la mano de ${nombres[ev.de]}.` : null;
    case 'eliminado':
      return ev.jugador === yo ? 'Te quedaste sin fichas: quedas fuera.' : `${nombres[ev.jugador]} se quedó sin fichas y queda fuera.`;
    case 'adivina_prediccion':
      return `${v(ev.jugador, 'dices', 'dice')} que ${ev.de === yo ? 'tienes' : nombres[ev.de] + ' tiene'} cartas de ${NOMBRE_PALO[ev.palo]}.`;
    case 'adivina_resultado':
      return ev.acierto
        ? `${v(ev.jugador, 'aciertas', 'acierta')}.`
        : `${v(ev.jugador, 'fallas', 'falla')} la adivinanza.`;
    case 'duelo': {
      if (ev.ganador === null) return `Duelo empatado entre ${nom(ev.retador)} y ${nom(ev.rival)}.`;
      const x = esGiro(ev.cartaRetador) ? 0 : ev.cartaRetador.n, y = esGiro(ev.cartaRival) ? 0 : ev.cartaRival.n;
      return `${v(ev.ganador, 'ganas', 'gana')} el duelo, ${Math.max(x, y)} contra ${Math.min(x, y)}.`;
    }
    case 'huella_recogida':
      return `${v(ev.jugador, 'recoges', 'recoge')} la huella: ${nombreCarta(ev.recogida)}.`;
    case 'ultima_ronda':
      return `¡${ev.jugador === yo ? 'Llegaste' : nombres[ev.jugador] + ' llegó'} a la meta! Es la última ronda: los demás juegan su turno.`;
    case 'rosa_cuarto':
      return 'La rosa gira un cuarto.';
    case 'partida_terminada':
      return ev.ganador === yo ? `¡Ganaste en ${ev.ronda} ${ev.ronda === 1 ? 'ronda' : 'rondas'}!` : `Gana ${nombres[ev.ganador]} en ${ev.ronda} ${ev.ronda === 1 ? 'ronda' : 'rondas'}.`;
    default:
      return null;
  }
}
