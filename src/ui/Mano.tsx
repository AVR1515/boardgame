// Mi mano y las decisiones. Para escoger una carta: tocarla la levanta; tocarla de nuevo (o el botón) la juega.
import { useEffect, useMemo, useRef, useState } from 'react';
import { CASILLAS, N, NOMBRE_PALO, NOMBRE_ZONA, PALOS, esNumero, paloDeZona, zona } from '../motor/index.ts';
import type { Carta, Pregunta } from '../motor/index.ts';
import { NOMBRES } from '../director/director.ts';
import { useJuego } from '../partida/almacen.ts';
import { responder } from '../partida/controlador.ts';
import { useAjustes } from '../ajustes.ts';
import { CartaUI, nombreCartaCompleto } from './CartaUI.tsx';
import { SimboloPalo } from './Simbolos.tsx';

function textoPregunta(q: Pregunta, rumbo: string, pos: number): { titulo: string; boton: string } {
  switch (q.tipo) {
    case 'carta': return { titulo: `Manda ${rumbo}. Escoge tu carta.`, boton: 'Jugar esta carta' };
    case 'duelo': return { titulo: `Duelo contra ${NOMBRES[q.contra!]}: gana el número más alto (un giro vale 0).`, boton: 'Jugar esta carta' };
    case 'cambio': return { titulo: `Encontraste una huella (${nombreCartaCompleto(q.huella!)}). Toca la carta que dejas a cambio, o sigue sin cambiarla.`, boton: 'Dejar esta carta y llevarme la huella' };
    case 'rosa': return { titulo: 'Gira la rosa: ¿qué palo quieres que apunte a tu zona?', boton: '' };
    case 'amiga': return { titulo: 'Mano amiga: ¿con quién avanzas 2 pasos?', boton: '' };
    case 'espejo': return { titulo: 'Espejo: ¿qué carta copias?', boton: '' };
    case 'rival': return { titulo: CASILLAS[pos % N] === 'duelo' ? 'Casilla de Duelo: ¿a quién retas?' : 'Casilla Adivina: ¿a quién le lees la mente?', boton: '' };
    case 'palo': return { titulo: `¿Qué palo va a jugar ${NOMBRES[q.de!]} en la próxima ronda?`, boton: '' };
  }
}

export function Mano() {
  const estado = useJuego((s) => s.estado);
  const visual = useJuego((s) => s.visual);
  const ocupado = useAjustes((s) => s.ocupado);
  const pausa = useJuego((s) => s.pausa);
  const [sel, setSel] = useState<number | null>(null);
  const [vuela, setVuela] = useState<number | null>(null);
  const q = !ocupado && estado && estado.gana === null ? estado.pendientes.find((p) => p.jugador === 0) : undefined;
  const mano: Carta[] = estado?.mano[0] ?? [];
  const eligeCarta = q && (q.tipo === 'carta' || q.tipo === 'duelo' || q.tipo === 'cambio');
  const llave = q ? `${q.tipo}-${estado!.ronda}-${estado!.ctx.k}-${estado!.ctx.sub}` : '';
  const ultima = useRef('');
  useEffect(() => { if (ultima.current !== llave) { ultima.current = llave; setSel(null); setVuela(null); } }, [llave]);

  const miZonaPalo = paloDeZona(visual.rosa, zona((visual.pos[0] ?? 0) % N));
  const rumbo = visual.rumbo;

  const confirmar = (x: number) => {
    if (!q) return;
    setVuela(x);
    window.setTimeout(() => { responder(x); setVuela(null); setSel(null); }, 300);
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

  const t = useMemo(() => (q ? textoPregunta(q, rumbo ? NOMBRE_PALO[rumbo] : '', visual.pos[0] ?? 0) : null), [q, rumbo, visual.pos]);
  const sinCartas = !estado || estado.gana !== null;

  return (
    <section className="panel-mano" aria-label="Tu mano">
      {q && t && (
        <div className="decision" role="group" aria-label="Decisión">
          <p className="pregunta">{t.titulo}</p>
          {q.tipo === 'rosa' && <div className="chips">{PALOS.map((k, x) => <button key={k} className="op" onClick={() => responder(x)}><SimboloPalo palo={k} className="op-s" caja /> {NOMBRE_PALO[k]}</button>)}</div>}
          {(q.tipo === 'amiga' || q.tipo === 'rival') && <div className="chips">{q.opciones.map((j) => <button key={j} className="op" onClick={() => responder(j)}>{NOMBRES[j]} <small>· va en {estado!.pos[j]}</small></button>)}</div>}
          {q.tipo === 'espejo' && <div className="chips">{q.cartas!.map((o) => <button key={o.jugador} className="op op-carta" onClick={() => responder(o.jugador)} aria-label={`${NOMBRES[o.jugador]}: ${nombreCartaCompleto(o.carta)}`}><CartaUI carta={o.carta} pequena /><small>{NOMBRES[o.jugador]}</small></button>)}</div>}
          {q.tipo === 'palo' && <div className="chips">{PALOS.map((k, x) => <button key={k} className="op" onClick={() => responder(x)}><SimboloPalo palo={k} className="op-s" caja /> {NOMBRE_PALO[k]}</button>)}</div>}
          {eligeCarta && (
            <div className="chips">
              <button className="op prim" disabled={sel === null || vuela !== null} onClick={() => sel !== null && confirmar(sel)}>{sel === null ? 'Toca una carta' : t.boton}</button>
              {q.tipo === 'cambio' && <button className="op sec" onClick={() => responder(-1)}>Dejarla donde está</button>}
            </div>
          )}
        </div>
      )}
      <div className={`mano ${eligeCarta ? 'activa' : 'inactiva'}`} role="list">
        {!sinCartas && mano.map((c, x) => {
          const manda = esNumero(c) && c.k === rumbo;
          const casa = esNumero(c) && c.k === miZonaPalo;
          const desc = `${nombreCartaCompleto(c)}${manda ? ', es del palo que manda' : ''}${casa ? `, vale 3 más en tu zona ${NOMBRE_ZONA[zona((visual.pos[0] ?? 0) % N)]}` : ''}`;
          return (
            <button
              key={c.id}
              role="listitem"
              className={`slot ${sel === x ? 'sel' : ''} ${vuela === x ? 'vuela' : ''}`}
              style={{ animationDelay: `${x * 70}ms` }}
              disabled={!eligeCarta}
              aria-pressed={sel === x}
              aria-label={desc}
              onClick={() => tocar(x)}
            >
              <CartaUI carta={c} manda={manda} casa={casa} />
            </button>
          );
        })}
      </div>
    </section>
  );
}
