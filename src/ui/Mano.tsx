// Mi mano y las decisiones. Para escoger una carta: tocarla la levanta; tocarla de nuevo (o el botón) la juega.
import { useEffect, useMemo, useRef, useState } from 'react';
import { DESCANSAR, NOMBRE_PALO, NOMBRE_ZONA, PALOS, esNumero, paloDeZona, pasosDe, tipoCasilla, zona } from '../motor/index.ts';
import type { Carta, Pregunta } from '../motor/index.ts';
import { NOMBRES } from '../director/director.ts';
import { humanoActivo, poner, useJuego } from '../partida/almacen.ts';
import { responder } from '../partida/controlador.ts';
import { useAjustes } from '../ajustes.ts';
import { CartaUI, nombreCartaCompleto } from './CartaUI.tsx';
import { SimboloPalo } from './Simbolos.tsx';

function textoPregunta(q: Pregunta, rumbo: string, pos: number): { titulo: string; boton: string } {
  switch (q.tipo) {
    case 'carta': return { titulo: `Tu turno · manda ${rumbo}`, boton: 'Jugar esta carta' };
    case 'duelo': return { titulo: `Duelo contra ${NOMBRES[q.contra!]}: el número más alto gana una ficha (un giro vale 0).`, boton: 'Jugar esta carta' };
    case 'cambio': return { titulo: `Encontraste una huella (${nombreCartaCompleto(q.huella!)}). Toca la carta que dejas a cambio, o sigue sin cambiarla.`, boton: 'Dejar esta carta y llevarme la huella' };
    case 'rosa': return { titulo: 'Gira la rosa: ¿qué palo quieres que apunte a tu zona?', boton: '' };
    case 'amiga': return { titulo: 'Mano amiga: ¿con quién avanzas 2 pasos?', boton: '' };
    case 'rival': {
      const t = tipoCasilla(pos);
      return { titulo: t === 'duelo' ? 'Casilla de Duelo: ¿a quién retas?' : t === 'faro' ? 'Faro: ¿la mano de quién quieres ver?' : 'Casilla Adivina: ¿a quién le adivinas el palo?', boton: '' };
    }
    case 'mercado': return { titulo: 'Mercado: toca una carta para cambiarla por una nueva, o sigue sin cambiar.', boton: 'Cambiar esta carta' };
    case 'palo': return { titulo: `¿De qué palo crees que ${NOMBRES[q.de!]} tiene cartas en la mano?`, boton: '' };
  }
}

export function Mano() {
  const estado = useJuego((s) => s.estado);
  const visual = useJuego((s) => s.visual);
  const ocupado = useAjustes((s) => s.ocupado);
  const pausa = useJuego((s) => s.pausa);
  const [sel, setSel] = useState<number | null>(null);
  const [vuela, setVuela] = useState<number | null>(null);
  const humanos = useJuego((s) => s.config.humanos);
  const listo = useJuego((s) => s.listo);
  const activo = ocupado ? null : humanoActivo(estado, humanos);
  const varios = humanos > 1;
  // Con varias personas, la mano solo se ve cuando quien tiene el teléfono es a quien le toca.
  const cubierta = varios && activo !== null && listo !== activo;
  const yo = varios ? (activo ?? 0) : 0; // asiento cuya mano se muestra
  const q = !ocupado && estado && estado.gana === null && !cubierta ? estado.pendientes.find((p) => p.jugador === yo) : undefined;
  const mano: Carta[] = varios && (activo === null || cubierta) ? [] : estado?.mano[yo] ?? [];
  const eligeCarta = q && (q.tipo === 'carta' || q.tipo === 'duelo' || q.tipo === 'cambio' || q.tipo === 'mercado');
  const llave = q ? `${yo}-${q.tipo}-${estado!.ronda}-${estado!.ctx.t}-${estado!.ctx.sub}` : '';
  const ultima = useRef('');
  useEffect(() => { if (ultima.current !== llave) { ultima.current = llave; setSel(null); setVuela(null); } }, [llave]);

  const miZonaPalo = paloDeZona(visual.rosa, zona(visual.pos[yo] ?? 0));
  const rumbo = visual.rumbo;

  const confirmar = (x: number) => {
    if (!q) return;
    setVuela(x);
    window.setTimeout(() => { responder(x, yo); setVuela(null); setSel(null); }, 300);
  };
  const tocar = (x: number) => {
    if (!eligeCarta || vuela !== null) return;
    if (sel === x) confirmar(x); else setSel(x);
  };

  // Teclado: 1–4 escoge, Enter confirma.
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (pausa || !eligeCarta) return;
      const n = Number(e.key);
      if (n >= 1 && n <= mano.length) { e.preventDefault(); setSel(n - 1); }
      else if (e.key === 'Enter' && sel !== null) { e.preventDefault(); confirmar(sel); }
    };
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  });

  const t = useMemo(() => (q ? textoPregunta(q, rumbo ? NOMBRE_PALO[rumbo] : '', visual.pos[yo] ?? 0) : null), [q, rumbo, visual.pos, yo]);
  const sinCartas = !estado || estado.gana !== null;

  return (
    <section className="panel-mano" aria-label="Tu mano">
      {cubierta && activo !== null && (
        <div className="pasa-telefono" role="group" aria-label="Cambio de jugador">
          <p>Pásale el dispositivo a</p>
          <b>{NOMBRES[activo]}</b>
          <button className="gran prim" onClick={() => poner({ listo: activo })}>Soy {NOMBRES[activo]}: ver mis cartas</button>
        </div>
      )}
      {q && t && (
        <div className={`decision ${eligeCarta && q.tipo !== 'cambio' && q.tipo !== 'mercado' ? '' : 'flota'}`} role="group" aria-label="Decisión">
          <p className="pregunta">{t.titulo}</p>
          {q.tipo === 'rosa' && <div className="chips">{PALOS.map((k, x) => <button key={k} className="op" onClick={() => responder(x, yo)}><SimboloPalo palo={k} className="op-s" caja /> {NOMBRE_PALO[k]}</button>)}</div>}
          {(q.tipo === 'amiga' || q.tipo === 'rival') && <div className="chips">{q.opciones.map((j) => <button key={j} className="op" onClick={() => responder(j, yo)}>{NOMBRES[j]} <small>· va en {estado!.pos[j]}</small></button>)}</div>}
          {q.tipo === 'palo' && <div className="chips">{PALOS.map((k, x) => <button key={k} className="op" onClick={() => responder(x, yo)}><SimboloPalo palo={k} className="op-s" caja /> {NOMBRE_PALO[k]}</button>)}</div>}
          {eligeCarta && (
            <div className="chips">
              <button className="op prim" disabled={sel === null || vuela !== null} onClick={() => sel !== null && confirmar(sel)}>{sel === null ? 'Toca una carta' : t.boton}</button>
              {q.tipo === 'carta' && <button className="op sec" disabled={vuela !== null} onClick={() => responder(DESCANSAR, yo)} title="Cambias toda tu mano y avanzas 1" aria-label="Descansar: cambias toda tu mano y avanzas 1">Descansar +1</button>}
              {(q.tipo === 'cambio' || q.tipo === 'mercado') && <button className="op sec" onClick={() => responder(-1, yo)}>{q.tipo === 'mercado' ? 'No cambiar nada' : 'Dejarla donde está'}</button>}
            </div>
          )}
        </div>
      )}
      <div className={`mano ${eligeCarta ? 'activa' : 'inactiva'}`} role="group" aria-label="Cartas de tu mano">
        {!sinCartas && !cubierta && mano.map((c, x) => {
          const manda = esNumero(c) && c.k === rumbo;
          const casa = esNumero(c) && c.k === miZonaPalo;
          const desc = `${nombreCartaCompleto(c)}${q?.tipo === 'carta' && esNumero(c) ? `, avanza ${pasosDe(visual.rosa, rumbo, visual.pos[yo] ?? 0, c)}` : ''}${manda ? ', es del palo que manda' : ''}${casa ? `, vale 3 más en tu zona ${NOMBRE_ZONA[zona(visual.pos[yo] ?? 0)]}` : ''}`;
          return (
            <button
              key={c.id}
              className={`slot ${sel === x ? 'sel' : ''} ${vuela === x ? 'vuela' : ''}`}
              style={{ animationDelay: `${x * 70}ms` }}
              disabled={!eligeCarta}
              aria-pressed={sel === x}
              aria-label={desc}
              onClick={() => tocar(x)}
            >
              <CartaUI carta={c} manda={manda} casa={casa} />
              {q?.tipo === 'carta' && <span className="avanza" aria-hidden="true">{esNumero(c) ? `+${pasosDe(visual.rosa, rumbo, visual.pos[yo] ?? 0, c)}` : 'Giro'}</span>}
            </button>
          );
        })}
      </div>
    </section>
  );
}
