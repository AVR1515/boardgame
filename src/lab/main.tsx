// Laboratorio del motor (Fase 1): se juega a Rumbo con texto y botones, sin 3D.
// Solo sirve para probar las reglas; la interfaz final llega en fases posteriores.
import { StrictMode, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './lab.css';
import {
  AZAR_POR_DIFICULTAD, CASILLAS, META, N, NOMBRE_GIRO, NOMBRE_PALO, NOMBRE_ZONA, PALOS, aplicar, crearAzar,
  crearPartida, decidir, esGiro, frase, paloDeZona, valor, vistaPara, zona,
} from '../motor-clasico/index.ts';
import type { Carta, Dificultad, Estado, Evento, Pregunta } from '../motor-clasico/index.ts';

const NOMBRES = ['Tú', 'Luis', 'Sofía', 'Leo', 'Marta', 'Iván'];
const SIMBOLO: Record<string, string> = { sol: '☀', mar: '≈', monte: '▲', flor: '✿', atajo: '»', duelo: '⚔', adivina: '◉', salida: '⚑' };
const COLOR_JUG = ['#7B3FE4', '#17233F', '#FF8A00', '#FFFFFF', '#FF5FA2', '#00B7C7'];

interface Juego { e: Estado; hist: { ronda: number; lineas: string[] }[]; dif: Dificultad; semilla: number }

function nuevoJuego(np: number, dif: Dificultad): Juego {
  const semilla = Math.floor(Math.random() * 2 ** 31);
  const r = crearPartida({ np, semilla });
  return correrBots({ e: r.estado, hist: [], dif, semilla }, r.eventos);
}

/** Los rivales automáticos responden lo suyo (con su vista, nunca las cartas de otros). */
function correrBots(j: Juego, eventos: Evento[]): Juego {
  let e = j.e;
  const azar = crearAzar(j.semilla + e.ronda * 31 + e.pos.reduce((a, b) => a + b, 0));
  const hist = j.hist.map((h) => ({ ...h, lineas: h.lineas.slice() }));
  const anotar = (evs: Evento[]) => {
    for (const ev of evs) {
      if (ev.t === 'ronda_inicio') hist.push({ ronda: ev.ronda, lineas: [] });
      const f = frase(ev, NOMBRES, 0);
      if (f && hist.length) hist[hist.length - 1].lineas.push(f);
    }
  };
  anotar(eventos);
  for (;;) {
    const q = e.pendientes.find((p) => p.jugador !== 0);
    if (e.gana !== null || !q) break;
    const r = aplicar(e, { tipo: 'responder', jugador: q.jugador, valor: decidir(vistaPara(e, q.jugador), q, azar, AZAR_POR_DIFICULTAD[j.dif]) });
    e = r.estado;
    anotar(r.eventos);
  }
  return { ...j, e, hist };
}

const cartaTxt = (c: Carta) => (esGiro(c) ? NOMBRE_GIRO[c.g] : `${c.n} de ${NOMBRE_PALO[c.k]}`);

function CartaVista({ c, e, onClick, etiqueta }: { c: Carta; e: Estado; onClick?: () => void; etiqueta?: string }) {
  const manda = !esGiro(c) && c.k === e.rumbo;
  const casa = !esGiro(c) && paloDeZona(e.rosa, zona(e.pos[0] % N)) === c.k;
  const clase = `carta ${esGiro(c) ? 'giro' : c.k} ${manda ? 'manda' : ''} ${casa ? 'casa' : ''}`;
  return (
    <button className={clase} onClick={onClick} aria-label={`${cartaTxt(c)}${manda ? ', es del palo que manda' : ''}${casa ? ', vale 3 más en tu zona' : ''}`}>
      {esGiro(c) ? <><span className="n">⟳</span><small>{NOMBRE_GIRO[c.g]}</small></> : <><span className="n">{c.n}</span><small>{NOMBRE_PALO[c.k]} {SIMBOLO[c.k]}</small></>}
      {manda && <span className="etq">manda</span>}
      {casa && <span className="etq">+3 en tu zona</span>}
      {etiqueta && <span className="etq">{etiqueta}</span>}
    </button>
  );
}

function Pendiente({ q, e, responder }: { q: Pregunta; e: Estado; responder: (v: number) => void }) {
  const mano = e.mano[0];
  const botonesJug = (ops: number[], extra?: (j: number) => string) => ops.map((j) => <button key={j} onClick={() => responder(j)}>{NOMBRES[j]}{extra ? ` · ${extra(j)}` : ''}</button>);
  switch (q.tipo) {
    case 'carta': return <><div className="q">Manda {NOMBRE_PALO[e.rumbo!]}. Escoge tu carta.</div><div className="mano">{mano.map((c, x) => <CartaVista key={c.id} c={c} e={e} onClick={() => responder(x)} />)}</div></>;
    case 'duelo': return <><div className="q">Duelo contra {NOMBRES[q.contra!]}: escoge tu carta (gana el número más alto; un giro vale 0).</div><div className="mano">{mano.map((c, x) => <CartaVista key={c.id} c={c} e={e} onClick={() => responder(x)} />)}</div></>;
    case 'cambio': return <><div className="q">Encontraste una huella: {cartaTxt(q.huella!)}. Toca la carta que dejas a cambio, o sigue sin cambiarla.</div><div className="mano">{mano.map((c, x) => <CartaVista key={c.id} c={c} e={e} onClick={() => responder(x)} />)}</div><div className="fila"><button className="sec" onClick={() => responder(-1)}>Dejarla donde está</button></div></>;
    case 'rosa': return <><div className="q">Gira la rosa: ¿qué palo quieres que apunte a tu zona?</div><div className="fila">{PALOS.map((k, x) => <button key={k} onClick={() => responder(x)}>{NOMBRE_PALO[k]} {SIMBOLO[k]}</button>)}</div></>;
    case 'amiga': return <><div className="q">Mano amiga: ¿con quién avanzas 2 pasos?</div><div className="fila">{botonesJug(q.opciones, (j) => `en ${e.pos[j]}`)}</div></>;
    case 'espejo': return <><div className="q">Espejo: ¿qué carta copias?</div><div className="fila">{q.cartas!.map((o) => <button key={o.jugador} onClick={() => responder(o.jugador)}>{NOMBRES[o.jugador]}: {cartaTxt(o.carta)}</button>)}</div></>;
    case 'rival': return <><div className="q">{CASILLAS[e.pos[0] % N] === 'duelo' ? 'Casilla de Duelo: ¿a quién retas?' : 'Casilla Adivina: ¿a quién le lees la mente?'}</div><div className="fila">{botonesJug(q.opciones, (j) => `en ${e.pos[j]}`)}</div></>;
    case 'palo': return <><div className="q">¿Qué palo va a jugar {NOMBRES[q.de!]} en la próxima ronda?</div><div className="fila">{PALOS.map((k, x) => <button key={k} onClick={() => responder(x)}>{NOMBRE_PALO[k]} {SIMBOLO[k]}</button>)}</div></>;
  }
}

function Tablero({ e }: { e: Estado }) {
  return (
    <div className="panel" aria-label="Estado de la partida">
      <div className="fila" style={{ margin: 0 }}>
        <strong>Ronda {e.ronda}</strong> · Manda <strong>{NOMBRE_PALO[e.rumbo!]} {SIMBOLO[e.rumbo!]}</strong> · Tu zona: <strong>{NOMBRE_ZONA[zona(e.pos[0] % N)]}</strong>, vale <strong>{NOMBRE_PALO[paloDeZona(e.rosa, zona(e.pos[0] % N))]}</strong>
      </div>
      <div className="zona">{[0, 1, 2, 3].map((z) => { const k = paloDeZona(e.rosa, z); return <div key={z} style={{ background: `var(--${k})`, color: k === 'sol' ? 'var(--tinta)' : '#fff' }}>{NOMBRE_ZONA[z]}: {NOMBRE_PALO[k]} {SIMBOLO[k]}</div>; })}</div>
      <div className="jug" style={{ marginTop: 10 }}>
        {e.pos.map((p, i) => (
          <div key={i} style={{ display: 'contents' }}>
            <span><b style={{ color: COLOR_JUG[i], textShadow: '0 0 2px #17233F' }}>●</b> {NOMBRES[i]}</span>
            <span>{p >= META ? '¡Meta!' : `Vuelta ${p >= N ? 2 : 1}, faltan ${META - p}`}</span>
            <div className="barra"><i style={{ width: `${Math.min(100, (100 * p) / META)}%` }} /></div>
          </div>
        ))}
      </div>
      <div className="ruta" aria-hidden="true">
        {CASILLAS.map((t, c) => (
          <div key={c} className={`cas ${['atajo', 'duelo', 'adivina'].includes(t) ? 'esp' : t}`}>
            {SIMBOLO[t]}
            {e.huellas[c] && <u>🂠</u>}
            <b>{e.pos.map((p, i) => (p % N === c ? NOMBRES[i][0] : '')).join('')}</b>
          </div>
        ))}
      </div>
    </div>
  );
}

function App() {
  const [np, setNp] = useState(4);
  const [dif, setDif] = useState<Dificultad>('normal');
  const [juego, setJuego] = useState<Juego>(() => nuevoJuego(4, 'normal'));
  const { e } = juego;
  const q = e.pendientes.find((p) => p.jugador === 0);

  const responder = (valorR: number) => {
    const r = aplicar(e, { tipo: 'responder', jugador: 0, valor: valorR });
    const hist = juego.hist.map((h) => ({ ...h, lineas: h.lineas.slice() }));
    for (const ev of r.eventos) {
      if (ev.t === 'ronda_inicio') hist.push({ ronda: ev.ronda, lineas: [] });
      const f = frase(ev, NOMBRES, 0);
      if (f && hist.length) hist[hist.length - 1].lineas.push(f);
    }
    setJuego(correrBots({ ...juego, e: r.estado, hist }, []));
  };
  const reiniciar = () => setJuego(nuevoJuego(np, dif));
  const historial = useMemo(() => juego.hist.slice().reverse(), [juego.hist]);

  return (
    <main>
      <h1>Rumbo · Laboratorio del motor</h1>
      <p className="sub">Fase 1: las reglas funcionando, sin 3D. Juegas como «Tú» contra rivales automáticos.</p>
      <div className="fila">
        <label>Jugadores <select value={np} onChange={(x) => setNp(+x.target.value)}>{[2, 3, 4, 5, 6].map((n) => <option key={n}>{n}</option>)}</select></label>
        <label>Dificultad <select value={dif} onChange={(x) => setDif(x.target.value as Dificultad)}><option value="facil">Fácil</option><option value="normal">Normal</option><option value="dificil">Difícil</option></select></label>
        <button onClick={reiniciar}>Partida nueva</button>
      </div>
      <Tablero e={e} />
      {e.gana !== null ? (
        <div className="fin" role="status">{e.gana === 0 ? '¡Ganaste!' : `Gana ${NOMBRES[e.gana]}`} en {e.ronda} rondas. <div className="fila"><button onClick={reiniciar}>Jugar otra</button></div></div>
      ) : q ? (
        <div className="panel"><Pendiente q={q} e={e} responder={responder} /></div>
      ) : <div className="panel">Esperando…</div>}
      {e.gana === null && (
        <div className="panel"><div className="q">Mis cartas</div><div className="mano">{e.mano[0].map((c) => <CartaVista key={c.id} c={c} e={e} />)}</div></div>
      )}
      <details className="panel" open>
        <summary><strong>Historial de la ronda</strong></summary>
        <div className="hist">{historial.map((h) => <div key={h.ronda}><p className="ronda">Ronda {h.ronda}</p>{h.lineas.map((l, i) => <p key={i}>{l}</p>)}</div>)}</div>
      </details>
    </main>
  );
}

createRoot(document.getElementById('raiz')!).render(<StrictMode><App /></StrictMode>);
